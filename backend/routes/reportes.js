const express = require('express');
const router = express.Router();
const dbConfig = require('../config/oracle');
const auth = require('../middleware/auth');
const roles = require('../middleware/roles');

// Acceso para Soporte y Admin
const modAuth = [auth, roles(['ROL_QF_SOPORTE', 'ROL_QF_ADMIN'])];

// ----------------------------------------------------------
// MODERACIÓN DE REPORTES DE CONTENIDO
// ----------------------------------------------------------

// @route   GET api/reportes
// @desc    Listar reportes de contenido
// @access  Private (Soporte y Admin)
router.get('/', modAuth, async (req, res) => {
  const { estado } = req.query;
  try {
    let query = `SELECT * FROM REPORTES_CONTENIDO`;
    const binds = {};
    if (estado) {
      query += ` WHERE ESTADO_REPORTE = :estado`;
      binds.estado = estado;
    }
    query += ` ORDER BY FECHA_REPORTE DESC`;
    const result = await dbConfig.execute(query, binds);
    res.json(result.rows);
  } catch (err) {
    console.error('Error al recuperar reportes:', err.message);
    res.status(500).json({ error: 'Error del servidor al listar reportes de moderación.' });
  }
});

// @route   PUT api/reportes/:id/assign
// @desc    Asignar moderador a un reporte
// @access  Private (Soporte y Admin)
router.put('/:id/assign', modAuth, async (req, res) => {
  const id_reporte = parseInt(req.params.id);
  const { id_moderador } = req.body;
  if (!id_moderador) return res.status(400).json({ error: 'El ID del moderador es obligatorio.' });
  try {
    const result = await dbConfig.execute(
      `UPDATE REPORTES_CONTENIDO SET ID_MODERADOR = :id_moderador, ESTADO_REPORTE = 'EN_REVISION' WHERE ID_REPORTE = :id_reporte`,
      { id_moderador: parseInt(id_moderador), id_reporte }
    );
    if (result.rowsAffected === 0) return res.status(404).json({ error: 'Reporte no encontrado.' });
    res.json({ message: 'Moderador asignado correctamente. El reporte está ahora EN_REVISION.' });
  } catch (err) {
    console.error('Error asignando moderador:', err.message);
    res.status(500).json({ error: 'Error al asignar moderador al reporte.' });
  }
});

// @route   PUT api/reportes/:id/resolve
// @desc    Resolver o rechazar un reporte de contenido
// @access  Private (Soporte y Admin)
router.put('/:id/resolve', modAuth, async (req, res) => {
  const id_reporte = parseInt(req.params.id);
  const { estado_reporte, observacion_mod } = req.body;
  if (!['RESUELTO', 'RECHAZADO'].includes(estado_reporte)) {
    return res.status(400).json({ error: 'El estado debe ser RESUELTO o RECHAZADO.' });
  }
  try {
    const result = await dbConfig.execute(
      `UPDATE REPORTES_CONTENIDO SET ESTADO_REPORTE = :estado_reporte, FECHA_RESOLUCION = SYSDATE, OBSERVACION_MOD = :observacion_mod WHERE ID_REPORTE = :id_reporte`,
      { estado_reporte, observacion_mod: observacion_mod || '', id_reporte }
    );
    if (result.rowsAffected === 0) return res.status(404).json({ error: 'Reporte no encontrado para resolver.' });
    res.json({ message: `Reporte actualizado a estado ${estado_reporte} correctamente.` });
  } catch (err) {
    console.error('Error al resolver reporte:', err.message);
    res.status(500).json({ error: 'Fallo al guardar resolución del reporte.' });
  }
});

// ----------------------------------------------------------
// P1: Top 10 contenido más reproducido por ciudad
// GET /api/reportes/top-contenido-ciudad?ciudad=Armenia
// ----------------------------------------------------------
router.get('/top-contenido-ciudad', modAuth, async (req, res) => {
  const { ciudad } = req.query;
  if (!ciudad) return res.status(400).json({ error: 'Parámetro ciudad es requerido.' });
  const query = `
    SELECT *
    FROM (
        SELECT c.TITULO,
               cat.NOMBRE_CAT AS categoria,
               c.CLASIFICACION_EDAD,
               CASE c.ES_ORIGINAL WHEN 'S' THEN 'Original QFlix' ELSE 'Externo' END AS origen,
               COUNT(r.ID_REPRODUCCION) AS total_reproducciones,
               COUNT(DISTINCT r.ID_PERFIL) AS perfiles_unicos,
               ROUND(AVG(r.PORCENTAJE_AVANCE), 1) AS promedio_avance,
               COUNT(CASE WHEN r.PORCENTAJE_AVANCE >= 90 THEN 1 END) AS reproducciones_completas,
               COUNT(CASE WHEN r.DISPOSITIVO = 'TV' THEN 1 END) AS dispositivos_tv,
               COUNT(CASE WHEN r.DISPOSITIVO = 'CELULAR' THEN 1 END) AS dispositivos_celular
        FROM REPRODUCCIONES r
        JOIN CONTENIDO c ON r.ID_CONTENIDO = c.ID_CONTENIDO
        JOIN CATEGORIAS cat ON c.ID_CATEGORIA = cat.ID_CATEGORIA
        JOIN PERFILES pr ON r.ID_PERFIL = pr.ID_PERFIL
        JOIN USUARIOS u ON pr.ID_USUARIO = u.ID_USUARIO
        WHERE u.CIUDAD_RESIDENCIA = :ciudad_param
        GROUP BY c.TITULO, cat.NOMBRE_CAT, c.CLASIFICACION_EDAD,
                 CASE c.ES_ORIGINAL WHEN 'S' THEN 'Original QFlix' ELSE 'Externo' END
        ORDER BY total_reproducciones DESC
    ) WHERE ROWNUM <= 10
  `;
  try {
    const result = await dbConfig.execute(query, { ciudad_param: ciudad });
    res.json(result.rows);
  } catch (err) {
    console.error('Error en top-contenido-ciudad:', err.message);
    res.status(500).json({ error: 'Error interno del servidor.' });
  }
});

