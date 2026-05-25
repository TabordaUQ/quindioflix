const express = require('express');
const router = express.Router();
const dbConfig = require('../config/oracle');
const auth = require('../middleware/auth');
const roles = require('../middleware/roles');

// Acceso restringido exclusivamente a ROL_QF_ADMIN
const adminAuth = [auth, roles(['ROL_QF_ADMIN'])];

// ==========================================
// --- GESTIÓN DE EMPLEADOS ---
// ==========================================

// @route   GET api/empleados
// @desc    Obtener lista de todos los empleados
// @access  Private (Solo Admin)
router.get('/', adminAuth, async (req, res) => {
  try {
    const result = await dbConfig.execute(
      `SELECT e.*, d.NOMBRE_DEPTO, s.NOMBRE || ' ' || s.APELLIDO AS SUPERVISOR_NOMBRE 
       FROM EMPLEADOS e 
       LEFT JOIN DEPARTAMENTOS d ON e.ID_DEPARTAMENTO = d.ID_DEPARTAMENTO 
       LEFT JOIN EMPLEADOS s ON e.ID_SUPERVISOR = s.ID_EMPLEADO
       ORDER BY e.ID_EMPLEADO`
    );
    res.json(result.rows);
  } catch (err) {
    console.error('Error al listar empleados:', err.message);
    res.status(500).json({ error: 'Error del servidor al obtener empleados.' });
  }
});

// @route   POST api/empleados
// @desc    Crear un nuevo empleado (Secuencia seq_empleados + trigger)
// @access  Private (Solo Admin)
router.post('/', adminAuth, async (req, res) => {
  const { nombre, apellido, email_empleado, cargo, id_departamento, id_supervisor, salario } = req.body;

  if (!nombre || !apellido || !email_empleado || !cargo || !id_departamento) {
    return res.status(400).json({ error: 'Por favor, complete los campos obligatorios.' });
  }

  try {
    const sql = `
      INSERT INTO EMPLEADOS (
        ID_EMPLEADO, NOMBRE, APELLIDO, EMAIL_EMPLEADO, CARGO, 
        ID_DEPARTAMENTO, ID_SUPERVISOR, FECHA_INGRESO, SALARIO
      ) VALUES (
        seq_empleados.NEXTVAL, :nombre, :apellido, :email_empleado, :cargo,
        :id_departamento, :id_supervisor, SYSDATE, :salario
      )
    `;

    const binds = {
      nombre,
      apellido,
      email_empleado,
      cargo,
      id_departamento: parseInt(id_departamento),
      id_supervisor: id_supervisor ? parseInt(id_supervisor) : null,
      salario: parseFloat(salario || 0)
    };

    const result = await dbConfig.execute(sql, binds);
    const newId = result.outBinds?.id_empleado || result.lastRowid;

    res.status(201).json({
      message: 'Empleado creado exitosamente.',
      id_empleado: newId
    });
  } catch (err) {
    console.error('Error al crear empleado:', err.message);
    res.status(500).json({ error: `Fallo al registrar empleado: ${err.message}` });
  }
});

// @route   PUT api/empleados/:id
// @desc    Actualizar un empleado
// @access  Private (Solo Admin)
router.put('/:id', adminAuth, async (req, res) => {
  const id_empleado = parseInt(req.params.id);
  const { nombre, apellido, email_empleado, cargo, id_departamento, id_supervisor, salario } = req.body;

  try {
    const sql = `
      UPDATE EMPLEADOS SET 
        NOMBRE = :nombre,
        APELLIDO = :apellido,
        EMAIL_EMPLEADO = :email_empleado,
        CARGO = :cargo,
        ID_DEPARTAMENTO = :id_departamento,
        ID_SUPERVISOR = :id_supervisor,
        SALARIO = :salario
      WHERE ID_EMPLEADO = :id_empleado
    `;

    const binds = {
      id_empleado,
      nombre,
      apellido,
      email_empleado,
      cargo,
      id_departamento: parseInt(id_departamento),
      id_supervisor: id_supervisor ? parseInt(id_supervisor) : null,
      salario: parseFloat(salario)
    };

    const result = await dbConfig.execute(sql, binds);
    if (result.rowsAffected === 0) {
      return res.status(404).json({ error: 'Empleado no encontrado.' });
    }

    res.json({ message: 'Empleado actualizado correctamente.' });
  } catch (err) {
    console.error('Error al actualizar empleado:', err.message);
    res.status(500).json({ error: 'Error del servidor al actualizar empleado.' });
  }
});

// @route   DELETE api/empleados/:id
// @desc    Eliminar un empleado
// @access  Private (Solo Admin)
router.delete('/:id', adminAuth, async (req, res) => {
  const id_empleado = parseInt(req.params.id);

  try {
    const result = await dbConfig.execute(
      `DELETE FROM EMPLEADOS WHERE ID_EMPLEADO = :id_empleado`,
      { id_empleado }
    );

    if (result.rowsAffected === 0) {
      return res.status(404).json({ error: 'Empleado no encontrado.' });
    }

    res.json({ message: 'Empleado eliminado con éxito.' });
  } catch (err) {
    console.error('Error al eliminar empleado:', err.message);
    res.status(500).json({ error: `Fallo al eliminar empleado: ${err.message}` });
  }
});


