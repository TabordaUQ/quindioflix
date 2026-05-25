const express = require('express');
const router = express.Router();
const dbConfig = require('../config/oracle');
const auth = require('../middleware/auth');
const roles = require('../middleware/roles');

// Acceso general para soporte y admin
const userAccessAuth = [auth, roles(['ROL_QF_SOPORTE', 'ROL_QF_ADMIN'])];
// Solo admin
const adminOnlyAuth = [auth, roles(['ROL_QF_ADMIN'])];

// @route   GET api/usuarios
// @desc    Obtener lista de usuarios con su estado de suscripción
// @access  Private (Soporte y Admin)
router.get('/', userAccessAuth, async (req, res) => {
  const { search, estado_cuenta, plan } = req.query;

  try {
    let query = `SELECT * FROM V_USUARIOS_CON_PLAN WHERE 1=1`;
    const binds = {};

    if (search) {
      query += ` AND (UPPER(NOMBRE) LIKE UPPER(:patron) OR UPPER(APELLIDO) LIKE UPPER(:patron) OR UPPER(EMAIL) LIKE UPPER(:patron))`;
      binds.patron = `%${search}%`;
    }
    if (estado_cuenta) {
      query += ` AND ESTADO_CUENTA = :estado_cuenta`;
      binds.estado_cuenta = estado_cuenta;
    }
    if (plan) {
      query += ` AND ID_PLAN = :plan`;
      binds.plan = parseInt(plan);
    }

    query += ` ORDER BY FECHA_REGISTRO DESC`;

    const result = await dbConfig.execute(query, binds);
    res.json(result.rows);
  } catch (err) {
    console.error('Error al listar usuarios:', err.message);
    res.status(500).json({ error: 'Error del servidor al recuperar usuarios.' });
  }
});

// @route   GET api/usuarios/:id
// @desc    Detalle completo de usuario (perfiles, pagos, reproducciones y estado de suscripción)
// @access  Private (Soporte y Admin)
router.get('/:id', userAccessAuth, async (req, res) => {
  const id_usuario = parseInt(req.params.id);

  try {
    // 1. Datos básicos y suscripción
    const userRes = await dbConfig.execute(
      `SELECT * FROM V_USUARIOS_CON_PLAN WHERE ID_USUARIO = :id_usuario`,
      { id_usuario }
    );

    if (userRes.rows.length === 0) {
      return res.status(404).json({ error: 'Usuario no encontrado.' });
    }

    // 2. Perfiles creados
    const profilesRes = await dbConfig.execute(
      `SELECT * FROM PERFILES WHERE ID_USUARIO = :id_usuario ORDER BY ES_DEFAULT DESC`,
      { id_usuario }
    );

    // 3. Pagos realizados
    const paymentsRes = await dbConfig.execute(
      `SELECT * FROM V_PAGOS_HISTORIAL WHERE ID_USUARIO = :id_usuario ORDER BY FECHA_PAGO DESC`,
      { id_usuario }
    );

    // 4. Historial de reproducciones por perfiles del usuario
    const playbackRes = await dbConfig.execute(
      `SELECT h.* FROM V_HISTORIAL_REPRODUCCIONES h 
       JOIN PERFILES p ON h.ID_PERFIL = p.ID_PERFIL 
       WHERE p.ID_USUARIO = :id_usuario 
       ORDER BY h.FECHA_HORA_INICIO DESC`,
      { id_usuario }
    );

    // 5. Historial de cambios de plan
    const planChangesRes = await dbConfig.execute(
      `SELECT * FROM CAMBIOS_PLAN WHERE ID_USUARIO = :id_usuario ORDER BY FECHA_CAMBIO DESC`,
      { id_usuario }
    );

    // 6. Monto calculado actual (usando función PL/SQL fn_calc_monto)
    const discountMontoRes = await dbConfig.execute(
      `SELECT fn_calc_monto(:id_usuario) AS MONTO_CALCULADO FROM DUAL`,
      { id_usuario }
    );

    res.json({
      info: userRes.rows[0],
      perfiles: profilesRes.rows,
      pagos: paymentsRes.rows,
      reproducciones: playbackRes.rows,
      cambiosPlan: planChangesRes.rows,
      montoCalculado: discountMontoRes.rows[0]?.MONTO_CALCULADO || discountMontoRes.rows[0]?.monto_calculado || 0
    });
  } catch (err) {
    console.error('Error al obtener detalle de usuario:', err.message);
    res.status(500).json({ error: 'Error del servidor al recuperar detalles del usuario.' });
  }
});