// ----------------------------------------------------------
// P1B: Top 5 series más vistas en una ciudad
// GET /api/reportes/top-series-ciudad?ciudad=Armenia
// ----------------------------------------------------------
router.get('/top-series-ciudad', modAuth, async (req, res) => {
  const { ciudad } = req.query;
  if (!ciudad) return res.status(400).json({ error: 'Parámetro ciudad es requerido.' });
  const query = `
    SELECT * FROM (
      SELECT c.TITULO,
             COUNT(r.ID_REPRODUCCION) AS total_reproducciones,
             COUNT(DISTINCT r.ID_PERFIL) AS perfiles_unicos,
             ROUND(AVG(r.PORCENTAJE_AVANCE), 1) AS promedio_avance,
             SUM(CASE WHEN r.PORCENTAJE_AVANCE >= 90 THEN 1 ELSE 0 END) AS reproducciones_completas,
             COUNT(DISTINCT t.NUMERO_TEMP) AS total_temporadas
      FROM REPRODUCCIONES r
      JOIN CONTENIDO c ON r.ID_CONTENIDO = c.ID_CONTENIDO
      JOIN CATEGORIAS cat ON c.ID_CATEGORIA = cat.ID_CATEGORIA
      LEFT JOIN TEMPORADAS t ON t.ID_CONTENIDO = c.ID_CONTENIDO
      JOIN PERFILES pr ON r.ID_PERFIL = pr.ID_PERFIL
      JOIN USUARIOS u ON pr.ID_USUARIO = u.ID_USUARIO
      WHERE u.CIUDAD_RESIDENCIA = :ciudad_param
        AND cat.NOMBRE_CAT = 'SERIE'
      GROUP BY c.TITULO
      ORDER BY total_reproducciones DESC
    ) WHERE ROWNUM <= 5
  `;
  try {
    const result = await dbConfig.execute(query, { ciudad_param: ciudad });
    res.json(result.rows);
  } catch (err) {
    console.error('Error en top-series-ciudad:', err.message);
    res.status(500).json({ error: 'Error interno del servidor.' });
  }
});

// ----------------------------------------------------------
// P1C: Top 5 películas más vistas en una ciudad
// GET /api/reportes/top-peliculas-ciudad?ciudad=Armenia
// ----------------------------------------------------------
router.get('/top-peliculas-ciudad', modAuth, async (req, res) => {
  const { ciudad } = req.query;
  if (!ciudad) return res.status(400).json({ error: 'Parámetro ciudad es requerido.' });
  const query = `
    SELECT * FROM (
      SELECT c.TITULO,
             CASE c.ES_ORIGINAL WHEN 'S' THEN 'Original QFlix' ELSE 'Externo' END AS origen,
             c.CLASIFICACION_EDAD,
             COUNT(r.ID_REPRODUCCION) AS total_reproducciones,
             COUNT(DISTINCT r.ID_PERFIL) AS perfiles_unicos,
             ROUND(AVG(r.PORCENTAJE_AVANCE), 1) AS promedio_avance,
             SUM(CASE WHEN r.PORCENTAJE_AVANCE >= 90 THEN 1 ELSE 0 END) AS reproducciones_completas,
             COUNT(CASE WHEN r.DISPOSITIVO = 'TV' THEN 1 END) AS dispositivos_tv,
             COUNT(CASE WHEN r.DISPOSITIVO = 'CELULAR' THEN 1 END) AS dispositivos_celular
      FROM REPRODUCCIONES r
      JOIN CONTENIDO c ON r.ID_CONTENIDO = c.ID_CONTENIDO
      JOIN PELICULAS p ON c.ID_CONTENIDO = p.ID_CONTENIDO
      JOIN PERFILES pr ON r.ID_PERFIL = pr.ID_PERFIL
      JOIN USUARIOS u ON pr.ID_USUARIO = u.ID_USUARIO
      WHERE u.CIUDAD_RESIDENCIA = :ciudad_param
      GROUP BY c.TITULO, c.ES_ORIGINAL, c.CLASIFICACION_EDAD
      ORDER BY total_reproducciones DESC
    ) WHERE ROWNUM <= 5
  `;
  try {
    const result = await dbConfig.execute(query, { ciudad_param: ciudad });
    res.json(result.rows);
  } catch (err) {
    console.error('Error en top-peliculas-ciudad:', err.message);
    res.status(500).json({ error: 'Error interno del servidor.' });
  }
});

