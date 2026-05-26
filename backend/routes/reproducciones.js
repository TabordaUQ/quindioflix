const express = require('express');
const router = express.Router();
const dbConfig = require('../config/oracle');
const auth = require('../middleware/auth');
const roles = require('../middleware/roles');

// Acceso para ROL_QF_SOPORTE y ROL_QF_ADMIN
const soporteAuth = [auth, roles(['ROL_QF_SOPORTE', 'ROL_QF_ADMIN'])];

// @route   GET api/reproducciones/history
// @desc    Ver historial de reproducciones completo (V_HISTORIAL_REPRODUCCIONES)
// @access  Private (Soporte y Admin)
router.get('/history', soporteAuth, async (req, res) => {
  const { dispositivo, usuario } = req.query;

  try {
    let query = `SELECT ID_REPRODUCCION, ID_USUARIO, NOMBRE_USUARIO, ID_PERFIL, NOMBRE_PERFIL, TIPO_PERFIL, ID_CONTENIDO, CONTENIDO, CATEGORIA, NUMERO_EPISODIO, TITULO_EP, FECHA_HORA_INICIO, FECHA_HORA_FIN, MINUTOS_REPRODUCIDOS, PORCENTAJE_AVANCE, ESTADO_REPRODUCCION, DISPOSITIVO FROM V_HISTORIAL_REPRODUCCIONES WHERE 1=1`;
    const binds = {};

    if (dispositivo) {
      query += ` AND DISPOSITIVO = :dispositivo`;
      binds.dispositivo = dispositivo;
    }
    if (usuario) {
      query += ` AND (UPPER(NOMBRE_USUARIO) LIKE UPPER(:usuario) OR ID_USUARIO = :id_usuario)`;
      binds.usuario = `%${usuario}%`;
      if (!isNaN(usuario)) {
        binds.id_usuario = parseInt(usuario);
      } else {
        binds.id_usuario = -1;
      }
    }

    query += ` ORDER BY FECHA_HORA_INICIO DESC`;

    const result = await dbConfig.execute(query, binds);
    res.json(result.rows);
  } catch (err) {
    console.error('Error al obtener historial de reproducción:', err.message);
    res.status(500).json({ error: 'Error del servidor al obtener historial.' });
  }
});

// @route   GET api/reproducciones/ranking
// @desc    Ranking de contenido más reproducido (V_CONTENIDO_MAS_REPRODUCIDO)
// @access  Private (Soporte y Admin)
router.get('/ranking', soporteAuth, async (req, res) => {
  try {
    const result = await dbConfig.execute(
      `SELECT ID_CONTENIDO, TITULO, CATEGORIA, ES_ORIGINAL, TOTAL_REPRODUCCIONES, PERFILES_UNICOS, PROMEDIO_AVANCE, REPRODUCCIONES_COMPLETAS FROM V_CONTENIDO_MAS_REPRODUCIDO`
    );
    res.json(result.rows);
  } catch (err) {
    console.error('Error cargando ranking de reproducciones:', err.message);
    res.status(500).json({ error: 'Error al recuperar ranking de contenidos.' });
  }
});

// @route   GET api/reproducciones/devices
// @desc    Estadísticas de uso por dispositivo (V_USO_POR_DISPOSITIVO)
// @access  Private (Soporte y Admin)
router.get('/devices', soporteAuth, async (req, res) => {
  try {
    const result = await dbConfig.execute(
      `SELECT DISPOSITIVO, TOTAL_REPRODUCCIONES, PERFILES_UNICOS, PROMEDIO_AVANCE FROM V_USO_POR_DISPOSITIVO`
    );
    res.json(result.rows);
  } catch (err) {
    console.error('Error cargando uso por dispositivo:', err.message);
    res.status(500).json({ error: 'Error al recuperar estadísticas de dispositivos.' });
  }
});

