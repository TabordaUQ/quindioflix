import React, { useState, useEffect } from 'react';
import { 
  ShieldAlert, 
  Settings, 
  HelpCircle, 
  Edit3, 
  ShieldCheck,
  CheckCircle,
  Video,
  Monitor
} from 'lucide-react';
import api from '../services/api';

const Configuracion = () => {
  const [plans, setPlans] = useState([]);
  const [qualities, setQualities] = useState([]);
  const [privileges, setPrivileges] = useState([]);
  const [activeSubTab, setActiveSubTab] = useState('seguridad'); // 'seguridad', 'planes'
  const [loading, setLoading] = useState(false);

  // Modales
  const [editPlanModal, setEditPlanModal] = useState({ open: false, plan: null });
  const [planForm, setPlanForm] = useState({ nombre_plan: '', precio_mensual: 0, calidad_video: 'SD' });

  useEffect(() => {
    fetchConfigData();
  }, []);

  const fetchConfigData = async () => {
    setLoading(true);
    try {
      const [plansRes, privsRes] = await Promise.all([
        api.get('/empleados/config/planes'),
        api.get('/empleados/config/privileges')
      ]);
      setPlans(plansRes.data);
      setPrivileges(privsRes.data);

      // Carga de calidades
      const qualRes = await api.get('/contenido/categorias'); // Carga temporal o mock directo
      // Para niveles de calidad, los definiremos localmente o mock ya que NIVELES_CALIDAD es estático
      setQualities([
        { CALIDAD_VIDEO: 'SD', MAX_PANTALLAS: 1, MAX_PERFILES: 1, DESCRIPCION: 'Definición Estándar (480p)' },
        { CALIDAD_VIDEO: 'HD', MAX_PANTALLAS: 2, MAX_PERFILES: 2, DESCRIPCION: 'Alta Definición (720p)' },
        { CALIDAD_VIDEO: 'FHD', MAX_PANTALLAS: 4, MAX_PERFILES: 4, DESCRIPCION: 'Full HD (1080p)' },
        { CALIDAD_VIDEO: 'UHD', MAX_PANTALLAS: 4, MAX_PERFILES: 5, DESCRIPCION: 'Ultra HD (4K + HDR)' }
      ]);
    } catch (err) {
      console.error('Error fetching config data:', err);
    } finally {
      setLoading(false);
    }
  };

  // Abrir editor de plan
  const handleOpenEditPlan = (plan) => {
    setPlanForm({
      nombre_plan: plan.NOMBRE_PLAN,
      precio_mensual: plan.PRECIO_MENSUAL,
      calidad_video: plan.CALIDAD_VIDEO
    });
    setEditPlanModal({ open: true, plan });
  };

  const handleSavePlan = async (e) => {
    e.preventDefault();
    try {
      await api.put(`/empleados/config/planes/${editPlanModal.plan.ID_PLAN}`, planForm);
      setEditPlanModal({ open: false, plan: null });
      fetchConfigData();
      alert('Plan de suscripción modificado correctamente.');
    } catch (err) {
      alert('Error al actualizar el plan.');
    }
  };

  const formatCOP = (val) => {
    return new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 }).format(val);
  };

  return (
    <div className="space-y-8">
      {/* Botones de subpestañas */}
      <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between border-b border-zinc-800 pb-4">
        <div className="flex gap-4 text-sm font-semibold">
          <button
            onClick={() => setActiveSubTab('seguridad')}
            className={`pb-2 border-b-2 transition-colors ${
              activeSubTab === 'seguridad' ? 'border-netflix-red text-white' : 'border-transparent text-zinc-400 hover:text-white'
            }`}
          >
            Seguridad y Auditoría de Roles (DB)
          </button>
          <button
            onClick={() => setActiveSubTab('planes')}
            className={`pb-2 border-b-2 transition-colors ${
              activeSubTab === 'planes' ? 'border-netflix-red text-white' : 'border-transparent text-zinc-400 hover:text-white'
            }`}
          >
            Configuración de Planes y Calidad
          </button>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-netflix-red"></div>
        </div>
      ) : activeSubTab === 'seguridad' ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
          
          {/* Explorador de privilegios USER_TAB_PRIVS */}
          <div className="lg:col-span-2 space-y-4">
            <h4 className="font-bold text-lg text-white flex items-center gap-2">
              <ShieldAlert size={18} className="text-netflix-red" />
              Explorador de Privilegios Oracle (USER_TAB_PRIVS)
            </h4>
            
            <div className="glass-panel overflow-hidden border border-zinc-800 text-sm">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-zinc-800 bg-zinc-900/40 text-zinc-400 font-semibold">
                      <th className="p-4">Tabla / Vista</th>
                      <th className="p-4">Privilegio Otorgado</th>
                      <th className="p-4">Rol Beneficiario (Grantee)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-800/50 text-xs">
                    {privileges.map((p, idx) => (
                      <tr key={idx} className="hover:bg-zinc-900/30 transition-colors">
                        <td className="p-4 font-bold text-white uppercase tracking-wider">{p.TABLE_NAME || p.table_name}</td>
                        <td className="p-4">
                          <span className={`inline-block px-2.5 py-0.5 rounded text-[10px] font-extrabold uppercase ${
                            p.PRIVILEGE === 'SELECT' || p.privilege === 'SELECT'
                              ? 'bg-emerald-500/10 text-emerald-400'
                              : 'bg-blue-500/10 text-blue-400'
                          }`}>
                            {p.PRIVILEGE || p.privilege}
                          </span>
                        </td>
                        <td className="p-4 text-zinc-400 font-medium">{p.GRANTEE || p.grantee}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Glosario de Seguridad de Roles */}
          <div className="glass-panel p-6 space-y-6">
            <div>
              <h5 className="font-bold text-white flex items-center gap-2">
                <ShieldCheck size={16} className="text-netflix-red" />
                Matriz de Control de Roles (RBAC)
              </h5>
              <p className="text-xs text-zinc-400 mt-1">Definición de roles a nivel de base de datos Oracle SQL</p>
            </div>
            
            <div className="space-y-4 text-xs">
              <div className="p-3 bg-zinc-900 border border-zinc-850 rounded-lg space-y-1">
                <span className="font-bold text-white block">ROL_QF_ADMIN</span>
                <span className="text-[10px] text-zinc-500 leading-normal block">CRUD absoluto en catálogo, usuarios, planes, nómina, SPs y auditoría completa.</span>
              </div>

              <div className="p-3 bg-zinc-900 border border-zinc-850 rounded-lg space-y-1">
                <span className="font-bold text-white block">ROL_QF_FINANZAS</span>
                <span className="text-[10px] text-zinc-500 leading-normal block">Acceso de lectura a planes y usuarios. Gestión de transacciones de pagos.</span>
              </div>

              <div className="p-3 bg-zinc-900 border border-zinc-850 rounded-lg space-y-1">
                <span className="font-bold text-white block">ROL_QF_CONTENIDO</span>
                <span className="text-[10px] text-zinc-500 leading-normal block">CRUD completo del catálogo, asignación de géneros, relaciones, y sp_act_pop.</span>
              </div>

              <div className="p-3 bg-zinc-900 border border-zinc-850 rounded-lg space-y-1">
                <span className="font-bold text-white block">ROL_QF_SOPORTE</span>
                <span className="text-[10px] text-zinc-500 leading-normal block">Lectura de historial de consumo. Modificación de estado de cuenta. Moderación de denuncias.</span>
              </div>
            </div>
          </div>

        </div>
      ) : (
        // CONFIGURACIÓN DE PLANES Y CALIDAD
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Planes CRUD */}
          <div className="lg:col-span-2 space-y-4">
            <h4 className="font-bold text-lg text-white flex items-center gap-2">
              <Settings size={18} className="text-netflix-red" />
              Suscripciones y Planes (V_PLANES_COMPLETO)
            </h4>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {plans.map(p => (
                <div key={p.ID_PLAN} className="glass-panel p-6 border border-zinc-800 flex flex-col justify-between hover:border-zinc-700/80 transition-colors">
                  <div>
                    <div className="flex justify-between items-start">
                      <span className="font-extrabold text-white text-base leading-tight">{p.NOMBRE_PLAN}</span>
                      <span className="bg-zinc-800 border border-zinc-750 text-zinc-300 text-[10px] px-2.5 py-0.5 rounded-full font-bold uppercase">
                        {p.CALIDAD_VIDEO}
                      </span>
                    </div>
                    <span className="text-2xl font-black text-netflix-red mt-3 block">{formatCOP(p.PRECIO_MENSUAL)}<span className="text-xs text-zinc-500 font-normal">/mes</span></span>
                    
                    <div className="grid grid-cols-2 gap-2 text-xs text-zinc-400 mt-4 border-t border-zinc-850 pt-3">
                      <span className="flex items-center gap-1.5"><Monitor size={12} /> Pantallas: <strong className="text-zinc-200">{p.MAX_PANTALLAS}</strong></span>
                      <span className="flex items-center gap-1.5"><Video size={12} /> Perfiles: <strong className="text-zinc-200">{p.MAX_PERFILES}</strong></span>
                    </div>
                  </div>

                  <button
                    onClick={() => handleOpenEditPlan(p)}
                    className="w-full flex items-center justify-center gap-1.5 mt-5 bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-xs font-semibold py-2 rounded-lg text-zinc-300 hover:text-white transition-colors"
                  >
                    <Edit3 size={12} />
                    <span>Modificar Precio</span>
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Niveles de Calidad */}
          <div className="glass-panel p-6 space-y-4">
            <h5 className="font-bold text-white text-sm">Niveles de Calidad de Video</h5>
            <div className="space-y-3">
              {qualities.map(q => (
                <div key={q.CALIDAD_VIDEO} className="p-3 bg-zinc-900 border border-zinc-850 rounded-xl flex items-center justify-between text-xs">
                  <div>
                    <span className="font-bold text-white block">{q.CALIDAD_VIDEO}</span>
                    <span className="text-[10px] text-zinc-500 block mt-0.5">{q.DESCRIPCION}</span>
                  </div>
                  <div className="text-right text-[10px] text-zinc-400">
                    <span>{q.MAX_PANTALLAS} Pantallas</span>
                    <span className="block text-[9px] text-zinc-500 mt-0.5">Máx {q.MAX_PERFILES} Perfiles</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

        </div>
      )}

      {/* MODAL: Modificar Plan */}
      {editPlanModal.open && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-fade-in">
          <div className="bg-zinc-950 border border-zinc-800 rounded-2xl w-full max-w-sm overflow-hidden shadow-2xl">
            <div className="p-6 border-b border-zinc-800 flex justify-between items-center bg-zinc-900/40">
              <h4 className="font-bold text-lg text-white">Modificar Tarifa</h4>
              <button 
                onClick={() => setEditPlanModal({ open: false, plan: null })}
                className="text-zinc-500 hover:text-white"
              >
                ✕
              </button>
            </div>
            
            <form onSubmit={handleSavePlan} className="p-6 space-y-4 text-sm">
              <div>
                <label className="block text-xs font-semibold text-zinc-400 mb-2 uppercase">Nombre del Plan</label>
                <input
                  type="text"
                  required
                  value={planForm.nombre_plan}
                  onChange={(e) => setPlanForm({ ...planForm, nombre_plan: e.target.value })}
                  className="w-full px-4 py-2 bg-zinc-900 border border-zinc-800 rounded-xl text-xs outline-none focus:border-netflix-red text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-400 mb-2 uppercase">Precio Mensual (COP)</label>
                <input
                  type="number"
                  required
                  value={planForm.precio_mensual}
                  onChange={(e) => setPlanForm({ ...planForm, precio_mensual: e.target.value })}
                  className="w-full px-4 py-2 bg-zinc-900 border border-zinc-800 rounded-xl text-xs outline-none focus:border-netflix-red text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-400 mb-2 uppercase">Calidad de Video</label>
                <select
                  value={planForm.calidad_video}
                  onChange={(e) => setPlanForm({ ...planForm, calidad_video: e.target.value })}
                  className="w-full px-3 py-2 bg-zinc-900 border border-zinc-800 rounded-xl text-xs text-zinc-300 outline-none focus:border-netflix-red cursor-pointer"
                >
                  <option value="SD">SD</option>
                  <option value="HD">HD</option>
                  <option value="FHD">FHD</option>
                  <option value="UHD">UHD</option>
                </select>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-zinc-800">
                <button
                  type="button"
                  onClick={() => setEditPlanModal({ open: false, plan: null })}
                  className="px-5 py-2 text-zinc-400 hover:text-white rounded-xl text-xs font-semibold transition-colors"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-netflix-red text-white font-bold rounded-xl text-xs glow-btn-red shadow-neon-red transition-all"
                >
                  Guardar Tarifa
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};

export default Configuracion;