// ----------------------------------------------------------
// P2: Ingresos por plan en mes y año específico
// GET /api/reportes/ingresos-plan-mes?mes=5&anio=2025
// ----------------------------------------------------------
router.get('/ingresos-plan-mes', modAuth, async (req, res) => {
  const { mes, anio } = req.query;
  if (!mes || !anio) return res.status(400).json({ error: 'Parámetros mes y anio son requeridos.' });
  const query = `
    SELECT p.NOMBRE_PLAN,
           p.CALIDAD_VIDEO,
           nc.MAX_PANTALLAS,
           nc.MAX_PERFILES,
           COUNT(pa.ID_PAGO) AS total_pagos,
           COUNT(DISTINCT pa.ID_USUARIO) AS usuarios_pagantes,
           SUM(pa.MONTO) AS ingresos_brutos,
           SUM(pa.DESCUENTO_PCT * pa.MONTO / 100) AS descuentos,
           SUM(pa.MONTO - (pa.DESCUENTO_PCT * pa.MONTO / 100)) AS ingresos_netos,
           ROUND(AVG(pa.MONTO), 2) AS ticket_promedio,
           SUM(CASE WHEN pa.DESCUENTO_PCT > 0 THEN 1 ELSE 0 END) AS pagos_con_descuento,
           pa.METODO_PAGO
    FROM PAGOS pa
    JOIN PLANES p ON pa.ID_PLAN = p.ID_PLAN
    JOIN NIVELES_CALIDAD nc ON p.CALIDAD_VIDEO = nc.CALIDAD_VIDEO
    WHERE EXTRACT(MONTH FROM pa.FECHA_PAGO) = :mes_param
      AND EXTRACT(YEAR FROM pa.FECHA_PAGO) = :anio_param
      AND pa.ESTADO_PAGO = 'EXITOSO'
    GROUP BY p.NOMBRE_PLAN, p.CALIDAD_VIDEO, nc.MAX_PANTALLAS, nc.MAX_PERFILES, pa.METODO_PAGO
  `;
  try {
    const result = await dbConfig.execute(query, { mes_param: parseInt(mes), anio_param: parseInt(anio) });
    res.json(result.rows);
  } catch (err) {
    console.error('Error en ingresos-plan-mes:', err.message);
    res.status(500).json({ error: 'Error interno del servidor.' });
  }
});

// ----------------------------------------------------------
// P2B: Evolución mensual de ingresos para un año
// GET /api/reportes/evolucion-mensual?anio=2025
// ----------------------------------------------------------
router.get('/evolucion-mensual', modAuth, async (req, res) => {
  const { anio } = req.query;
  if (!anio) return res.status(400).json({ error: 'Parámetro anio es requerido.' });
  const query = `
    SELECT EXTRACT(MONTH FROM FECHA_PAGO) AS mes,
           TO_CHAR(TO_DATE(EXTRACT(MONTH FROM FECHA_PAGO), 'MM'), 'Month') AS nombre_mes,
           COUNT(ID_PAGO) AS total_pagos,
           SUM(MONTO - (DESCUENTO_PCT * MONTO / 100)) AS ingresos_netos,
           COUNT(DISTINCT ID_USUARIO) AS usuarios_activos
    FROM PAGOS
    WHERE EXTRACT(YEAR FROM FECHA_PAGO) = :anio_param
    GROUP BY EXTRACT(MONTH FROM FECHA_PAGO)
    ORDER BY mes
  `;
  try {
    const result = await dbConfig.execute(query, { anio_param: parseInt(anio) });
    res.json(result.rows);
  } catch (err) {
    console.error('Error en evolucion-mensual:', err.message);
    res.status(500).json({ error: 'Error interno del servidor.' });
  }
});

// ----------------------------------------------------------
// P3: Calificación promedio por categoría para un género
// GET /api/reportes/calificacion-genero?genero=Accion
// ----------------------------------------------------------
router.get('/calificacion-genero', modAuth, async (req, res) => {
  const { genero } = req.query;
  if (!genero) return res.status(400).json({ error: 'Parámetro genero es requerido.' });
  const query = `
    SELECT cat.NOMBRE_CAT AS categoria,
           g.NOMBRE_GENERO AS genero,
           COUNT(c.ID_CONTENIDO) AS total_titulos,
           COUNT(cal.ID_CALIFICACION) AS total_calificaciones,
           ROUND(AVG(cal.ESTRELLAS), 2) AS promedio_estrellas,
           MIN(cal.ESTRELLAS) AS min_estrellas,
           MAX(cal.ESTRELLAS) AS max_estrellas,
           SUM(CASE WHEN cal.ESTRELLAS = 5 THEN 1 ELSE 0 END) AS cinco_estrellas,
           SUM(CASE WHEN cal.ESTRELLAS = 4 THEN 1 ELSE 0 END) AS cuatro_estrellas,
           SUM(CASE WHEN cal.ESTRELLAS = 3 THEN 1 ELSE 0 END) AS tres_estrellas,
           SUM(CASE WHEN cal.ESTRELLAS <= 2 THEN 1 ELSE 0 END) AS uno_dos_estrellas,
           ROUND(SUM(CASE WHEN cal.ESTRELLAS = 5 THEN 1 ELSE 0 END) / COUNT(cal.ID_CALIFICACION) * 100, 1) AS porcentaje_satisfaccion
    FROM CALIFICACIONES cal
    JOIN CONTENIDO c ON cal.ID_CONTENIDO = c.ID_CONTENIDO
    JOIN CONTENIDO_GENERO cg ON c.ID_CONTENIDO = cg.ID_CONTENIDO
    JOIN GENEROS g ON cg.ID_GENERO = g.ID_GENERO
    JOIN CATEGORIAS cat ON c.ID_CATEGORIA = cat.ID_CATEGORIA
    WHERE g.NOMBRE_GENERO = :genero_param
    GROUP BY cat.NOMBRE_CAT, g.NOMBRE_GENERO
    ORDER BY promedio_estrellas DESC
  `;
  try {
    const result = await dbConfig.execute(query, { genero_param: genero });
    res.json(result.rows);
  } catch (err) {
    console.error('Error en calificacion-genero:', err.message);
    res.status(500).json({ error: 'Error interno del servidor.' });
  }
});