// ==========================================
// --- GESTIÓN DE DEPARTAMENTOS ---
// ==========================================

// @route   GET api/empleados/departamentos
router.get('/departamentos', adminAuth, async (req, res) => {
  try {
    const result = await dbConfig.execute(
      `SELECT d.*, e.NOMBRE || ' ' || e.APELLIDO AS JEFE_NOMBRE 
       FROM DEPARTAMENTOS d 
       LEFT JOIN EMPLEADOS e ON d.ID_JEFE = e.ID_EMPLEADO`
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: 'Error al obtener departamentos.' });
  }
});

// @route   POST api/empleados/departamentos
router.post('/departamentos', adminAuth, async (req, res) => {
  const { nombre_depto, id_jefe } = req.body;

  if (!nombre_depto) {
    return res.status(400).json({ error: 'El nombre del departamento es obligatorio.' });
  }

  try {
    const sql = `
      INSERT INTO DEPARTAMENTOS (ID_DEPARTAMENTO, NOMBRE_DEPTO, ID_JEFE)
      VALUES (seq_departamentos.NEXTVAL, :nombre_depto, :id_jefe)
    `;
    await dbConfig.execute(sql, {
      nombre_depto,
      id_jefe: id_jefe ? parseInt(id_jefe) : null
    });
    res.status(201).json({ message: 'Departamento creado con éxito.' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// @route   PUT api/empleados/departamentos/:id
router.put('/departamentos/:id', adminAuth, async (req, res) => {
  const id_departamento = parseInt(req.params.id);
  const { nombre_depto, id_jefe } = req.body;

  try {
    const sql = `
      UPDATE DEPARTAMENTOS SET 
        NOMBRE_DEPTO = :nombre_depto,
        ID_JEFE = :id_jefe
      WHERE ID_DEPARTAMENTO = :id_departamento
    `;
    await dbConfig.execute(sql, {
      id_departamento,
      nombre_depto,
      id_jefe: id_jefe ? parseInt(id_jefe) : null
    });
    res.json({ message: 'Departamento actualizado con éxito.' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// @route   DELETE api/empleados/departamentos/:id
router.delete('/departamentos/:id', adminAuth, async (req, res) => {
  const id_departamento = parseInt(req.params.id);

  try {
    await dbConfig.execute(
      `DELETE FROM DEPARTAMENTOS WHERE ID_DEPARTAMENTO = :id_departamento`,
      { id_departamento }
    );
    res.json({ message: 'Departamento eliminado.' });
  } catch (err) {
    res.status(500).json({ error: 'No se puede eliminar porque contiene empleados asociados.' });
  }
});


// ==========================================
// --- CONFIGURACIÓN DE PLANES Y SEGURIDAD ---
// ==========================================

// @route   GET api/empleados/config/planes
router.get('/config/planes', adminAuth, async (req, res) => {
  try {
    const result = await dbConfig.execute(
      `SELECT * FROM V_PLANES_COMPLETO ORDER BY ID_PLAN`
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: 'Error al obtener configuraciones de planes.' });
  }
});

// @route   PUT api/empleados/config/planes/:id
router.put('/config/planes/:id', adminAuth, async (req, res) => {
  const id_plan = parseInt(req.params.id);
  const { nombre_plan, precio_mensual, calidad_video } = req.body;

  try {
    const sql = `
      UPDATE PLANES SET 
        NOMBRE_PLAN = :nombre_plan,
        PRECIO_MENSUAL = :precio_mensual,
        CALIDAD_VIDEO = :calidad_video
      WHERE ID_PLAN = :id_plan
    `;
    await dbConfig.execute(sql, {
      id_plan,
      nombre_plan,
      precio_mensual: parseFloat(precio_mensual),
      calidad_video
    });
    res.json({ message: 'Plan de suscripción actualizado con éxito.' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// @route   GET api/empleados/config/roles
// @desc    Obtener privilegios de tablas (USER_TAB_PRIVS) del rol del usuario logueado
// @access  Private (Solo Admin)
router.get('/config/privileges', adminAuth, async (req, res) => {
  try {
    // Consulta los privilegios del rol en Oracle
    const result = await dbConfig.execute(
      `SELECT TABLE_NAME, PRIVILEGE, GRANTEE FROM USER_TAB_PRIVS ORDER BY TABLE_NAME`
    );
    res.json(result.rows);
  } catch (err) {
    console.error('Error consultando USER_TAB_PRIVS:', err.message);
    res.status(500).json({ error: 'Error de base de datos al leer privilegios de roles.' });
  }
});

module.exports = router;
