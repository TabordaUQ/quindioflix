import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Users,
  DollarSign,
  Tv,
  Sparkles,
  AlertCircle,
  AlertOctagon,
  MessageSquare,
  ArrowUpRight
} from 'lucide-react';
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  BarChart,
  Bar
} from 'recharts';
import api from '../services/api';

const COLORS = ['#E50914', '#0071eb', '#F59E0B', '#10B981', '#8B5CF6'];

const Dashboard = () => {
  const navigate = useNavigate();
  const [stats, setStats] = useState({
    totalActivos: 0,
    totalIngresos: 0,
    totalReproduccionesHoy: 0,
    masPopular: 'Cargando...'
  });
  const [charts, setCharts] = useState({
    usuariosPorPlan: [],
    ingresosPorPlan: [],
    reproduccionesPorDispositivo: []
  });
  const [alerts, setAlerts] = useState({
    pagosProblemas: [],
    reportesPendientes: [],
    suscripcionesVencidas: []
  });
  const [loading, setLoading] = useState(true);
  const [selectedQuery, setSelectedQuery] = useState('P1');
  const [queryParams, setQueryParams] = useState({
    ciudad: 'Armenia',
    mes: '1',
    anio: '2024',
    genero: 'Drama',
    categoria: 'SERIE',
    id_usuario: '1',
    fecha_ini: '2024-01-01',
    fecha_fin: '2024-12-31'
  });
  const [queryResult, setQueryResult] = useState(null);
  const [queryLoading, setQueryLoading] = useState(false);

  const handleRunQuery = async (e) => {
    if (e) e.preventDefault();
    setQueryLoading(true);
    setQueryResult(null);
    try {
      let endpoint = '';
      let params = {};
      switch (selectedQuery) {
        case 'P1':
          endpoint = '/reportes/top-contenido-ciudad';
          params = { ciudad: queryParams.ciudad };
          break;
        case 'P1B':
          endpoint = '/reportes/top-series-ciudad';
          params = { ciudad: queryParams.ciudad };
          break;
        case 'P2':
          endpoint = '/reportes/ingresos-plan-mes';
          params = { mes: queryParams.mes, anio: queryParams.anio };
          break;
        case 'P2B':
          endpoint = '/reportes/evolucion-mensual';
          params = { anio: queryParams.anio };
          break;
        case 'P3':
          endpoint = '/reportes/calificacion-genero';
          params = { genero: queryParams.genero };
          break;
        case 'P3B':
          endpoint = '/reportes/ranking-generos-categoria';
          params = { categoria: queryParams.categoria };
          break;
        case 'P4':
          endpoint = '/reportes/perfil-consumo-usuario';
          params = { id_usuario: queryParams.id_usuario };
          break;
        case 'P5':
          endpoint = '/reportes/pagos-fallidos';
          params = { fecha_ini: queryParams.fecha_ini, fecha_fin: queryParams.fecha_fin };
          break;
        default:
          return;
      }
      const res = await api.get(endpoint, { params });
      setQueryResult(res.data);
    } catch (err) {
      console.error('Error running parameterized query:', err);
      alert(`Error al ejecutar consulta: ${err.response?.data?.error || err.message}`);
    } finally {
      setQueryLoading(false);
    }
  };

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        const [statsRes, chartsRes, alertsRes] = await Promise.all([
          api.get('/dashboard/stats'),
          api.get('/dashboard/charts'),
          api.get('/dashboard/alerts')
        ]);
        setStats(statsRes.data);
        setCharts(chartsRes.data);
        setAlerts(alertsRes.data);
      } catch (err) {
        console.error('Error fetching dashboard details:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchDashboardData();
  }, []);

  // Formatear moneda COP
  const formatCOP = (val) => {
    return new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 }).format(val);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-[70vh]">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-netflix-red"></div>
      </div>
    );
  }

  // Estructurar datos de ingresos por plan para Recharts de múltiples líneas
  // agrupando ingresos por mes
  const monthsMap = {};
  charts.ingresosPorPlan.forEach(item => {
    const mes = item.mes;
    let plan = item.plan || '';
    if (mes) {
      if (!monthsMap[mes]) {
        monthsMap[mes] = { name: mes };
      }
      // Normalizar nombre de plan a lo que espera Recharts
      if (plan.toUpperCase() === 'BASICO' || plan === 'Básico') plan = 'Básico';
      if (plan.toUpperCase() === 'ESTANDAR' || plan === 'Estándar') plan = 'Estándar';
      if (plan.toUpperCase() === 'PREMIUM' || plan === 'Premium') plan = 'Premium';
      if (plan.toUpperCase() === 'QUINDIOPLUS' || plan === 'QuindioPlus') plan = 'QuindioPlus';

      monthsMap[mes][plan] = item.ingresos;
    }
  });
  const transformedIngresos = Object.values(monthsMap);

  return (
    <div className="space-y-8">
      {/* 1. KPIs */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {/* KPI 1 */}
        <div className="glass-panel p-6 flex items-center justify-between hover:scale-[1.02] transition-transform duration-300">
          <div>
            <p className="text-sm text-zinc-400 font-semibold tracking-wide">Usuarios Activos</p>
            <h3 className="text-3xl font-extrabold text-white mt-1 tracking-tight">{stats.totalActivos}</h3>
          </div>
          <div className="p-4 bg-netflix-red/10 text-netflix-red rounded-2xl">
            <Users size={24} />
          </div>
        </div>

        {/* KPI 2 */}
        <div className="glass-panel p-6 flex items-center justify-between hover:scale-[1.02] transition-transform duration-300">
          <div>
            <p className="text-sm text-zinc-400 font-semibold tracking-wide">Ingresos del Mes</p>
            <h3 className="text-3xl font-extrabold text-white mt-1 tracking-tight">{formatCOP(stats.totalIngresos)}</h3>
          </div>
          <div className="p-4 bg-emerald-500/10 text-emerald-400 rounded-2xl">
            <DollarSign size={24} />
          </div>
        </div>

        {/* KPI 3 */}
        <div className="glass-panel p-6 flex items-center justify-between hover:scale-[1.02] transition-transform duration-300">
          <div>
            <p className="text-sm text-zinc-400 font-semibold tracking-wide">Reproducciones Hoy</p>
            <h3 className="text-3xl font-extrabold text-white mt-1 tracking-tight">{stats.totalReproduccionesHoy}</h3>
          </div>
          <div className="p-4 bg-blue-500/10 text-blue-400 rounded-2xl">
            <Tv size={24} />
          </div>
        </div>

        {/* KPI 4 */}
        <div className="glass-panel p-6 flex items-center justify-between hover:scale-[1.02] transition-transform duration-300">
          <div>
            <p className="text-sm text-zinc-400 font-semibold tracking-wide">Contenido Más Popular</p>
            <h3 className="text-lg font-bold text-white mt-2 leading-snug break-words max-w-[10rem]">{stats.masPopular}</h3>
          </div>
          <div className="p-4 bg-amber-500/10 text-amber-400 rounded-2xl pulse-glow">
            <Sparkles size={24} />
          </div>
        </div>
      </div>

      {/* 2. Gráficos */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Gráfico 1: Ingresos netos mensuales (LineChart) */}
        <div className="glass-panel p-6 lg:col-span-2">
          <h4 className="text-base font-bold text-white mb-6">Ingresos Mensuales por Plan</h4>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={transformedIngresos}>
                <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
                <XAxis dataKey="name" stroke="#a1a1aa" fontSize={12} />
                <YAxis stroke="#a1a1aa" fontSize={12} tickFormatter={(tick) => `$${tick / 1000}k`} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#18181b', border: '1px solid #3f3f46', borderRadius: '8px' }}
                  formatter={(value) => [formatCOP(value), 'Ingresos']}
                />
                <Legend />
                <Line type="monotone" dataKey="Básico" stroke="#808080" strokeWidth={2.5} activeDot={{ r: 6 }} />
                <Line type="monotone" dataKey="Estándar" stroke="#0071eb" strokeWidth={2.5} />
                <Line type="monotone" dataKey="Premium" stroke="#E50914" strokeWidth={2.5} />
                <Line type="monotone" dataKey="QuindioPlus" stroke="#F59E0B" strokeWidth={2.5} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Gráfico 2: Usuarios por Plan (PieChart) */}
        <div className="glass-panel p-6 flex flex-col justify-between">
          <h4 className="text-base font-bold text-white mb-6">Usuarios por Plan</h4>
          <div className="h-60 relative flex items-center justify-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={charts.usuariosPorPlan}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={90}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {charts.usuariosPorPlan.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ backgroundColor: '#18181b', border: '1px solid #3f3f46', borderRadius: '8px' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          {/* Leyendas del Pie Chart */}
          <div className="grid grid-cols-2 gap-2 mt-4 text-xs font-semibold text-zinc-400">
            {charts.usuariosPorPlan.map((entry, idx) => (
              <div key={entry.name} className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-full" style={{ backgroundColor: COLORS[idx % COLORS.length] }}></span>
                <span className="truncate">{entry.name}: {entry.value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 3. Gráfico de Dispositivos y Alertas */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Gráfico de Dispositivos (BarChart) */}
        <div className="glass-panel p-6">
          <h4 className="text-base font-bold text-white mb-6">Reproducciones por Dispositivo</h4>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts.reproduccionesPorDispositivo}>
                <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
                <XAxis dataKey="device" stroke="#a1a1aa" fontSize={12} />
                <YAxis stroke="#a1a1aa" fontSize={12} />
                <Tooltip contentStyle={{ backgroundColor: '#18181b', border: '1px solid #3f3f46', borderRadius: '8px' }} />
                <Bar dataKey="views" fill="#E50914" radius={[6, 6, 0, 0]}>
                  {charts.reproduccionesPorDispositivo.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Alertas del Sistema */}
        <div className="glass-panel p-6 lg:col-span-2 flex flex-col justify-between">
          <div>
            <h4 className="text-base font-bold text-white mb-4">Alertas de Operación Críticas</h4>
            <div className="space-y-4 max-h-[300px] overflow-y-auto pr-2">

              {/* Alerta de pagos problemáticos */}
              {alerts.pagosProblemas.length > 0 && (
                <div
                  onClick={() => navigate('/pagos')}
                  className="flex items-start gap-4 p-4 rounded-xl bg-red-500/10 border border-red-500/20 hover:bg-red-500/15 cursor-pointer transition-colors"
                >
                  <AlertCircle className="text-red-400 shrink-0 mt-0.5" size={20} />
                  <div className="flex-1 flex justify-between items-center">
                    <div>
                      <p className="text-sm font-bold text-white">Transacción Fallida o Pendiente Detectada</p>
                      <p className="text-xs text-red-300 mt-1">El usuario {alerts.pagosProblemas[0].usuario} tiene un pago {alerts.pagosProblemas[0].estado} de {formatCOP(alerts.pagosProblemas[0].monto)}</p>
                    </div>
                    <ArrowUpRight size={16} className="text-red-400" />
                  </div>
                </div>
              )}

              {/* Alerta de reportes de contenido pendientes */}
              {alerts.reportesPendientes.length > 0 && (
                <div
                  onClick={() => navigate('/reportes')}
                  className="flex items-start gap-4 p-4 rounded-xl bg-amber-500/10 border border-amber-500/20 hover:bg-amber-500/15 cursor-pointer transition-colors"
                >
                  <MessageSquare className="text-amber-400 shrink-0 mt-0.5" size={20} />
                  <div className="flex-1 flex justify-between items-center">
                    <div>
                      <p className="text-sm font-bold text-white">Reporte de Contenido Pendiente ({alerts.reportesPendientes.length})</p>
                      <p className="text-xs text-amber-300 mt-1">"{alerts.reportesPendientes[0].contenido}": {alerts.reportesPendientes[0].motivo}</p>
                    </div>
                    <ArrowUpRight size={16} className="text-amber-400" />
                  </div>
                </div>
              )}

              {/* Alerta de suscripciones vencidas */}
              {alerts.suscripcionesVencidas.length > 0 && (
                <div
                  onClick={() => navigate('/usuarios')}
                  className="flex items-start gap-4 p-4 rounded-xl bg-orange-500/10 border border-orange-500/20 hover:bg-orange-500/15 cursor-pointer transition-colors"
                >
                  <AlertOctagon className="text-orange-400 shrink-0 mt-0.5" size={20} />
                  <div className="flex-1 flex justify-between items-center">
                    <div>
                      <p className="text-sm font-bold text-white">Suscripciones Expiradas Vencidas &gt;30 días ({alerts.suscripcionesVencidas.length})</p>
                      <p className="text-xs text-orange-300 mt-1">El usuario {alerts.suscripcionesVencidas[0].nombre} lleva vencido {alerts.suscripcionesVencidas[0].dias} días.</p>
                    </div>
                    <ArrowUpRight size={16} className="text-orange-400" />
                  </div>
                </div>
              )}

              {/* Si no hay alertas */}
              {alerts.pagosProblemas.length === 0 && alerts.reportesPendientes.length === 0 && alerts.suscripcionesVencidas.length === 0 && (
                <div className="p-8 text-center text-zinc-500 border border-dashed border-zinc-800 rounded-xl">
                  No hay alertas pendientes en el sistema. Todo marcha excelente.
                </div>
              )}

            </div>
          </div>

          <div className="text-[11px] text-zinc-500 mt-4 border-t border-zinc-800 pt-4 flex justify-between items-center">
            <span>Última actualización: hace un momento</span>
            <span className="text-netflix-red font-semibold cursor-pointer hover:underline" onClick={() => window.location.reload()}>Refrescar datos</span>
          </div>
        </div>
      </div>

      {/* 4. Consultas Parametrizadas Especiales */}
      <div className="glass-panel p-6 border border-zinc-800">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center border-b border-zinc-800 pb-4 mb-6">
            <div>
              <h4 className="text-base font-bold text-white flex items-center gap-2">
                <Sparkles size={18} className="text-netflix-red" />
                Consultas Parametrizadas Especiales (Oracle PL/SQL)
              </h4>
              <p className="text-xs text-zinc-400 mt-1">
                Ejecute consultas relacionales con filtros interactivos directamente sobre el motor de base de datos.
              </p>
            </div>
          </div>

          <form onSubmit={handleRunQuery} className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end bg-zinc-900/40 p-4 rounded-xl border border-zinc-850">
            <div>
              <label className="block text-[10px] font-bold text-zinc-400 uppercase mb-1.5">Seleccionar Consulta</label>
              <select
                value={selectedQuery}
                onChange={(e) => {
                  setSelectedQuery(e.target.value);
                  setQueryResult(null);
                }}
                className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-lg text-xs text-zinc-300 outline-none focus:border-netflix-red cursor-pointer"
              >
                <option value="P1">P1: Top 10 Contenido más reproducido por Ciudad</option>
                <option value="P1B">P1B: Top 5 Series más vistas en una Ciudad</option>
                <option value="P2">P2: Ingresos por Plan en un Mes y Año</option>
                <option value="P2B">P2B: Evolución Mensual de Ingresos para un Año</option>
                <option value="P3">P3: Calificación promedio por Categoría para un Género</option>
                <option value="P3B">P3B: Ranking de Géneros por Calificación en una Categoría</option>
                <option value="P4">P4: Perfil de Consumo de un Usuario</option>
                <option value="P5">P5: Reporte de Pagos Fallidos en Rango de Fechas</option>
              </select>
            </div>

            {/* Inputs Condicionales */}
            {(selectedQuery === 'P1' || selectedQuery === 'P1B') && (
              <div>
                <label className="block text-[10px] font-bold text-zinc-400 uppercase mb-1.5">Ciudad</label>
                <select
                  value={queryParams.ciudad}
                  onChange={(e) => setQueryParams({ ...queryParams, ciudad: e.target.value })}
                  className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-lg text-xs text-zinc-300 outline-none focus:border-netflix-red cursor-pointer"
                >
                  <option value="Armenia">Armenia</option>
                  <option value="Pereira">Pereira</option>
                  <option value="Manizales">Manizales</option>
                </select>
              </div>
            )}

            {selectedQuery === 'P2' && (
              <div>
                <label className="block text-[10px] font-bold text-zinc-400 uppercase mb-1.5">Mes</label>
                <select
                  value={queryParams.mes}
                  onChange={(e) => setQueryParams({ ...queryParams, mes: e.target.value })}
                  className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-lg text-xs text-zinc-300 outline-none focus:border-netflix-red cursor-pointer"
                >
                  {[...Array(12)].map((_, i) => (
                    <option key={i + 1} value={i + 1}>{i + 1}</option>
                  ))}
                </select>
              </div>
            )}

            {(selectedQuery === 'P2' || selectedQuery === 'P2B') && (
              <div>
                <label className="block text-[10px] font-bold text-zinc-400 uppercase mb-1.5">Año</label>
                <select
                  value={queryParams.anio}
                  onChange={(e) => setQueryParams({ ...queryParams, anio: e.target.value })}
                  className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-lg text-xs text-zinc-300 outline-none focus:border-netflix-red cursor-pointer"
                >
                  <option value="2023">2023</option>
                  <option value="2024">2024</option>
                  <option value="2025">2025</option>
                </select>
              </div>
            )}

            {selectedQuery === 'P3' && (
              <div>
                <label className="block text-[10px] font-bold text-zinc-400 uppercase mb-1.5">Género</label>
                <select
                  value={queryParams.genero}
                  onChange={(e) => setQueryParams({ ...queryParams, genero: e.target.value })}
                  className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-lg text-xs text-zinc-300 outline-none focus:border-netflix-red cursor-pointer"
                >
                  <option value="Accion">Acción</option>
                  <option value="Drama">Drama</option>
                  <option value="Comedia">Comedia</option>
                  <option value="Suspenso">Suspenso</option>
                  <option value="Romance">Romance</option>
                  <option value="Terror">Terror</option>
                  <option value="Aventura">Aventura</option>
                  <option value="Fantasia">Fantasía</option>
                  <option value="Ciencia Ficcion">Ciencia Ficción</option>
                  <option value="Documental">Documental</option>
                </select>
              </div>
            )}

            {selectedQuery === 'P3B' && (
              <div>
                <label className="block text-[10px] font-bold text-zinc-400 uppercase mb-1.5">Categoría</label>
                <select
                  value={queryParams.categoria}
                  onChange={(e) => setQueryParams({ ...queryParams, categoria: e.target.value })}
                  className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-lg text-xs text-zinc-300 outline-none focus:border-netflix-red cursor-pointer"
                >
                  <option value="PELICULA">Pelicula</option>
                  <option value="SERIE">Serie</option>
                  <option value="DOCUMENTAL">Documental</option>
                  <option value="MUSICA">Música</option>
                  <option value="PODCAST">Podcast</option>
                </select>
              </div>
            )}

            {selectedQuery === 'P4' && (
              <div>
                <label className="block text-[10px] font-bold text-zinc-400 uppercase mb-1.5">ID de Usuario (1 al 30)</label>
                <input
                  type="number"
                  min="1"
                  max="30"
                  required
                  value={queryParams.id_usuario}
                  onChange={(e) => setQueryParams({ ...queryParams, id_usuario: e.target.value })}
                  className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-lg text-xs text-white outline-none focus:border-netflix-red"
                />
              </div>
            )}

            {selectedQuery === 'P5' && (
              <>
                <div>
                  <label className="block text-[10px] font-bold text-zinc-400 uppercase mb-1.5">Fecha Inicial</label>
                  <input
                    type="date"
                    required
                    value={queryParams.fecha_ini}
                    onChange={(e) => setQueryParams({ ...queryParams, fecha_ini: e.target.value })}
                    className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-lg text-xs text-zinc-300 outline-none focus:border-netflix-red cursor-pointer"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-zinc-400 uppercase mb-1.5">Fecha Final</label>
                  <input
                    type="date"
                    required
                    value={queryParams.fecha_fin}
                    onChange={(e) => setQueryParams({ ...queryParams, fecha_fin: e.target.value })}
                    className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-lg text-xs text-zinc-300 outline-none focus:border-netflix-red cursor-pointer"
                  />
                </div>
              </>
            )}

            <div className="md:col-span-1 md:col-start-4">
              <button
                type="submit"
                disabled={queryLoading}
                className="w-full bg-netflix-red hover:bg-netflix-red/90 text-white text-xs font-bold py-2.5 rounded-lg transition-all glow-btn-red shadow-neon-red"
              >
                {queryLoading ? 'Consultando...' : 'Ejecutar Consulta'}
              </button>
            </div>
          </form>

          {/* Visualizador de Resultados */}
          {queryLoading ? (
            <div className="flex items-center justify-center py-10 mt-6">
              <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-netflix-red"></div>
            </div>
          ) : queryResult ? (
            <div className="mt-6 animate-fade-in">
              <h5 className="text-xs font-bold text-zinc-400 uppercase tracking-widest mb-3">Resultados de la Base de Datos</h5>
              {(() => {
                const isArray = Array.isArray(queryResult);
                const data = isArray ? queryResult : [queryResult];
                if (data.length === 0 || !data[0] || Object.keys(data[0]).length === 0) {
                  return <p className="text-zinc-500 italic text-sm py-4">No se encontraron resultados para los parámetros ingresados.</p>;
                }
                const headers = Object.keys(data[0]);
                return (
                  <div className="overflow-x-auto border border-zinc-800 rounded-xl max-h-96 overflow-y-auto">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead>
                        <tr className="border-b border-zinc-800 bg-zinc-900/60 text-zinc-400 font-bold uppercase tracking-wider">
                          {headers.map(h => <th key={h} className="p-3 whitespace-nowrap">{h}</th>)}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-zinc-800/40 text-zinc-300">
                        {data.map((row, idx) => (
                          <tr key={idx} className="hover:bg-zinc-900/30 transition-colors">
                            {headers.map(h => {
                              const val = row[h];
                              const isCurrency = typeof val === 'number' && (h.toUpperCase().includes('MONTO') || h.toUpperCase().includes('INGRESOS') || h.toUpperCase().includes('NETO') || h.toUpperCase().includes('BRUTO') || h.toUpperCase().includes('COBRADO') || h.toUpperCase().includes('PRECIO'));
                              return (
                                <td key={h} className="p-3 font-semibold whitespace-nowrap">
                                  {isCurrency ? formatCOP(val) : String(val ?? '')}
                                </td>
                              );
                            })}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                );
              })()}
            </div>
          ) : (
            <div className="mt-6 text-center py-10 border border-dashed border-zinc-850 rounded-xl text-zinc-500 text-xs">
              Seleccione una consulta y configure sus parámetros arriba para visualizar los resultados.
            </div>
          )}
        </div>
    </div>
  );
};

export default Dashboard;
