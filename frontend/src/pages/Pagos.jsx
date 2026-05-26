import React, { useState, useEffect } from 'react';
import {
  Download,
  RefreshCw,
  AlertTriangle,
  CheckCircle2,
  CreditCard,
  TrendingUp,
  DollarSign
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend
} from 'recharts';
import api from '../services/api';

const COLORS = ['#E50914', '#0071eb', '#F59E0B', '#10B981', '#8B5CF6'];

const Pagos = () => {
  const [paymentsHistory, setPaymentsHistory] = useState([]);
  const [incomeReport, setIncomeReport] = useState([]);
  const [troubledPayments, setTroubledPayments] = useState([]);

  const [loading, setLoading] = useState(false);
  const [batchLoading, setBatchLoading] = useState(false);
  const [statusFilter, setStatusFilter] = useState('');

  useEffect(() => {
    fetchFinancialData();
  }, [statusFilter]);

  const fetchFinancialData = async () => {
    setLoading(true);
    try {
      const [historyRes, reportRes, problemsRes] = await Promise.all([
        api.get('/pagos/history', { params: { estado: statusFilter } }),
        api.get('/pagos/ingresos-plan'),
        api.get('/pagos/problemas')
      ]);
      setPaymentsHistory(historyRes.data);
      setIncomeReport(reportRes.data);
      setTroubledPayments(problemsRes.data);
    } catch (err) {
      console.error('Error fetching financial data:', err);
    } finally {
      setLoading(false);
    }
  };

  // Ejecutar sp_procesar_pagos_lote_tx
  const handleProcessBatch = async () => {
    setBatchLoading(true);
    try {
      const res = await api.post('/pagos/process-batch');
      alert(`${res.data.message} Pagos aprobados y procesados: ${res.data.procesados}`);
      fetchFinancialData();
    } catch (err) {
      alert(`Error al procesar lote: ${err.response?.data?.error || err.message}`);
    } finally {
      setBatchLoading(false);
    }
  };

  // Exportar a CSV mediante descarga directa del API
  const handleExportCSV = () => {
    // Al abrir el link del backend que retorna el content-type csv, se descargará en automático
    const token = localStorage.getItem('qf_token');
    window.open(`/api/pagos/export?Authorization=Bearer ${token}`, '_blank');
  };

  const formatCOP = (val) => {
    return new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 }).format(val);
  };

  // Estructurar ingresos por plan para Recharts
  const monthsMap = {};
  incomeReport.forEach(item => {
    const mes = item.ANIO_MES || item.anio_mes || item.MES || item.mes;
    let plan = item.NOMBRE_PLAN || item.nombre_plan || item.PLAN || item.plan || '';
    const ingresos = item.INGRESOS_NETOS !== undefined ? item.INGRESOS_NETOS : (item.ingresos_netos !== undefined ? item.ingresos_netos : 0);

    if (mes) {
      if (!monthsMap[mes]) {
        monthsMap[mes] = { name: mes };
      }
      // Normalizar nombre de plan a lo que espera Recharts
      if (plan.toUpperCase() === 'BASICO' || plan === 'Básico') plan = 'Básico';
      if (plan.toUpperCase() === 'ESTANDAR' || plan === 'Estándar') plan = 'Estándar';
      if (plan.toUpperCase() === 'PREMIUM' || plan === 'Premium') plan = 'Premium';
      if (plan.toUpperCase() === 'QUINDIOPLUS' || plan === 'QuindioPlus') plan = 'QuindioPlus';

      monthsMap[mes][plan] = ingresos;
    }
  });
  const chartData = Object.values(monthsMap);

  // Calcular KPIs rápidos
  const totalNeto = paymentsHistory
    .filter(p => p.ESTADO_PAGO === 'EXITOSO')
    .reduce((sum, p) => sum + (p.MONTO_FINAL || p.monto_final), 0);

  return (
    <div className="space-y-8">
      {/* KPIs rápidos financieros */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="glass-panel p-6 flex items-center justify-between">
          <div>
            <p className="text-sm text-zinc-400 font-semibold tracking-wide">Recaudado Neto Histórico</p>
            <h3 className="text-3xl font-extrabold text-white mt-1">{formatCOP(totalNeto)}</h3>
          </div>
          <div className="p-4 bg-emerald-500/10 text-emerald-400 rounded-2xl">
            <DollarSign size={24} />
          </div>
        </div>

        <div className="glass-panel p-6 flex items-center justify-between">
          <div>
            <p className="text-sm text-zinc-400 font-semibold tracking-wide">Pagos Problemáticos Activos</p>
            <h3 className="text-3xl font-extrabold text-white mt-1">{troubledPayments.length}</h3>
          </div>
          <div className="p-4 bg-amber-500/10 text-amber-400 rounded-2xl">
            <AlertTriangle size={24} />
          </div>
        </div>

        <div className="glass-panel p-6 flex items-center justify-between">
          <div>
            <p className="text-sm text-zinc-400 font-semibold tracking-wide">Transacciones Registradas</p>
            <h3 className="text-3xl font-extrabold text-white mt-1">{paymentsHistory.length}</h3>
          </div>
          <div className="p-4 bg-netflix-red/10 text-netflix-red rounded-2xl">
            <CreditCard size={24} />
          </div>
        </div>
      </div>

      {/* Controles de Lote e Inversión */}
      <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
        <h4 className="font-bold text-lg text-white">Transacciones y Reportes de Ingresos</h4>

        <div className="flex flex-wrap gap-3">
          <button
            onClick={handleProcessBatch}
            disabled={batchLoading}
            className="flex items-center gap-2 bg-emerald-500 hover:bg-emerald-600 px-5 py-2.5 rounded-xl font-bold text-sm text-white transition-all shadow-md disabled:opacity-40"
          >
            <RefreshCw size={16} className={batchLoading ? 'animate-spin' : ''} />
            <span>{batchLoading ? 'Procesando...' : 'Procesar Lote Pendientes (SP)'}</span>
          </button>

          <button
            onClick={handleExportCSV}
            className="flex items-center gap-2 bg-zinc-900 border border-zinc-800 hover:bg-zinc-800 px-5 py-2.5 rounded-xl font-semibold text-sm text-white transition-all"
          >
            <Download size={16} />
            <span>Exportar CSV</span>
          </button>
        </div>
      </div>

      {/* Gráfico y Tabla de Problemas */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Gráfico de Ingresos netos */}
        <div className="glass-panel p-6 lg:col-span-2">
          <h5 className="font-bold text-white mb-6 flex items-center gap-2">
            <TrendingUp size={16} className="text-netflix-red" />
            Ingresos Agregados Mensuales por Plan
          </h5>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
                <XAxis dataKey="name" stroke="#a1a1aa" fontSize={12} />
                <YAxis stroke="#a1a1aa" fontSize={12} tickFormatter={(tick) => `$${tick / 1000}k`} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#18181b', border: '1px solid #3f3f46', borderRadius: '8px' }}
                  formatter={(value) => [formatCOP(value), 'Neto']}
                />
                <Legend />
                <Bar dataKey="Básico" fill="#808080" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Estándar" fill="#0071eb" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Premium" fill="#E50914" radius={[4, 4, 0, 0]} />
                <Bar dataKey="QuindioPlus" fill="#F59E0B" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Tabla de Pagos problemáticos */}
        <div className="glass-panel p-6 flex flex-col justify-between">
          <div>
            <h5 className="font-bold text-white mb-4 flex items-center gap-2">
              <AlertTriangle size={16} className="text-amber-400" />
              Pagos Problemáticos (V_PAGOS_PROBLEMATICOS)
            </h5>
            <div className="space-y-3 max-h-72 overflow-y-auto pr-2">
              {troubledPayments.length === 0 ? (
                <div className="text-center py-16 text-zinc-500 text-xs italic">
                  No hay pagos pendientes ni fallidos.
                </div>
              ) : (
                troubledPayments.map(p => (
                  <div key={p.ID_PAGO} className="p-3 bg-zinc-900 border border-zinc-850 rounded-lg flex items-center justify-between text-xs">
                    <div>
                      <span className="font-bold text-white block">{p.USUARIO}</span>
                      <span className="text-[10px] text-zinc-400 block mt-0.5">{p.NOMBRE_PLAN} • {p.METODO_PAGO}</span>
                    </div>
                    <div className="text-right shrink-0">
                      <span className="font-bold text-white block">{formatCOP(p.MONTO)}</span>
                      <span className={`inline-block px-1.5 py-0.5 rounded text-[9px] font-extrabold uppercase mt-1 ${p.ESTADO_PAGO === 'PENDIENTE'
                          ? 'bg-amber-500/10 text-amber-400'
                          : 'bg-red-500/10 text-red-400'
                        }`}>
                        {p.ESTADO_PAGO}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
          <div className="text-[10px] text-zinc-500 mt-4 border-t border-zinc-800/60 pt-3">
            Usa el botón superior para simular la aprobación bancaria en lote.
          </div>
        </div>
      </div>

      {/* Historial de Pagos completo */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h5 className="font-bold text-white flex items-center gap-2">
            <CheckCircle2 size={16} className="text-emerald-400" />
            Historial de Transacciones Completo
          </h5>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-1.5 bg-zinc-900 border border-zinc-800 rounded-lg text-xs text-zinc-300 outline-none focus:border-netflix-red cursor-pointer"
          >
            <option value="">Todos los Estados</option>
            <option value="EXITOSO">EXITOSO</option>
            <option value="PENDIENTE">PENDIENTE</option>
            <option value="FALLIDO">FALLIDO</option>
          </select>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-netflix-red"></div>
          </div>
        ) : paymentsHistory.length === 0 ? (
          <p className="text-center py-10 border border-dashed border-zinc-800 rounded-xl text-zinc-500 text-sm">No se encontraron registros de pagos.</p>
        ) : (
          <div className="glass-panel overflow-hidden border border-zinc-800 text-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-zinc-800 bg-zinc-900/40 text-zinc-400 font-semibold">
                    <th className="p-4">ID Transacción</th>
                    <th className="p-4">Usuario</th>
                    <th className="p-4">Plan / Cobro</th>
                    <th className="p-4">Descuento</th>
                    <th className="p-4">Neto Cobrado</th>
                    <th className="p-4">Método Pago</th>
                    <th className="p-4">Estado Pago</th>
                    <th className="p-4">Fecha Pago</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800/50">
                  {paymentsHistory.map(p => (
                    <tr key={p.ID_PAGO} className="hover:bg-zinc-900/30 transition-colors">
                      <td className="p-4 font-bold text-zinc-400">#TRX-{p.ID_PAGO}</td>
                      <td className="p-4 font-semibold text-white">{p.USUARIO}</td>
                      <td className="p-4 text-zinc-300">
                        {p.NOMBRE_PLAN}
                        <span className="text-[10px] text-zinc-500 block">Base: {formatCOP(p.MONTO_ORIGINAL)}</span>
                      </td>
                      <td className="p-4 text-zinc-400">{p.DESCUENTO_PCT}%</td>
                      <td className="p-4 font-extrabold text-emerald-400">{formatCOP(p.MONTO_FINAL)}</td>
                      <td className="p-4 text-zinc-400">{p.METODO_PAGO}</td>
                      <td className="p-4">
                        <span className={`inline-block px-2 py-0.5 rounded text-[10px] font-extrabold uppercase ${p.ESTADO_PAGO === 'EXITOSO'
                            ? 'bg-emerald-500/10 text-emerald-400'
                            : p.ESTADO_PAGO === 'PENDIENTE'
                              ? 'bg-amber-500/10 text-amber-400'
                              : 'bg-red-500/10 text-red-400'
                          }`}>
                          {p.ESTADO_PAGO}
                        </span>
                      </td>
                      <td className="p-4 text-zinc-400">{new Date(p.FECHA_PAGO).toLocaleDateString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Pagos;