// ----------------------------------------------------------
// P3B: Ranking de géneros por calificación en una categoría
// GET /api/reportes/ranking-generos-categoria?categoria=Series
// ----------------------------------------------------------
router.get('/ranking-generos-categoria', modAuth, async (req, res) => {
  const { categoria } = req.query;
  if (!categoria) return res.status(400).json({ error: 'Parámetro categoria es requerido.' });
  const query = `
    SELECT g.NOMBRE_GENERO AS genero,
           COUNT(cal.ID_CALIFICACION) AS total_calificaciones,
           ROUND(AVG(cal.ESTRELLAS), 2) AS promedio_estrellas,
           LISTAGG(c.TITULO, ', ') WITHIN GROUP (ORDER BY c.TITULO) AS titulos
    FROM CALIFICACIONES cal
    JOIN CONTENIDO c ON cal.ID_CONTENIDO = c.ID_CONTENIDO
    JOIN CONTENIDO_GENERO cg ON c.ID_CONTENIDO = cg.ID_CONTENIDO
    JOIN GENEROS g ON cg.ID_GENERO = g.ID_GENERO
    JOIN CATEGORIAS cat ON c.ID_CATEGORIA = cat.ID_CATEGORIA
    WHERE cat.NOMBRE_CAT = :categoria_param
    GROUP BY g.NOMBRE_GENERO
    ORDER BY promedio_estrellas DESC
  `;
  try {
    const result = await dbConfig.execute(query, { categoria_param: categoria });
    res.json(result.rows);
  } catch (err) {
    console.error('Error en ranking-generos-categoria:', err.message);
    res.status(500).json({ error: 'Error interno del servidor.' });
  }
});

// ----------------------------------------------------------
// P4: Perfil de consumo de un usuario específico
// GET /api/reportes/perfil-consumo-usuario?id_usuario=1
// ----------------------------------------------------------
router.get('/perfil-consumo-usuario', modAuth, async (req, res) => {
  const { id_usuario } = req.query;
  if (!id_usuario) return res.status(400).json({ error: 'Parámetro id_usuario es requerido.' });
  const query = `
    SELECT u.NOMBRE || ' ' || u.APELLIDO AS NOMBRE_COMPLETO,
           u.CIUDAD_RESIDENCIA,
           pl.NOMBRE_PLAN,
           pl.PRECIO_MENSUAL,
           COUNT(r.ID_REPRODUCCION) AS total_reproducciones,
           ROUND(AVG(r.PORCENTAJE_AVANCE), 1) AS promedio_avance,
           SUM(CASE WHEN r.PORCENTAJE_AVANCE >= 90 THEN 1 ELSE 0 END) AS reproducciones_completas,
           SUM(CASE WHEN r.DISPOSITIVO = 'TV' THEN 1 ELSE 0 END) AS dispositivos_tv,
           SUM(CASE WHEN r.DISPOSITIVO = 'CELULAR' THEN 1 ELSE 0 END) AS dispositivos_celular,
           SUM(CASE WHEN r.DISPOSITIVO = 'TABLET' THEN 1 ELSE 0 END) AS dispositivos_tablet,
           SUM(CASE WHEN r.DISPOSITIVO = 'PC' THEN 1 ELSE 0 END) AS dispositivos_pc
    FROM USUARIOS u
    JOIN PLANES pl ON u.ID_PLAN = pl.ID_PLAN
    LEFT JOIN PERFILES pr ON u.ID_USUARIO = pr.ID_USUARIO
    LEFT JOIN REPRODUCCIONES r ON pr.ID_PERFIL = r.ID_PERFIL
    WHERE u.ID_USUARIO = :id_usuario_param
    GROUP BY u.NOMBRE, u.APELLIDO, u.CIUDAD_RESIDENCIA, pl.NOMBRE_PLAN, pl.PRECIO_MENSUAL
  `;
  try {
    const result = await dbConfig.execute(query, { id_usuario_param: parseInt(id_usuario) });
    res.json(result.rows[0] || {});
  } catch (err) {
    console.error('Error en perfil-consumo-usuario:', err.message);
    res.status(500).json({ error: 'Error interno del servidor.' });
  }
});

