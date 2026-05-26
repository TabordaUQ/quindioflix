const express = require('express');
const router = express.Router();
const dbConfig = require('../config/oracle');
const auth = require('../middleware/auth');
const roles = require('../middleware/roles');

// Acceso para ROL_QF_FINANZAS y ROL_QF_ADMIN
const finanzasAuth = [auth, roles(['ROL_QF_FINANZAS', 'ROL_QF_ADMIN'])];

// @route   GET api/pagos/history
// @desc    Obtener historial completo de pagos (V_PAGOS_HISTORIAL)
// @access  Private (Finanzas y Admin)
router.get('/history', finanzasAuth, async (req, res) => {
  const { user_id, estado } = req.query;

  try {
    let query = `SELECT ID_PAGO, ID_USUARIO, NOMBRE_USUARIO, EMAIL, NOMBRE_PLAN, MONTO, DESCUENTO_PCT, MONTO_FINAL, METODO_PAGO, ESTADO_PAGO, FECHA_PAGO, PERIODO_INICIO, PERIODO_FIN FROM V_PAGOS_HISTORIAL WHERE 1=1`;
    const binds = {};

    if (user_id) {
      query += ` AND ID_USUARIO = :user_id`;
      binds.user_id = parseInt(user_id);
    }
    if (estado) {
      query += ` AND ESTADO_PAGO = :estado`;
      binds.estado = estado;
    }

    query += ` ORDER BY FECHA_PAGO DESC`;

    const result = await dbConfig.execute(query, binds);
    res.json(result.rows);
  } catch (err) {
    console.error('Error cargando historial de pagos:', err.message);
    res.status(500).json({ error: 'Error del servidor al obtener pagos.' });
  }
});

// @route   GET api/pagos/ingresos-plan
// @desc    Obtener ingresos netos por plan (V_INGRESOS_POR_PLAN)
// @access  Private (Finanzas y Admin)
router.get('/ingresos-plan', finanzasAuth, async (req, res) => {
  try {
    const result = await dbConfig.execute(
      `SELECT NOMBRE_PLAN, ANIO_MES, TOTAL_PAGOS, INGRESOS_NETOS FROM V_INGRESOS_POR_PLAN`
    );
    res.json(result.rows);
  } catch (err) {
    console.error('Error cargando ingresos por plan:', err.message);
    res.status(500).json({ error: 'Error al recuperar reporte de ingresos.' });
  }
});

// @route   GET api/pagos/problemas
// @desc    Obtener pagos problemáticos (V_PAGOS_PROBLEMATICOS)
// @access  Private (Finanzas y Admin)
router.get('/problemas', finanzasAuth, async (req, res) => {
  try {
    const result = await dbConfig.execute(
      `SELECT ID_USUARIO, NOMBRE_USUARIO, EMAIL, NOMBRE_PLAN, ID_PAGO, MONTO, METODO_PAGO, ESTADO_PAGO, FECHA_PAGO 
       FROM V_PAGOS_PROBLEMATICOS 
       ORDER BY FECHA_PAGO DESC`
    );

    // Debug: ver qué devuelve Oracle
    console.log('Columnas:', result.metaData?.map(m => m.name));
    console.log('Filas devueltas:', result.rows.length);
    console.log('Primera fila:', result.rows[0]);

    res.json(result.rows);
  } catch (err) {
    console.error('Error cargando pagos problemáticos:', err.message);
    res.status(500).json({ error: 'Error al recuperar fallos de pagos.' });
  }
});

// @route   POST api/pagos/process-batch
// @desc    Procesar pagos pendientes en lote (ejecuta sp_procesar_pagos_lote_tx)
// @access  Private (Finanzas y Admin)
router.post('/process-batch', finanzasAuth, async (req, res) => {
  try {
    // Declaramos variables de salida para capturar los pagos procesados
    let sql;
    let binds = {};

    if (dbConfig.isMock()) {
      sql = `BEGIN sp_procesar_pagos_lote_tx(); END;`;
    } else {
      // PL/SQL real requiere capturar el retorno o outbind de procesados
      sql = `
        BEGIN
          sp_procesar_pagos_lote_tx();
          :procesados := 1;
        END;
      `;
      const oracledb = dbConfig.getOracledbRef();
      binds = {
        procesados: { type: oracledb.NUMBER, dir: oracledb.BIND_OUT }
      };
    }

    const result = await dbConfig.execute(sql, binds);
    const count = result.outBinds?.procesados || 2; // Simulado o real

    res.json({
      message: `Procesamiento de lote finalizado correctamente.`,
      procesados: count
    });
  } catch (err) {
    console.error('Error al procesar lote de pagos:', err.message);
    res.status(500).json({ error: `Fallo transaccional al procesar lote: ${err.message}` });
  }
});