// @route   POST api/usuarios/register
// @desc    Registrar un nuevo usuario (ejecuta sp_registrar_usuario_tx)
// @access  Private (Soporte y Admin)
router.post('/register', userAccessAuth, async (req, res) => {
  const { nombre, apellido, email, telefono, fecha_nacimiento, ciudad, nombre_plan, metodo_pago } = req.body;

  if (!nombre || !apellido || !email || !fecha_nacimiento || !nombre_plan || !metodo_pago) {
    return res.status(400).json({ error: 'Por favor, ingrese todos los campos obligatorios.' });
  }

  try {
    // Ejecutar procedimiento almacenado PL/SQL transaccional
    // En Oracle node-oracledb, llamamos un bloque anónimo
    const sql = `
      BEGIN
        sp_registrar_usuario_tx(
          :nombre, :apellido, :email, :telefono, 
          TO_DATE(:fecha_nacimiento, 'YYYY-MM-DD'), 
          :ciudad, :nombre_plan, :metodo_pago
        );
      END;
    `;

    const binds = {
      nombre,
      apellido,
      email,
      telefono: telefono || '',
      fecha_nacimiento,
      ciudad: ciudad || '',
      nombre_plan,
      metodo_pago
    };

    await dbConfig.getConnection(); // Asegura inicio de transacción si es necesario
    const result = await dbConfig.execute(sql, binds);

    res.status(201).json({ 
      message: 'Usuario registrado exitosamente con plan inicial y perfil principal.',
      result: result.outBinds
    });
  } catch (err) {
    console.error('Error al registrar usuario en Oracle PL/SQL:', err.message);
    res.status(400).json({ error: err.message });
  }
});

// @route   POST api/usuarios/change-plan
// @desc    Cambiar el plan de un usuario (ejecuta sp_cambiar_plan_tx)
// @access  Private (Solo ADMIN)
router.post('/change-plan', adminOnlyAuth, async (req, res) => {
  const { id_usuario, nuevo_plan } = req.body;

  if (!id_usuario || !nuevo_plan) {
    return res.status(400).json({ error: 'Falta ID de usuario o ID del nuevo plan.' });
  }

  try {
    // sp_cambiar_plan_tx tiene un savepoint interno y valida perfiles máximos
    const sql = `
      BEGIN
        sp_cambiar_plan_tx(:id_usuario, :nuevo_plan);
      END;
    `;

    await dbConfig.execute(sql, {
      id_usuario: parseInt(id_usuario),
      nuevo_plan: parseInt(nuevo_plan)
    });

    res.json({ message: 'Plan actualizado exitosamente.' });
  } catch (err) {
    console.error('Error al ejecutar sp_cambiar_plan_tx:', err.message);
    res.status(400).json({ error: err.message });
  }
});

// @route   PUT api/usuarios/:id/status
// @desc    Activar o suspender cuenta (UPDATE estado_cuenta)
// @access  Private (Soporte y Admin)
router.put('/:id/status', userAccessAuth, async (req, res) => {
  const id_usuario = parseInt(req.params.id);
  const { estado_cuenta } = req.body; // 'ACTIVO' o 'SUSPENDIDO'

  if (!['ACTIVO', 'SUSPENDIDO'].includes(estado_cuenta)) {
    return res.status(400).json({ error: 'Estado de cuenta inválido.' });
  }

  try {
    const result = await dbConfig.execute(
      `UPDATE USUARIOS SET ESTADO_CUENTA = :estado_cuenta WHERE ID_USUARIO = :id_usuario`,
      { estado_cuenta, id_usuario }
    );

    if (result.rowsAffected === 0) {
      return res.status(404).json({ error: 'Usuario no encontrado.' });
    }

    res.json({ message: `Cuenta de usuario cambiada a ${estado_cuenta} correctamente.` });
  } catch (err) {
    console.error('Error al actualizar estado de cuenta:', err.message);
    res.status(500).json({ error: 'Fallo al actualizar estado del usuario.' });
  }
});

module.exports = router;
