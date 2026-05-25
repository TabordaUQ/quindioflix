import React, { useState, useEffect } from 'react';
import { 
  AlertTriangle, 
  UserCheck, 
  CheckCircle, 
  XCircle,
  HelpCircle,
  FileText,
  Calendar,
  MessageSquare
} from 'lucide-react';
import api from '../services/api';

const Reportes = () => {
  const [reports, setReports] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [stateFilter, setStateFilter] = useState('');
  const [loading, setLoading] = useState(false);

  // Modales y control de formularios
  const [resolveModal, setResolveModal] = useState({ open: false, reportId: null, status: 'RESUELTO', notes: '' });

  useEffect(() => {
    fetchReports();
    fetchModerators();
  }, [stateFilter]);

  const fetchReports = async () => {
    setLoading(true);
    try {
      const res = await api.get('/reportes', { params: { estado: stateFilter } });
      setReports(res.data);
    } catch (err) {
      console.error('Error fetching reports:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchModerators = async () => {
    try {
      const res = await api.get('/empleados');
      // Filtrar empleados que son moderadores o del depto de soporte
      setEmployees(res.data.filter(e => 
        e.CARGO.toLowerCase().includes('moderador') || 
        e.CARGO.toLowerCase().includes('soporte') ||
        e.CARGO.toLowerCase().includes('jefe')
      ));
    } catch (err) {
      console.error('Error fetching employees:', err);
    }
  };

  // Asignar moderador
  const handleAssignModerator = async (reportId, empId) => {
    if (!empId) return;
    try {
      await api.put(`/reportes/${reportId}/assign`, { id_moderador: parseInt(empId) });
      alert('Moderador asignado correctamente.');
      fetchReports();
    } catch (err) {
      alert('Error al asignar moderador.');
    }
  };

  // Guardar resolución
  const handleResolveReport = async (e) => {
    e.preventDefault();
    try {
      await api.put(`/reportes/${resolveModal.reportId}/resolve`, {
        estado_reporte: resolveModal.status,
        observacion_mod: resolveModal.notes
      });
      setResolveModal({ open: false, reportId: null, status: 'RESUELTO', notes: '' });
      alert('Reporte resuelto correctamente.');
      fetchReports();
    } catch (err) {
      alert('Error al guardar resolución del reporte.');
    }
  };

  return (
    <div className="space-y-8">
      {/* Controles de filtro */}
      <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between border-b border-zinc-800 pb-4">
        <h3 className="text-zinc-400 font-semibold text-sm">Moderación y Control de Reclamos sobre Contenidos</h3>
        
        <select
          value={stateFilter}
          onChange={(e) => setStateFilter(e.target.value)}
          className="px-3 py-2 bg-zinc-900 border border-zinc-800 rounded-xl text-xs text-zinc-300 outline-none focus:border-netflix-red cursor-pointer"
        >
          <option value="">Todos los Estados</option>
          <option value="PENDIENTE">PENDIENTE</option>
          <option value="EN_REVISION">EN REVISIÓN</option>
          <option value="RESUELTO">RESUELTO</option>
          <option value="RECHAZADO">RECHAZADO</option>
        </select>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-netflix-red"></div>
        </div>
      ) : reports.length === 0 ? (
        <p className="text-center py-16 border border-dashed border-zinc-800 rounded-2xl text-zinc-500">
          No hay reportes de moderación registrados que coincidan con la búsqueda.
        </p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {reports.map(r => {
            const dateStr = new Date(r.FECHA_REPORTE).toLocaleString();
            return (
              <div 
                key={r.ID_REPORTE} 
                className={`glass-panel p-6 flex flex-col justify-between border ${
                  r.ESTADO_REPORTE === 'PENDIENTE' 
                    ? 'border-red-500/25' 
                    : r.ESTADO_REPORTE === 'EN_REVISION'
                      ? 'border-amber-500/25'
                      : 'border-zinc-800'
                }`}
              >
                <div className="space-y-4">
                  {/* Cabecera */}
                  <div className="flex justify-between items-start gap-2">
                    <div>
                      <span className="text-[10px] font-bold text-zinc-500 block">REPORTE #{r.ID_REPORTE}</span>
                      <h5 className="font-extrabold text-white text-sm mt-1">{r.CONTENIDO}</h5>
                    </div>
                    
                    <span className={`px-2 py-0.5 rounded text-[9px] font-extrabold uppercase ${
                      r.ESTADO_REPORTE === 'PENDIENTE' 
                        ? 'bg-red-500/10 text-red-400' 
                        : r.ESTADO_REPORTE === 'EN_REVISION'
                          ? 'bg-amber-500/10 text-amber-400'
                          : r.ESTADO_REPORTE === 'RESUELTO'
                            ? 'bg-emerald-500/10 text-emerald-400'
                            : 'bg-zinc-800 text-zinc-400'
                    }`}>
                      {r.ESTADO_REPORTE}
                    </span>
                  </div>

                  {/* Motivo */}
                  <div className="bg-zinc-900/60 border border-zinc-850 p-3 rounded-lg">
                    <span className="text-[10px] text-zinc-500 uppercase font-bold tracking-wider">Motivo de Denuncia</span>
                    <p className="text-xs text-zinc-300 mt-1 leading-relaxed italic">"{r.MOTIVO}"</p>
                  </div>

                  {/* Metadatos */}
                  <div className="grid grid-cols-2 gap-y-2 gap-x-4 text-[11px] text-zinc-400 pt-2 border-t border-zinc-900">
                    <span className="flex items-center gap-1.5"><Calendar size={12} /> Creado: {dateStr}</span>
                    <span className="flex items-center gap-1.5"><UserCheck size={12} /> Mod: <strong className="text-zinc-200 font-semibold">{r.MODERADOR}</strong></span>
                  </div>

                  {/* Observaciones del Moderador si está resuelto */}
                  {r.OBSERVACION_MOD && (
                    <div className="bg-zinc-900 border border-zinc-850 p-3 rounded-lg">
                      <span className="text-[10px] text-zinc-500 uppercase font-bold tracking-wider">Resolución</span>
                      <p className="text-xs text-zinc-300 mt-1">{r.OBSERVACION_MOD}</p>
                      {r.FECHA_RESOLUCION && (
                        <span className="text-[9px] text-zinc-500 mt-1 block">Resuelto el {new Date(r.FECHA_RESOLUCION).toLocaleDateString()}</span>
                      )}
                    </div>
                  )}
                </div>

                {/* Acciones de Moderación */}
                {['PENDIENTE', 'EN_REVISION'].includes(r.ESTADO_REPORTE) && (
                  <div className="bg-zinc-900/40 p-4 border border-zinc-900 rounded-xl mt-6 flex flex-col sm:flex-row gap-3 items-center justify-between text-xs">
                    {/* Selector de Asignación */}
                    <div className="w-full sm:w-auto flex items-center gap-2">
                      <span className="text-zinc-500 shrink-0">Asignar:</span>
                      <select
                        onChange={(e) => handleAssignModerator(r.ID_REPORTE, e.target.value)}
                        value={r.ID_MODERADOR || ''}
                        className="flex-1 sm:w-44 px-2 py-1 bg-zinc-950 border border-zinc-800 rounded text-zinc-300 outline-none cursor-pointer"
                      >
                        <option value="">-- Asignar Mod --</option>
                        {employees.map(emp => (
                          <option key={emp.ID_EMPLEADO} value={emp.ID_EMPLEADO}>{emp.NOMBRE} {emp.APELLIDO}</option>
                        ))}
                      </select>
                    </div>

                    {/* Botón Resolver */}
                    <button
                      onClick={() => setResolveModal({ open: true, reportId: r.ID_REPORTE, status: 'RESUELTO', notes: '' })}
                      className="w-full sm:w-auto bg-netflix-red hover:bg-netflix-red/90 text-white font-bold px-4 py-1.5 rounded-lg transition-colors shadow-sm"
                    >
                      Resolver Reporte
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* MODAL: Resolver Reporte */}
      {resolveModal.open && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-fade-in">
          <div className="bg-zinc-950 border border-zinc-800 rounded-2xl w-full max-w-sm overflow-hidden shadow-2xl">
            <div className="p-6 border-b border-zinc-800 flex justify-between items-center bg-zinc-900/40">
              <h4 className="font-bold text-lg text-white font-sans">Registrar Resolución</h4>
              <button 
                onClick={() => setResolveModal({ open: false, reportId: null, status: 'RESUELTO', notes: '' })}
                className="text-zinc-500 hover:text-white"
              >
                ✕
              </button>
            </div>
            
            <form onSubmit={handleResolveReport} className="p-6 space-y-4 text-sm">
              <div>
                <label className="block text-xs font-semibold text-zinc-400 mb-2 uppercase">Decisión de Moderación</label>
                <div className="flex gap-4">
                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="radio"
                      name="status"
                      value="RESUELTO"
                      checked={resolveModal.status === 'RESUELTO'}
                      onChange={() => setResolveModal({ ...resolveModal, status: 'RESUELTO' })}
                      className="text-netflix-red focus:ring-netflix-red"
                    />
                    <span className="flex items-center gap-1 text-emerald-400"><CheckCircle size={14} /> Aprobar / Resolver</span>
                  </label>
                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="radio"
                      name="status"
                      value="RECHAZADO"
                      checked={resolveModal.status === 'RECHAZADO'}
                      onChange={() => setResolveModal({ ...resolveModal, status: 'RECHAZADO' })}
                      className="text-netflix-red focus:ring-netflix-red"
                    />
                    <span className="flex items-center gap-1 text-red-400"><XCircle size={14} /> Rechazar reporte</span>
                  </label>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-400 mb-2 uppercase">Observaciones del Moderador</label>
                <textarea
                  rows="3"
                  required
                  value={resolveModal.notes}
                  onChange={(e) => setResolveModal({ ...resolveModal, notes: e.target.value })}
                  placeholder="Ej: Contenido corregido o reporte inválido porque..."
                  className="w-full px-4 py-2.5 bg-zinc-900 border border-zinc-800 rounded-xl text-xs outline-none focus:border-netflix-red text-white"
                ></textarea>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-zinc-800">
                <button
                  type="button"
                  onClick={() => setResolveModal({ open: false, reportId: null, status: 'RESUELTO', notes: '' })}
                  className="px-5 py-2 text-zinc-400 hover:text-white rounded-xl text-xs font-semibold transition-colors"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-netflix-red text-white font-bold rounded-xl text-xs glow-btn-red shadow-neon-red transition-all"
                >
                  Guardar Resolución
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};

export default Reportes;