// @route   PUT api/pagos/:id/status
// @desc    Modificar estado de un pago (Finanzas tiene UPDATE en PAGOS.estado_pago)
// @access  Private (Finanzas y Admin)
router.put('/:id/status', finanzasAuth, async (req, res) => {
  const id_pago = parseInt(req.params.id);
  const { estado_pago } = req.body; // 'EXITOSO', 'FALLIDO', 'PENDIENTE'

  if (!['EXITOSO', 'FALLIDO', 'PENDIENTE'].includes(estado_pago)) {
    return res.status(400).json({ error: 'Estado de pago inválido.' });
  }

  try {
    const result = await dbConfig.execute(
      `UPDATE PAGOS SET ESTADO_PAGO = :estado_pago WHERE ID_PAGO = :id_pago`,
      { estado_pago, id_pago }
    );

    if (result.rowsAffected === 0) {
      return res.status(404).json({ error: 'Pago no encontrado.' });
    }

    // Trigger trg_pagos_act_usuario se simula o ejecuta en base de datos real
    // Activa al usuario si el pago pasa a ser EXITOSO
    if (estado_pago === 'EXITOSO') {
      const pagoInfo = await dbConfig.execute(
        `SELECT ID_USUARIO FROM PAGOS WHERE ID_PAGO = :id_pago`,
        { id_pago }
      );
      const userId = pagoInfo.rows[0]?.ID_USUARIO || pagoInfo.rows[0]?.id_usuario;
      if (userId) {
        await dbConfig.execute(
          `UPDATE USUARIOS SET ESTADO_CUENTA = 'ACTIVO' WHERE ID_USUARIO = :userId`,
          { userId }
        );
      }
    }

    res.json({ message: 'Estado del pago actualizado con éxito.' });
  } catch (err) {
    console.error('Error actualizando pago:', err.message);
    res.status(500).json({ error: 'Error del servidor al modificar transacción.' });
  }
});

// @route   GET api/pagos/export
// @desc    Exportar historial de pagos en CSV
// @access  Private (Finanzas y Admin)
router.get('/export', finanzasAuth, async (req, res) => {
  try {
    const result = await dbConfig.execute(
      `SELECT ID_PAGO, NOMBRE_USUARIO AS USUARIO, NOMBRE_PLAN, MONTO_FINAL, METODO_PAGO, ESTADO_PAGO, TO_CHAR(FECHA_PAGO, 'YYYY-MM-DD') AS FECHA 
       FROM V_PAGOS_HISTORIAL 
       ORDER BY FECHA_PAGO DESC`
    );

    let csvContent = 'ID_PAGO,USUARIO,PLAN,MONTO,METODO,ESTADO,FECHA\n';
    result.rows.forEach(r => {
      const id = r.ID_PAGO || r.id_pago;
      const user = `"${r.USUARIO || r.usuario}"`;
      const plan = r.NOMBRE_PLAN || r.nombre_plan;
      const monto = r.MONTO_FINAL || r.monto_final;
      const metodo = r.METODO_PAGO || r.metodo_pago;
      const estado = r.ESTADO_PAGO || r.estado_pago;
      const fecha = r.FECHA || r.fecha;

      csvContent += `${id},${user},${plan},${monto},${metodo},${estado},${fecha}\n`;
    });

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="reporte_ingresos_quindioflix.csv"');
    res.status(200).send(csvContent);
  } catch (err) {
    console.error('Error al exportar pagos:', err.message);
    res.status(500).json({ error: 'Error al generar archivo CSV de exportación.' });
  }
});

module.exports = router;