// ----------------------------------------------------------
// P5: Reporte de pagos fallidos en rango de fechas
// GET /api/reportes/pagos-fallidos?fecha_ini=2025-01-01&fecha_fin=2025-12-31
// ----------------------------------------------------------
router.get('/pagos-fallidos', modAuth, async (req, res) => {
  const { fecha_ini, fecha_fin } = req.query;
  if (!fecha_ini || !fecha_fin) return res.status(400).json({ error: 'Parámetros fecha_ini y fecha_fin son requeridos.' });
  const query = `
    SELECT u.NOMBRE || ' ' || u.APELLIDO AS NOMBRE_COMPLETO,
           u.CIUDAD_RESIDENCIA,
           pl.NOMBRE_PLAN,
           pa.METODO_PAGO,
           pa.ESTADO_PAGO,
           pa.MONTO,
           TO_CHAR(pa.FECHA_PAGO, 'YYYY-MM-DD') AS fecha_pago,
           CASE pa.ESTADO_PAGO
        WHEN 'FALLIDO' THEN 'Reintentar pago'
        WHEN 'PENDIENTE' THEN 'Verificar con banco'
        WHEN 'REEMBOLSADO' THEN 'Devolucion procesada'
        ELSE 'Accion desconocida' END AS accion_recomendada
    FROM PAGOS pa
    JOIN USUARIOS u ON pa.ID_USUARIO = u.ID_USUARIO
    JOIN PLANES pl ON pa.ID_PLAN = pl.ID_PLAN
    WHERE pa.ESTADO_PAGO NOT IN ('COMPLETADO', 'APROBADO')
      AND pa.FECHA_PAGO BETWEEN TO_DATE(:fecha_ini_param, 'YYYY-MM-DD')
                             AND TO_DATE(:fecha_fin_param, 'YYYY-MM-DD')
    ORDER BY pa.FECHA_PAGO DESC
  `;
  try {
    const result = await dbConfig.execute(query, { fecha_ini_param: fecha_ini, fecha_fin_param: fecha_fin });
    res.json(result.rows);
  } catch (err) {
    console.error('Error en pagos-fallidos:', err.message);
    res.status(500).json({ error: 'Error interno del servidor.' });
  }
});

// ----------------------------------------------------------
// PIVOT Endpoints
// ----------------------------------------------------------

// Pivot: usuarios activos por ciudad × plan
router.get('/pivot-usuarios-ciudad-plan', modAuth, async (req, res) => {
  const query = `
    SELECT * FROM (
      SELECT u.CIUDAD_RESIDENCIA AS ciudad, p.NOMBRE_PLAN, COUNT(*) AS cnt
      FROM USUARIOS u
      JOIN PLANES p ON u.ID_PLAN = p.ID_PLAN
      GROUP BY u.CIUDAD_RESIDENCIA, p.NOMBRE_PLAN
    )
    PIVOT (
      SUM(cnt) FOR NOMBRE_PLAN IN ('BASICO' AS basico, 'ESTANDAR' AS estandar, 'PREMIUM' AS premium)
    )
    ORDER BY ciudad
  `;
  try {
    const result = await dbConfig.execute(query, {});
    res.json(result.rows);
  } catch (err) {
    console.error('Error en pivot-usuarios-ciudad-plan:', err.message);
    res.status(500).json({ error: 'Error interno del servidor.' });
  }
});

// Pivot: ingresos netos por ciudad × plan
router.get('/pivot-ingresos-ciudad-plan', modAuth, async (req, res) => {
  const query = `
    SELECT * FROM (
      SELECT u.CIUDAD_RESIDENCIA AS ciudad, p.NOMBRE_PLAN,
             SUM(pa.MONTO - (pa.DESCUENTO_PCT * pa.MONTO / 100)) AS ingreso_neto
      FROM PAGOS pa
      JOIN USUARIOS u ON pa.ID_USUARIO = u.ID_USUARIO
      JOIN PLANES p ON pa.ID_PLAN = p.ID_PLAN
      GROUP BY u.CIUDAD_RESIDENCIA, p.NOMBRE_PLAN
    )
    PIVOT (
      SUM(ingreso_neto) FOR NOMBRE_PLAN IN ('BASICO' AS basico, 'ESTANDAR' AS estandar, 'PREMIUM' AS premium)
    )
    ORDER BY ciudad
  `;
  try {
    const result = await dbConfig.execute(query, {});
    res.json(result.rows);
  } catch (err) {
    console.error('Error en pivot-ingresos-ciudad-plan:', err.message);
    res.status(500).json({ error: 'Error interno del servidor.' });
  }
});

// Pivot: reproducciones por categoría × dispositivo
router.get('/pivot-reproducciones-categoria-dispositivo', modAuth, async (req, res) => {
  const query = `
    SELECT * FROM (
      SELECT cat.NOMBRE_CAT AS categoria, r.DISPOSITIVO, COUNT(*) AS cnt
      FROM REPRODUCCIONES r
      JOIN CONTENIDO c ON r.ID_CONTENIDO = c.ID_CONTENIDO
      JOIN CATEGORIAS cat ON c.ID_CATEGORIA = cat.ID_CATEGORIA
      GROUP BY cat.NOMBRE_CAT, r.DISPOSITIVO
    )
    PIVOT (
      SUM(cnt) FOR DISPOSITIVO IN ('CELULAR' AS celular, 'TABLET' AS tablet, 'TV' AS tv, 'COMPUTADOR' AS computador)
    )
    ORDER BY categoria
  `;
  try {
    const result = await dbConfig.execute(query, {});
    res.json(result.rows);
  } catch (err) {
    console.error('Error en pivot-reproducciones-categoria-dispositivo:', err.message);
    res.status(500).json({ error: 'Error interno del servidor.' });
  }
});

