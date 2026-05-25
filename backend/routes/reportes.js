const express = require('express');
const router = express.Router();
const dbConfig = require('../config/oracle');
const auth = require('../middleware/auth');
const roles = require('../middleware/roles');

// Acceso para Soporte, Contenido y Admin
const modAuth = [auth, roles(['ROL_QF_SOPORTE', 'ROL_QF_CONTENIDO', 'ROL_QF_ADMIN'])];

// @route   GET api/reportes
// @desc    Obtener lista de reportes de contenido
// @access  Private (Soporte, Contenido y Admin)
router.get('/', modAuth, async (req, res) => {
  const { estado } = req.query;

  try {
    let query = `SELECT * FROM REPORTES_CONTENIDO`;
    const binds = {};

    if (estado) {
      query += ` WHERE ESTADO_REPORTE = :estado`;
      binds.estado = estado;
    }
    
    // Si tenemos una consulta parametrizada por estado, la ordenamos
    query += ` ORDER BY FECHA_REPORTE DESC`;

    const result = await dbConfig.execute(query, binds);
    res.json(result.rows);
  } catch (err) {
    console.error('Error al recuperar reportes:', err.message);
    res.status(500).json({ error: 'Error del servidor al listar reportes de moderación.' });
  }
});

// @route   PUT api/reportes/:id/assign
// @desc    Asignar moderador a un reporte (Soporte o Contenido)
// @access  Private (Soporte, Contenido y Admin)
router.put('/:id/assign', modAuth, async (req, res) => {
  const id_reporte = parseInt(req.params.id);
  const { id_moderador } = req.body; // ID de Empleado (moderador)

  if (!id_moderador) {
    return res.status(400).json({ error: 'El ID del moderador es obligatorio.' });
  }

  try {
    const result = await dbConfig.execute(
      `UPDATE REPORTES_CONTENIDO 
       SET ID_MODERADOR = :id_moderador, ESTADO_REPORTE = 'EN_REVISION' 
       WHERE ID_REPORTE = :id_reporte`,
      { id_moderador: parseInt(id_moderador), id_reporte }
    );

    if (result.rowsAffected === 0) {
      return res.status(404).json({ error: 'Reporte no encontrado.' });
    }

    res.json({ message: 'Moderador asignado correctamente. El reporte está ahora EN_REVISION.' });
  } catch (err) {
    console.error('Error asignando moderador:', err.message);
    res.status(500).json({ error: 'Error al asignar moderador al reporte.' });
  }
});

// @route   PUT api/reportes/:id/resolve
// @desc    Resolver o rechazar un reporte de contenido
// @access  Private (Soporte, Contenido y Admin)
router.put('/:id/resolve', modAuth, async (req, res) => {
  const id_reporte = parseInt(req.params.id);
  const { estado_reporte, observacion_mod } = req.body; // 'RESUELTO' o 'RECHAZADO'

  if (!['RESUELTO', 'RECHAZADO'].includes(estado_reporte)) {
    return res.status(400).json({ error: 'El estado debe ser RESUELTO o RECHAZADO.' });
  }

  try {
    const result = await dbConfig.execute(
      `UPDATE REPORTES_CONTENIDO 
       SET ESTADO_REPORTE = :estado_reporte, 
           FECHA_RESOLUCION = SYSDATE, 
           OBSERVACION_MOD = :observacion_mod 
       WHERE ID_REPORTE = :id_reporte`,
      {
        estado_reporte,
        observacion_mod: observacion_mod || '',
        id_reporte
      }
    );

    if (result.rowsAffected === 0) {
      return res.status(404).json({ error: 'Reporte no encontrado para resolver.' });
    }

    res.json({ message: `Reporte actualizado a estado ${estado_reporte} correctamente.` });
  } catch (err) {
    console.error('Error al resolver reporte:', err.message);
    res.status(500).json({ error: 'Fallo al guardar resolución del reporte.' });
  }
});

module.exports = router;
