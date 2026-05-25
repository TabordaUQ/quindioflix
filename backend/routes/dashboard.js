const express = require('express');
const router = express.Router();
const dbConfig = require('../config/oracle');
const auth = require('../middleware/auth');

// @route   GET api/dashboard/stats
// @desc    Obtener KPIs principales de negocio
// @access  Private
router.get('/stats', async (req, res) => {
  try {
    // 1. Usuarios activos
    const resActivos = await dbConfig.execute(
      `SELECT COUNT(*) AS CANTIDAD FROM V_USUARIOS_ACTIVOS`
    );
    const totalActivos = resActivos.rows[0]?.CANTIDAD || resActivos.rows[0]?.cantidad || 0;

    // 2. Ingresos exitosos del mes
    const resIngresos = await dbConfig.execute(
      `SELECT SUM(MONTO_COBRADO) AS TOTAL FROM V_INGRESOS_EXITOSOS WHERE FECHA_PAGO >= TRUNC(SYSDATE, 'MM')`
    );
    const totalIngresos = resIngresos.rows[0]?.TOTAL || resIngresos.rows[0]?.total || 0;

    // 3. Reproducciones hoy
    const resReproducciones = await dbConfig.execute(
      `SELECT COUNT(*) AS CANTIDAD FROM V_HISTORIAL_REPRODUCCIONES WHERE FECHA_HORA_INICIO >= TRUNC(SYSDATE)`
    );
    const totalReproduccionesHoy = resReproducciones.rows[0]?.CANTIDAD || resReproducciones.rows[0]?.cantidad || 0;

    // 4. Contenido más popular
    const resPopular = await dbConfig.execute(
      `SELECT TITULO FROM V_CONTENIDO_MAS_REPRODUCIDO WHERE ROWNUM = 1`
    );
    const masPopular = resPopular.rows[0]?.TITULO || resPopular.rows[0]?.titulo || 'N/A';

    res.json({
      totalActivos,
      totalIngresos,
      totalReproduccionesHoy,
      masPopular
    });
  } catch (err) {
    console.error('Error cargando KPIs de dashboard:', err.message);
    res.status(500).json({ error: 'Error del servidor al obtener estadísticas.' });
  }
});

// @route   GET api/dashboard/charts
// @desc    Obtener datos agregados para visualización en gráficos
// @access  Private
router.get('/charts', async (req, res) => {
  try {
    // 1. Usuarios por Plan (Pie Chart)
    const resPlanes = await dbConfig.execute(
      `SELECT NOMBRE_PLAN, COUNT(*) AS CANTIDAD 
       FROM V_USUARIOS_CON_PLAN 
       GROUP BY NOMBRE_PLAN`
    );

    // 2. Ingresos netos mensuales por Plan (Line Chart)
    const resIngresos = await dbConfig.execute(
      `SELECT NOMBRE_PLAN, ANIO_MES, TOTAL_PAGOS, INGRESOS_NETOS FROM V_INGRESOS_POR_PLAN`
    );

    // 3. Reproducciones por Dispositivo (Bar Chart)
    const resDispositivos = await dbConfig.execute(
      `SELECT DISPOSITIVO, TOTAL_REPRODUCCIONES, PROMEDIO_AVANCE FROM V_USO_POR_DISPOSITIVO`
    );

    res.json({
      usuariosPorPlan: resPlanes.rows.map(r => ({
        name: r.NOMBRE_PLAN || r.nombre_plan,
        value: r.CANTIDAD || r.cantidad
      })),
      ingresosPorPlan: resIngresos.rows.map(r => ({
        mes: r.ANIO_MES || r.anio_mes,
        plan: r.NOMBRE_PLAN || r.nombre_plan,
        ingresos: r.INGRESOS_NETOS || r.ingresos_netos
      })),
      reproduccionesPorDispositivo: resDispositivos.rows.map(r => ({
        device: r.DISPOSITIVO || r.dispositivo,
        views: r.TOTAL_REPRODUCCIONES || r.total_reproducciones,
        percentage: r.PROMEDIO_AVANCE || r.promedio_avance
      }))
    });
  } catch (err) {
    console.error('Error cargando gráficos de dashboard:', err.message);
    res.status(500).json({ error: 'Error al procesar datos para gráficos.' });
  }
});

// @route   GET api/dashboard/alerts
// @desc    Obtener alertas rápidas (suscripciones vencidas, pagos fallidos, reportes pendientes)
// @access  Private
router.get('/alerts', async (req, res) => {
  try {
    // 1. Pagos problemáticos (Pendiente o Fallido)
    const resPagos = await dbConfig.execute(
      `SELECT ID_USUARIO, NOMBRE_USUARIO, EMAIL, NOMBRE_PLAN, ID_PAGO, MONTO, METODO_PAGO, ESTADO_PAGO, FECHA_PAGO FROM V_PAGOS_PROBLEMATICOS`
    );

    // 2. Reportes de contenido pendientes o en revisión
    const resReportes = await dbConfig.execute(
      `SELECT ID_REPORTE, ID_CONTENIDO, MOTIVO, ESTADO_REPORTE FROM REPORTES_CONTENIDO WHERE ESTADO_REPORTE IN ('PENDIENTE', 'EN_REVISION')`
    );

    // 3. Suscripciones vencidas (>30 días)
    // Se ejecuta el procedimiento o consulta de reporte de suscripciones vencidas
    let vencidos = [];
    if (dbConfig.isMock()) {
      const mockDB = require('../models/mockData');
      vencidos = mockDB.executeSimulatedQuery('SELECT * FROM SP_REP_SUS_VENCIDAS').rows;
    } else {
      // En base de datos real se podría consultar una vista o una consulta directa equivalente
      const resVencidos = await dbConfig.execute(
        `SELECT ID_USUARIO, NOMBRE_COMPLETO, EMAIL 
         FROM V_USUARIOS_CON_PLAN 
         WHERE ESTADO_SUSCRIPCION = 'VENCIDO' 
           AND (SYSDATE - FECHA_VENCIMIENTO) > 30`
      );
      vencidos = resVencidos.rows;
    }

    res.json({
      pagosProblemas: resPagos.rows.map(r => ({
        id: r.ID_PAGO || r.id_pago,
        usuario: r.NOMBRE_USUARIO || r.nombre_usuario,
        monto: r.MONTO || r.monto,
        estado: r.ESTADO_PAGO || r.estado_pago
      })),
      reportesPendientes: resReportes.rows.map(r => ({
        id: r.ID_REPORTE || r.id_reporte,
        contenido: r.CONTENIDO || r.contenido,
        motivo: r.MOTIVO || r.motivo,
        estado: r.ESTADO_REPORTE || r.estado_reporte
      })),
      suscripcionesVencidas: vencidos.map(r => ({
        id: r.ID_USUARIO || r.id_usuario,
        nombre: r.NOMBRE_COMPLETO || r.nombre_completo,
        email: r.EMAIL || r.email,
        dias: r.DIAS_VENCIDO || r.dias_vencido || 35
      }))
    });
  } catch (err) {
    console.error('Error cargando alertas de dashboard:', err.message);
    res.status(500).json({ error: 'Error al recuperar alertas del sistema.' });
  }
});

module.exports = router;