// Pivot: reproducciones completas por categoría × dispositivo
router.get('/pivot-completas-categoria-dispositivo', modAuth, async (req, res) => {
  const query = `
    SELECT * FROM (
      SELECT cat.NOMBRE_CAT AS categoria, r.DISPOSITIVO,
             SUM(CASE WHEN r.PORCENTAJE_AVANCE >= 90 THEN 1 ELSE 0 END) AS completas
      FROM REPRODUCCIONES r
      JOIN CONTENIDO c ON r.ID_CONTENIDO = c.ID_CONTENIDO
      JOIN CATEGORIAS cat ON c.ID_CATEGORIA = cat.ID_CATEGORIA
      GROUP BY cat.NOMBRE_CAT, r.DISPOSITIVO
    )
    PIVOT (
      SUM(completas) FOR DISPOSITIVO IN ('CELULAR' AS celular, 'TABLET' AS tablet, 'TV' AS tv, 'COMPUTADOR' AS computador)
    )
    ORDER BY categoria
  `;
  try {
    const result = await dbConfig.execute(query, {});
    res.json(result.rows);
  } catch (err) {
    console.error('Error en pivot-completas-categoria-dispositivo:', err.message);
    res.status(500).json({ error: 'Error interno del servidor.' });
  }
});

// ----------------------------------------------------------
// UNPIVOT Endpoint
// ----------------------------------------------------------
router.get('/unpivot-reproducciones', modAuth, async (req, res) => {
  const query = `
    SELECT categoria, dispositivo, cantidad FROM (
      SELECT cat.NOMBRE_CAT AS categoria,
             SUM(CASE WHEN r.DISPOSITIVO = 'CELULAR' THEN 1 ELSE 0 END) AS celular,
             SUM(CASE WHEN r.DISPOSITIVO = 'TABLET' THEN 1 ELSE 0 END) AS tablet,
             SUM(CASE WHEN r.DISPOSITIVO = 'TV' THEN 1 ELSE 0 END) AS tv,
             SUM(CASE WHEN r.DISPOSITIVO = 'COMPUTADOR' THEN 1 ELSE 0 END) AS computador
      FROM REPRODUCCIONES r
      JOIN CONTENIDO c ON r.ID_CONTENIDO = c.ID_CONTENIDO
      JOIN CATEGORIAS cat ON c.ID_CATEGORIA = cat.ID_CATEGORIA
      GROUP BY cat.NOMBRE_CAT
    )
    UNPIVOT (cantidad FOR dispositivo IN (celular, tablet, tv, computador))
    ORDER BY categoria, dispositivo
  `;
  try {
    const result = await dbConfig.execute(query, {});
    res.json(result.rows);
  } catch (err) {
    console.error('Error en unpivot-reproducciones:', err.message);
    res.status(500).json({ error: 'Error interno del servidor.' });
  }
});

// ----------------------------------------------------------
// ROLLUP Endpoints
// ----------------------------------------------------------

// Rollup: ingresos por ciudad y plan
router.get('/rollup-ingresos-ciudad-plan', modAuth, async (req, res) => {
  const query = `
    SELECT ciu, plan,
           SUM(ingreso) AS total_ingreso,
           GROUPING(ciu) AS g_ciudad,
           GROUPING(plan) AS g_plan
    FROM (
      SELECT u.CIUDAD_RESIDENCIA AS ciu, p.NOMBRE_PLAN AS plan,
             pa.MONTO - (pa.DESCUENTO_PCT * pa.MONTO / 100) AS ingreso
      FROM PAGOS pa
      JOIN USUARIOS u ON pa.ID_USUARIO = u.ID_USUARIO
      JOIN PLANES p ON pa.ID_PLAN = p.ID_PLAN
    )
    GROUP BY ROLLUP (ciu, plan)
    ORDER BY ciu, plan
  `;
  try {
    const result = await dbConfig.execute(query, {});
    res.json(result.rows);
  } catch (err) {
    console.error('Error en rollup-ingresos-ciudad-plan:', err.message);
    res.status(500).json({ error: 'Error interno del servidor.' });
  }
});

// Rollup: calificaciones por categoría y tipo de perfil
router.get('/rollup-calificaciones-categoria-perfil', modAuth, async (req, res) => {
  const query = `
    SELECT cat.NOMBRE_CAT AS categoria,
           per.TIPO_PERFIL AS tipo_perfil,
           COUNT(cal.ID_CALIFICACION) AS total_calificaciones,
           ROUND(AVG(cal.ESTRELLAS), 2) AS promedio_estrellas,
           GROUPING(cat.NOMBRE_CAT) AS g_categoria,
           GROUPING(per.TIPO_PERFIL) AS g_perfil
    FROM CALIFICACIONES cal
    JOIN CONTENIDO c ON cal.ID_CONTENIDO = c.ID_CONTENIDO
    JOIN CATEGORIAS cat ON c.ID_CATEGORIA = cat.ID_CATEGORIA
    JOIN PERFILES per ON cal.ID_PERFIL = per.ID_PERFIL
    GROUP BY ROLLUP (cat.NOMBRE_CAT, per.TIPO_PERFIL)
    ORDER BY categoria, tipo_perfil
  `;
  try {
    const result = await dbConfig.execute(query, {});
    res.json(result.rows);
  } catch (err) {
    console.error('Error en rollup-calificaciones-categoria-perfil:', err.message);
    res.status(500).json({ error: 'Error interno del servidor.' });
  }
});

