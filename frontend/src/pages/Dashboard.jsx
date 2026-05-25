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
    if (!monthsMap[item.mes]) {
      monthsMap[item.mes] = { name: item.mes };
    }
    monthsMap[item.mes][item.plan] = item.ingresos;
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
            <h3 className="text-lg font-bold text-white mt-2 truncate w-48 leading-snug">{stats.masPopular}</h3>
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
                <YAxis stroke="#a1a1aa" fontSize={12} tickFormatter={(tick) => `$${tick/1000}k`} />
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
    </div>
  );
};

export default Dashboard;