// @route   GET api/reproducciones/calificaciones
// @desc    Resumen de calificaciones (V_CALIFICACIONES_RESUMEN) e historial de reseñas
// @access  Private (Soporte y Admin)
router.get('/calificaciones', soporteAuth, async (req, res) => {
  try {
    const summary = await dbConfig.execute(
      `SELECT ID_CONTENIDO, TITULO, CATEGORIA, TOTAL_CALIFICACIONES, PROMEDIO_ESTRELLAS, MIN_ESTRELLAS, MAX_ESTRELLAS, TOTAL_RESENAS FROM V_CALIFICACIONES_RESUMEN ORDER BY PROMEDIO_ESTRELLAS DESC`
    );

    // Obtener detalles individuales de reseñas
    const details = await dbConfig.execute(
      `SELECT c.ID_CALIFICACION, c.ESTRELLAS, c.RESENA, TO_CHAR(c.FECHA_CALIFICACION, 'YYYY-MM-DD') AS FECHA, 
              perf.NOMBRE_PERFIL, cont.TITULO AS CONTENIDO
       FROM CALIFICACIONES c
       JOIN PERFILES perf ON c.ID_PERFIL = perf.ID_PERFIL
       JOIN CONTENIDO cont ON c.ID_CONTENIDO = cont.ID_CONTENIDO
       ORDER BY c.FECHA_CALIFICACION DESC`
    );

    res.json({
      resumen: summary.rows,
      reseñas: details.rows
    });
  } catch (err) {
    console.error('Error cargando calificaciones:', err.message);
    res.status(500).json({ error: 'Error al obtener calificaciones y reseñas.' });
  }
});

// @route   GET api/reproducciones/reporte-consumo
// @desc    Ejecutar sp_rep_consumo para reporte de consumo de usuario por fecha
// @access  Private (Soporte y Admin)
router.get('/reporte-consumo', soporteAuth, async (req, res) => {
  const { id_usuario, fecha_ini, fecha_fin } = req.query;

  if (!id_usuario) {
    return res.status(400).json({ error: 'El ID de usuario es obligatorio.' });
  }

  try {
    let result;
    if (dbConfig.isMock()) {
      // En modo simulado, el mock engine captura el string SP_REP_CONSUMO y lo ejecuta directamente en JS
      result = await dbConfig.execute(
        `SELECT * FROM SP_REP_CONSUMO`,
        { id_usuario, fecha_ini, fecha_fin }
      );
    } else {
      // En Oracle DB real, se ejecutaría llamando al SP y recuperando un cursor de salida
      // o mapeando una función estructurada. Para compatibilidad estándar usaremos una llamada SQL cursada:
      // O podemos simularlo devolviendo una consulta directa si la DB lo prefiere,
      // pero por fidelidad al requerimiento ejecutamos el procedimiento o un SELECT equivalente
      result = await dbConfig.execute(
        `SELECT ID_REPRODUCCION, NOMBRE_PERFIL AS PERFIL, CONTENIDO, 
                CATEGORIA AS TIPO, TITULO_EP AS EPISODIO, FECHA_HORA_INICIO AS FECHA,
                MINUTOS_REPRODUCIDOS AS MINUTOS, DISPOSITIVO
         FROM V_HISTORIAL_REPRODUCCIONES
         WHERE ID_USUARIO = :id_usuario
           AND FECHA_HORA_INICIO >= TO_DATE(:fecha_ini, 'YYYY-MM-DD')
           AND FECHA_HORA_INICIO <= TO_DATE(:fecha_fin, 'YYYY-MM-DD')`,
        {
          id_usuario: parseInt(id_usuario),
          fecha_ini: fecha_ini || '2020-01-01',
          fecha_fin: fecha_fin || '2030-12-31'
        }
      );
    }

    res.json(result.rows);
  } catch (err) {
    console.error('Error al generar sp_rep_consumo:', err.message);
    res.status(500).json({ error: `Fallo al generar reporte: ${err.message}` });
  }
});

// @route   GET api/reproducciones/vistas/recientes
// @desc    Ver reproducciones recientes de los últimos 30 días (V_REPRODUCCIONES_RECIENTES)
// @access  Private (Soporte y Admin)
router.get('/vistas/recientes', soporteAuth, async (req, res) => {
  try {
    const result = await dbConfig.execute('SELECT * FROM V_REPRODUCCIONES_RECIENTES');
    res.json(result.rows);
  } catch (err) {
    console.error('Error en vistas/recientes:', err.message);
    res.status(500).json({ error: 'Error interno del servidor.' });
  }
});

module.exports = router;