// ----------------------------------------------------------
// CUBE Endpoints
// ----------------------------------------------------------

// Cube: reproducciones por categoría × dispositivo
router.get('/cube-reproducciones-categoria-dispositivo', modAuth, async (req, res) => {
  const query = `
    SELECT cat.NOMBRE_CAT AS categoria,
           r.DISPOSITIVO AS dispositivo,
           COUNT(*) AS total_reproducciones,
           GROUPING(cat.NOMBRE_CAT) AS g_categoria,
           GROUPING(r.DISPOSITIVO) AS g_dispositivo
    FROM REPRODUCCIONES r
    JOIN CONTENIDO c ON r.ID_CONTENIDO = c.ID_CONTENIDO
    JOIN CATEGORIAS cat ON c.ID_CATEGORIA = cat.ID_CATEGORIA
    GROUP BY CUBE (cat.NOMBRE_CAT, r.DISPOSITIVO)
    ORDER BY categoria, dispositivo
  `;
  try {
    const result = await dbConfig.execute(query, {});
    res.json(result.rows);
  } catch (err) {
    console.error('Error en cube-reproducciones-categoria-dispositivo:', err.message);
    res.status(500).json({ error: 'Error interno del servidor.' });
  }
});

// Cube: ingresos por ciudad × plan × método de pago
router.get('/cube-ingresos-ciudad-plan-metodo', modAuth, async (req, res) => {
  const query = `
    SELECT u.CIUDAD_RESIDENCIA AS ciudad,
           p.NOMBRE_PLAN AS plan,
           pa.METODO_PAGO AS metodo_pago,
           SUM(pa.MONTO - (pa.DESCUENTO_PCT * pa.MONTO / 100)) AS ingreso_neto,
           GROUPING(u.CIUDAD_RESIDENCIA) AS g_ciudad,
           GROUPING(p.NOMBRE_PLAN) AS g_plan,
           GROUPING(pa.METODO_PAGO) AS g_metodo
    FROM PAGOS pa
    JOIN USUARIOS u ON pa.ID_USUARIO = u.ID_USUARIO
    JOIN PLANES p ON pa.ID_PLAN = p.ID_PLAN
    GROUP BY CUBE (u.CIUDAD_RESIDENCIA, p.NOMBRE_PLAN, pa.METODO_PAGO)
    ORDER BY ciudad, plan, metodo_pago
  `;
  try {
    const result = await dbConfig.execute(query, {});
    res.json(result.rows);
  } catch (err) {
    console.error('Error en cube-ingresos-ciudad-plan-metodo:', err.message);
    res.status(500).json({ error: 'Error interno del servidor.' });
  }
});

// ----------------------------------------------------------
// GROUPING SETS Endpoints
// ----------------------------------------------------------

// Grouping Sets: reproducciones por categoría o por ciudad
router.get('/groupingsets-categoria-ciudad', modAuth, async (req, res) => {
  const query = `
    SELECT cat.NOMBRE_CAT AS categoria,
           u.CIUDAD_RESIDENCIA AS ciudad,
           COUNT(r.ID_REPRODUCCION) AS total_reproducciones,
           GROUPING_ID(cat.NOMBRE_CAT, u.CIUDAD_RESIDENCIA) AS gid
    FROM REPRODUCCIONES r
    JOIN CONTENIDO c ON r.ID_CONTENIDO = c.ID_CONTENIDO
    JOIN CATEGORIAS cat ON c.ID_CATEGORIA = cat.ID_CATEGORIA
    JOIN PERFILES pr ON r.ID_PERFIL = pr.ID_PERFIL
    JOIN USUARIOS u ON pr.ID_USUARIO = u.ID_USUARIO
    GROUP BY GROUPING SETS ((cat.NOMBRE_CAT), (u.CIUDAD_RESIDENCIA))
    ORDER BY categoria, ciudad
  `;
  try {
    const result = await dbConfig.execute(query, {});
    res.json(result.rows);
  } catch (err) {
    console.error('Error en groupingsets-categoria-ciudad:', err.message);
    res.status(500).json({ error: 'Error interno del servidor.' });
  }
});

// Grouping Sets: ingresos por plan o por mes
router.get('/groupingsets-plan-mes', modAuth, async (req, res) => {
  const query = `
    SELECT p.NOMBRE_PLAN AS plan,
           EXTRACT(MONTH FROM pa.FECHA_PAGO) AS mes,
           SUM(pa.MONTO) AS total_ingresos,
           GROUPING_ID(p.NOMBRE_PLAN, EXTRACT(MONTH FROM pa.FECHA_PAGO)) AS gid
    FROM PAGOS pa
    JOIN PLANES p ON pa.ID_PLAN = p.ID_PLAN
    GROUP BY GROUPING SETS ((p.NOMBRE_PLAN), (EXTRACT(MONTH FROM pa.FECHA_PAGO)))
    ORDER BY plan, mes
  `;
  try {
    const result = await dbConfig.execute(query, {});
    res.json(result.rows);
  } catch (err) {
    console.error('Error en groupingsets-plan-mes:', err.message);
    res.status(500).json({ error: 'Error interno del servidor.' });
  }
});

// ----------------------------------------------------------
// MV (Materialized View) Endpoints
// ----------------------------------------------------------

// Top 10 más reproducidos (desde MV)
router.get('/mv-top-reproducciones', modAuth, async (req, res) => {
  const query = `
    SELECT * FROM (
      SELECT ROWNUM AS rn, t.* FROM (
        SELECT titulo, categoria, clasificacion_edad, origen,
               total_reproducciones, total_perfiles, avg_avance,
               reproducciones_completas, dispositivos_tv, dispositivos_celular
        FROM MV_CONTENIDO_POPULAR
        ORDER BY total_reproducciones DESC
      ) t WHERE ROWNUM <= 10
    )
  `;
  try {
    const result = await dbConfig.execute(query, {});
    res.json(result.rows);
  } catch (err) {
    console.error('Error en mv-top-reproducciones:', err.message);
    res.status(500).json({ error: 'Error interno del servidor.' });
  }
});

// Top 10 mejor calificados (desde MV)
router.get('/mv-top-calificados', modAuth, async (req, res) => {
  const query = `
    SELECT * FROM (
      SELECT ROWNUM AS rn, t.* FROM (
        SELECT titulo, categoria, avg_estrellas, total_calificaciones,
               positivas, porcentaje_satisfaccion, total_reproducciones
        FROM MV_CONTENIDO_POPULAR
        WHERE total_calificaciones >= 2
        ORDER BY avg_estrellas DESC
      ) t WHERE ROWNUM <= 10
    )
  `;
  try {
    const result = await dbConfig.execute(query, {});
    res.json(result.rows);
  } catch (err) {
    console.error('Error en mv-top-calificados:', err.message);
    res.status(500).json({ error: 'Error interno del servidor.' });
  }
});

// Originales vs externos (desde MV)
router.get('/mv-originales-vs-externos', modAuth, async (req, res) => {
  const query = `
    SELECT origen,
           COUNT(*) AS total_titulos,
           SUM(total_reproducciones) AS reproducciones_totales,
           ROUND(AVG(avg_estrellas), 2) AS calificacion_promedio,
           SUM(reproducciones_completas) AS vistas_completas
    FROM MV_CONTENIDO_POPULAR
    GROUP BY origen
    ORDER BY origen
  `;
  try {
    const result = await dbConfig.execute(query, {});
    res.json(result.rows);
  } catch (err) {
    console.error('Error en mv-originales-vs-externos:', err.message);
    res.status(500).json({ error: 'Error interno del servidor.' });
  }
});

// Ingresos del mes más reciente (desde MV)
router.get('/mv-ingresos-reciente', modAuth, async (req, res) => {
  const query = `
    SELECT * FROM (
      SELECT * FROM MV_INGRESOS_MENSUALES
      ORDER BY periodo DESC
    ) WHERE ROWNUM = 1
  `;
  try {
    const result = await dbConfig.execute(query, {});
    res.json(result.rows[0] || {});
  } catch (err) {
    console.error('Error en mv-ingresos-reciente:', err.message);
    res.status(500).json({ error: 'Error interno del servidor.' });
  }
});

// Resumen anual de ingresos por ciudad (desde MV)
router.get('/mv-resumen-anual', modAuth, async (req, res) => {
  const query = `
    SELECT anio,
           ciudad,
           SUM(ingresos_anuales) AS ingresos_anuales,
           SUM(pagos_totales) AS pagos_totales,
           SUM(usuarios_mes_acumulado) AS usuarios_mes_acumulado,
           ROUND(AVG(ticket_anual_promedio), 2) AS ticket_anual_promedio
    FROM MV_INGRESOS_MENSUALES
    GROUP BY anio, ciudad
    ORDER BY anio, ciudad
  `;
  try {
    const result = await dbConfig.execute(query, {});
    res.json(result.rows);
  } catch (err) {
    console.error('Error en mv-resumen-anual:', err.message);
    res.status(500).json({ error: 'Error interno del servidor.' });
  }
});

// ----------------------------------------------------------
// MV Refresh Endpoints (admin)
// ----------------------------------------------------------

// Refrescar MV_CONTENIDO_POPULAR
router.post('/admin/refresh-mv/contenido-popular', modAuth, async (req, res) => {
  try {
    await dbConfig.execute(`BEGIN DBMS_MVIEW.REFRESH('MV_CONTENIDO_POPULAR', 'C'); END;`, {});
    res.json({ message: 'MV_CONTENIDO_POPULAR refrescada correctamente.' });
  } catch (err) {
    console.error('Error al refrescar MV_CONTENIDO_POPULAR:', err.message);
    res.status(500).json({ error: 'Error al refrescar vista materializada.' });
  }
});

// Refrescar MV_INGRESOS_MENSUALES
router.post('/admin/refresh-mv/ingresos-mensuales', modAuth, async (req, res) => {
  try {
    await dbConfig.execute(`BEGIN DBMS_MVIEW.REFRESH('MV_INGRESOS_MENSUALES', 'C'); END;`, {});
    res.json({ message: 'MV_INGRESOS_MENSUALES refrescada correctamente.' });
  } catch (err) {
    console.error('Error al refrescar MV_INGRESOS_MENSUALES:', err.message);
    res.status(500).json({ error: 'Error al refrescar vista materializada.' });
  }
});

module.exports = router;
