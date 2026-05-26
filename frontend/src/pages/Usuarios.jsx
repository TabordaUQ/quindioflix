import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { 
  Plus, 
  Search, 
  Eye, 
  UserX, 
  UserCheck, 
  Settings, 
  History, 
  CreditCard, 
  Tv, 
  MapPin, 
  Phone, 
  Calendar,
  Layers
} from 'lucide-react';
import api from '../services/api';

const Usuarios = () => {
  const { user: currentUser, hasRole } = useAuth();
  const canRegister = hasRole(['ROL_QF_SOPORTE', 'ROL_QF_ADMIN']);
  const canToggleStatus = hasRole(['ROL_QF_SOPORTE', 'ROL_QF_ADMIN']);
  const canChangePlan = hasRole(['ROL_QF_ADMIN']); // Solo admin cambia de plan

  const [usersList, setUsersList] = useState([]);
  const [plans, setPlans] = useState([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [planFilter, setPlanFilter] = useState('');
  const [loading, setLoading] = useState(false);

  // Modales
  const [detailModal, setDetailModal] = useState({ open: false, userId: null, data: null });
  const [registerModal, setRegisterModal] = useState(false);
  const [changePlanModal, setChangePlanModal] = useState({ open: false, userId: null, currentPlanId: null });

  // Formularios
  const [registerForm, setRegisterForm] = useState({
    nombre: '',
    apellido: '',
    email: '',
    telefono: '',
    fecha_nacimiento: '',
    ciudad: 'Armenia',
    nombre_plan: 'Estándar',
    metodo_pago: 'Tarjeta de Crédito'
  });

  const [newPlanId, setNewPlanId] = useState('');

  useEffect(() => {
    fetchUsers();
    fetchPlans();
  }, [search, statusFilter, planFilter]);

  const fetchPlans = async () => {
    try {
      const res = await api.get('/empleados/config/planes');
      setPlans(res.data);
    } catch (err) {
      console.error('Error fetching plans:', err);
    }
  };

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const res = await api.get('/usuarios', {
        params: {
          search,
          estado_cuenta: statusFilter,
          plan: planFilter
        }
      });
      setUsersList(res.data);
    } catch (err) {
      console.error('Error loading users:', err);
    } finally {
      setLoading(false);
    }
  };

  // Cargar detalles de un usuario
  const handleOpenDetail = async (userId) => {
    try {
      const res = await api.get(`/usuarios/${userId}`);
      setDetailModal({ open: true, userId, data: res.data });
    } catch (err) {
      alert('Error al cargar detalles de usuario.');
    }
  };

  // Toggle estado (Activo/Suspendido)
  const handleToggleStatus = async (userId, currentStatus) => {
    const nextStatus = currentStatus === 'ACTIVO' ? 'SUSPENDIDO' : 'ACTIVO';
    if (window.confirm(`¿Está seguro de cambiar el estado de la cuenta a ${nextStatus}?`)) {
      try {
        await api.put(`/usuarios/${userId}/status`, { estado_cuenta: nextStatus });
        fetchUsers();
        // Recargar detalle si está abierto
        if (detailModal.open && detailModal.userId === userId) {
          handleOpenDetail(userId);
        }
      } catch (err) {
        alert('Error al cambiar el estado de cuenta.');
      }
    }
  };

  // Ejecutar registro sp_registrar_usuario_tx
  const handleRegisterUser = async (e) => {
    e.preventDefault();
    try {
      await api.post('/usuarios/register', registerForm);
      setRegisterModal(false);
      setRegisterForm({
        nombre: '',
        apellido: '',
        email: '',
        telefono: '',
        fecha_nacimiento: '',
        ciudad: 'Armenia',
        nombre_plan: 'Estándar',
        metodo_pago: 'Tarjeta de Crédito'
      });
      alert('Usuario registrado exitosamente en QuindioFlix.');
      fetchUsers();
    } catch (err) {
      alert(`Error al registrar usuario: ${err.response?.data?.error || err.message}`);
    }
  };

  // Ejecutar cambio de plan sp_cambiar_plan_tx
  const handleChangePlan = async (e) => {
    e.preventDefault();
    try {
      await api.post('/usuarios/change-plan', {
        id_usuario: changePlanModal.userId,
        nuevo_plan: parseInt(newPlanId)
      });
      setChangePlanModal({ open: false, userId: null, currentPlanId: null });
      setNewPlanId('');
      alert('Plan de suscripción actualizado con éxito.');
      fetchUsers();
      if (detailModal.open && detailModal.userId === changePlanModal.userId) {
        handleOpenDetail(changePlanModal.userId);
      }
    } catch (err) {
      alert(`Fallo en actualización de plan: ${err.response?.data?.error || err.message}`);
    }
  };

  const formatCOP = (val) => {
    return new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 }).format(val);
  };

  return (
    <div className="space-y-8">
      {/* Barra superior */}
      <div className="flex flex-col md:flex-row gap-4 items-start md:items-center justify-between">
        <h3 className="text-zinc-400 font-semibold text-sm">Visores y transacciones del módulo de usuarios</h3>

        {canRegister && (
          <button
            onClick={() => setRegisterModal(true)}
            className="flex items-center gap-2 bg-netflix-red px-5 py-2.5 rounded-xl font-bold text-sm glow-btn-red text-white transition-all shadow-neon-red"
          >
            <Plus size={16} />
            <span>Registrar Usuario (SP)</span>
          </button>
        )}
      </div>

      {/* Controles de filtro */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="md:col-span-2 relative">
          <Search className="absolute left-4 top-3.5 text-zinc-500" size={18} />
          <input
            type="text"
            placeholder="Buscar por nombre, apellido, email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-12 pr-4 py-3 bg-zinc-900 border border-zinc-800 rounded-xl text-sm focus:border-netflix-red outline-none transition-colors"
          />
        </div>

        <div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-full px-4 py-3 bg-zinc-900 border border-zinc-800 rounded-xl text-sm text-zinc-300 outline-none focus:border-netflix-red cursor-pointer transition-colors"
          >
            <option value="">Estado Cuenta (Todos)</option>
            <option value="ACTIVO">ACTIVO</option>
            <option value="SUSPENDIDO">SUSPENDIDO</option>
          </select>
        </div>

        <div>
          <select
            value={planFilter}
            onChange={(e) => setPlanFilter(e.target.value)}
            className="w-full px-4 py-3 bg-zinc-900 border border-zinc-800 rounded-xl text-sm text-zinc-300 outline-none focus:border-netflix-red cursor-pointer transition-colors"
          >
            <option value="">Planes (Todos)</option>
            {plans.map(p => (
              <option key={p.ID_PLAN} value={p.ID_PLAN}>{p.NOMBRE_PLAN}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Tabla de Usuarios */}
      {loading ? (
        <div className="flex items-center justify-center h-48">
          <div className="animate-spin rounded-full h-10 w-10 border-t-2 border-b-2 border-netflix-red"></div>
        </div>
      ) : usersList.length === 0 ? (
        <div className="text-center py-20 border border-dashed border-zinc-800 rounded-2xl text-zinc-500">
          No hay usuarios registrados que coincidan con la búsqueda.
        </div>
      ) : (
        <div className="glass-panel overflow-hidden border border-zinc-800">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-zinc-800 text-zinc-400 font-semibold bg-zinc-900/40">
                  <th className="p-4">ID</th>
                  <th className="p-4">Usuario</th>
                  <th className="p-4">Plan Actual</th>
                  <th className="p-4">Ciudad</th>
                  <th className="p-4">Estado Cuenta</th>
                  <th className="p-4">Suscripción</th>
                  <th className="p-4 text-center">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800/50">
                {usersList.map(u => {
                  const subState = u.ESTADO_SUSCRIPCION || u.estado_suscripcion;
                  return (
                    <tr key={u.ID_USUARIO} className="hover:bg-zinc-900/40 transition-colors">
                      <td className="p-4 font-bold text-zinc-450">#{u.ID_USUARIO}</td>
                      <td className="p-4">
                        <div className="flex flex-col">
                           <span className="font-bold text-white leading-normal">
                            {u.NOMBRE_COMPLETO || `${u.NOMBRE || ''} ${u.APELLIDO || ''}`.trim() || `Usuario #${u.ID_USUARIO}`}
                          </span>
                          <span className="text-xs text-zinc-400 mt-0.5">{u.EMAIL}</span>
                        </div>
                      </td>
                      <td className="p-4 font-medium text-zinc-300">
                        {u.NOMBRE_PLAN}
                        <span className="text-[10px] text-zinc-500 block">{formatCOP(u.PRECIO_MENSUAL)}/mes</span>
                      </td>
                      <td className="p-4 text-zinc-400">{u.CIUDAD_RESIDENCIA || 'No registrada'}</td>
                      <td className="p-4">
                        <span className={`inline-flex px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase ${
                          u.ESTADO_CUENTA === 'ACTIVO' 
                            ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' 
                            : 'bg-red-500/10 text-red-400 border border-red-500/20'
                        }`}>
                          {u.ESTADO_CUENTA}
                        </span>
                      </td>
                      <td className="p-4">
                        <span className={`inline-flex px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase ${
                          subState === 'ACTIVO' 
                            ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' 
                            : subState === 'SUSPENDIDO'
                              ? 'bg-red-500/10 text-red-400 border border-red-500/20'
                              : 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                        }`}>
                          {subState}
                        </span>
                      </td>
                      <td className="p-4">
                        <div className="flex items-center justify-center gap-2">
                          <button
                            onClick={() => handleOpenDetail(u.ID_USUARIO)}
                            className="flex items-center gap-1.5 px-3 py-1.5 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 hover:text-white rounded-lg text-xs font-semibold transition-all"
                            title="Ver Ficha Detallada"
                          >
                            <Eye size={12} />
                            <span>Ver Ficha</span>
                          </button>
                          
                          {canToggleStatus && (
                            <button
                              onClick={() => handleToggleStatus(u.ID_USUARIO, u.ESTADO_CUENTA)}
                              className={`p-1.5 rounded-lg border text-xs transition-all ${
                                u.ESTADO_CUENTA === 'ACTIVO'
                                  ? 'bg-red-500/10 hover:bg-red-500 border-red-500/20 hover:border-red-500 text-red-400 hover:text-white'
                                  : 'bg-emerald-500/10 hover:bg-emerald-500 border-emerald-500/20 hover:border-emerald-500 text-emerald-400 hover:text-white'
                              }`}
                              title={u.ESTADO_CUENTA === 'ACTIVO' ? 'Suspender cuenta' : 'Activar cuenta'}
                            >
                              {u.ESTADO_CUENTA === 'ACTIVO' ? <UserX size={14} /> : <UserCheck size={14} />}
                            </button>
                          )}
                          
                          {canChangePlan && (
                            <button
                              onClick={() => setChangePlanModal({ open: true, userId: u.ID_USUARIO, currentPlanId: u.ID_PLAN })}
                              className="p-1.5 bg-zinc-850 hover:bg-zinc-750 border border-zinc-800 text-zinc-300 hover:text-white rounded-lg transition-all"
                              title="Cambiar Plan"
                            >
                              <Settings size={14} />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* MODAL 1: Ficha Detallada del Usuario */}
      {detailModal.open && detailModal.data && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 z-40 animate-fade-in">
          <div className="bg-zinc-950 border border-zinc-800 rounded-2xl w-full max-w-4xl overflow-hidden shadow-2xl flex flex-col max-h-[90vh]">
            {/* Header del Modal */}
            <div className="p-6 border-b border-zinc-800 flex justify-between items-center bg-zinc-900/40">
              <div>
                <h4 className="font-extrabold text-xl text-white">Ficha de Usuario</h4>
                <p className="text-xs text-zinc-400 mt-1">Historiales de reproducciones, pagos y perfiles del usuario</p>
              </div>
              <button 
                onClick={() => setDetailModal({ open: false, userId: null, data: null })}
                className="text-zinc-500 hover:text-white text-lg"
              >
                ✕
              </button>
            </div>

            {/* Cuerpo del Modal */}
            <div className="p-6 overflow-y-auto space-y-8 flex-grow">
              
              {/* Bloque 1: Info básica y Cálculo de monto */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {/* Info básica */}
                <div className="md:col-span-2 space-y-2.5">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h5 className="text-lg font-bold text-white">
                      {detailModal.data.info.NOMBRE_COMPLETO || `${detailModal.data.info.NOMBRE || ''} ${detailModal.data.info.APELLIDO || ''}`.trim() || `Usuario #${detailModal.data.info.ID_USUARIO}`}
                    </h5>
                    <span className={`px-2 py-0.5 rounded text-[10px] font-extrabold uppercase border ${
                      detailModal.data.info.ESTADO_CUENTA === 'ACTIVO'
                        ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400'
                        : 'bg-red-500/10 border-red-500/20 text-red-400'
                    }`}>
                      {detailModal.data.info.ESTADO_CUENTA}
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-y-2 gap-x-4 text-xs text-zinc-400">
                    <span className="flex items-center gap-2"><MapPin size={14} /> Ciudad: <strong className="text-zinc-200">{detailModal.data.info.CIUDAD_RESIDENCIA}</strong></span>
                    <span className="flex items-center gap-2"><Phone size={14} /> Teléfono: <strong className="text-zinc-200">{detailModal.data.info.TELEFONO}</strong></span>
                    <span className="flex items-center gap-2"><Calendar size={14} /> Registro: <strong className="text-zinc-200">{new Date(detailModal.data.info.FECHA_REGISTRO).toLocaleDateString()}</strong></span>
                    <span className="flex items-center gap-2"><Layers size={14} /> Plan actual: <strong className="text-zinc-200">{detailModal.data.info.NOMBRE_PLAN}</strong></span>
                  </div>
                </div>

                {/* Tarjeta de Cobro Calculado (PL/SQL Function) */}
                <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-4 flex flex-col justify-between">
                  <div>
                    <span className="text-[10px] font-extrabold text-zinc-400 uppercase tracking-widest block">Cobro Estimado (PL/SQL)</span>
                    <span className="text-xs text-zinc-500 mt-1 block">Aplica descuento por antigüedad</span>
                  </div>
                  <div className="mt-3">
                    <span className="text-2xl font-black text-emerald-400">{formatCOP(detailModal.data.montoCalculado)}</span>
                    <span className="text-[10px] text-zinc-500 block mt-1">Precio base: {formatCOP(detailModal.data.info.PRECIO_MENSUAL)}</span>
                  </div>
                </div>
              </div>

              {/* Bloque 2: Perfiles del usuario */}
              <div>
                <h6 className="text-xs font-bold text-zinc-400 uppercase tracking-wider mb-4">Perfiles ({detailModal.data.perfiles.length})</h6>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                  {detailModal.data.perfiles.map(p => (
                    <div key={p.ID_PERFIL} className="bg-zinc-900 border border-zinc-850 p-4 rounded-xl flex flex-col items-center text-center">
                      <img 
                        src={p.AVATAR || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=150&q=80'} 
                        alt="Avatar" 
                        className="w-16 h-16 rounded-2xl object-cover border border-zinc-700 mb-3"
                      />
                      <span className="text-xs font-bold text-white block">{p.NOMBRE_PERFIL}</span>
                      <span className="text-[9px] text-zinc-500 uppercase tracking-wider block mt-1">{p.TIPO_PERFIL}</span>
                      {p.ES_DEFAULT === 'S' && (
                        <span className="bg-netflix-red/10 border border-netflix-red/30 text-netflix-red text-[8px] px-1.5 py-0.5 rounded font-extrabold mt-2 uppercase tracking-wide">
                          Por defecto
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* Bloque 3: Tabla de Pagos & Reproducciones (Pestañas internas) */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                
                {/* Tabla de pagos */}
                <div className="space-y-4">
                  <h6 className="text-xs font-bold text-zinc-400 uppercase tracking-wider flex items-center gap-2">
                    <CreditCard size={14} /> Historial de Pagos
                  </h6>
                  <div className="bg-zinc-900 border border-zinc-850 rounded-xl overflow-hidden text-xs max-h-60 overflow-y-auto">
                    <table className="w-full text-left">
                      <thead>
                        <tr className="border-b border-zinc-800 bg-zinc-850 text-zinc-400 font-semibold">
                          <th className="p-3">Fecha</th>
                          <th className="p-3">Monto</th>
                          <th className="p-3">Estado</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-zinc-800/40">
                        {detailModal.data.pagos.map(p => (
                          <tr key={p.ID_PAGO}>
                            <td className="p-3 text-zinc-300">{new Date(p.FECHA_PAGO).toLocaleDateString()}</td>
                            <td className="p-3 font-semibold text-white">{formatCOP(p.MONTO_FINAL)}</td>
                            <td className="p-3">
                              <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold ${
                                p.ESTADO_PAGO === 'EXITOSO' ? 'text-emerald-400' : 'text-red-400'
                              }`}>{p.ESTADO_PAGO}</span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Historial de reproducciones */}
                <div className="space-y-4">
                  <h6 className="text-xs font-bold text-zinc-400 uppercase tracking-wider flex items-center gap-2">
                    <Tv size={14} /> Historial de Visualizaciones
                  </h6>
                  <div className="bg-zinc-900 border border-zinc-850 rounded-xl p-4 text-xs space-y-3 max-h-60 overflow-y-auto">
                    {detailModal.data.reproducciones.length === 0 ? (
                      <p className="text-zinc-500 italic text-center py-8">El usuario no tiene visualizaciones registradas.</p>
                    ) : (
                      detailModal.data.reproducciones.map(r => (
                        <div key={r.ID_REPRODUCCION} className="flex justify-between items-start border-b border-zinc-800/50 pb-2.5 last:border-b-0 last:pb-0">
                          <div>
                            <span className="font-bold text-white block">
                              {r.CONTENIDO} {r.EPISODIO && <span className="text-zinc-400 font-normal"> - {r.EPISODIO}</span>}
                            </span>
                            <span className="text-[10px] text-zinc-400 mt-1 block">
                              Perfil: <strong className="text-zinc-300">{r.NOMBRE_PERFIL}</strong> • Dispositivo: {r.DISPOSITIVO}
                            </span>
                          </div>
                          <div className="text-right shrink-0">
                            <span className="text-netflix-red font-bold block">{r.PORCENTAJE_AVANCE}% avance</span>
                            <span className="text-[9px] text-zinc-500 block mt-1">{new Date(r.FECHA_HORA_INICIO).toLocaleDateString()}</span>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>

              </div>

              {/* Bloque 4: Historial de Cambios de Plan */}
              <div>
                <h6 className="text-xs font-bold text-zinc-400 uppercase tracking-wider mb-4 flex items-center gap-2">
                  <History size={14} /> Historial de Cambios de Plan (CAMBIOS_PLAN)
                </h6>
                <div className="bg-zinc-900 border border-zinc-850 rounded-xl p-4 text-xs space-y-3 max-h-40 overflow-y-auto">
                  {detailModal.data.cambiosPlan.length === 0 ? (
                    <p className="text-zinc-500 italic text-center py-6">No hay registros de cambios de plan.</p>
                  ) : (
                    detailModal.data.cambiosPlan.map(cp => (
                      <div key={cp.ID_CAMBIO} className="flex justify-between items-center border-b border-zinc-800/40 pb-2 last:border-b-0 last:pb-0">
                        <div>
                          <span className="font-bold text-white block">
                            Mejora/Cambio a: <strong className="text-netflix-red">{cp.PLAN_NUEVO}</strong>
                          </span>
                          <span className="text-[10px] text-zinc-500 mt-0.5 block">Plan anterior: {cp.PLAN_ANTERIOR}</span>
                          <span className="text-[10px] text-zinc-400 mt-1 block">Obs: {cp.OBSERVACION}</span>
                        </div>
                        <span className="text-zinc-500 text-[10px]">{new Date(cp.FECHA_CAMBIO).toLocaleDateString()}</span>
                      </div>
                    ))
                  )}
                </div>
              </div>

            </div>

            {/* Footer del Modal */}
            <div className="p-6 border-t border-zinc-800 flex justify-end">
              <button
                onClick={() => setDetailModal({ open: false, userId: null, data: null })}
                className="px-6 py-2.5 bg-zinc-900 text-zinc-400 hover:text-white rounded-xl text-sm font-semibold transition-colors"
              >
                Cerrar Detalle
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 2: Registrar Nuevo Usuario (PL/SQL sp_registrar_usuario_tx) */}
      {registerModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 z-40 animate-fade-in">
          <div className="bg-zinc-950 border border-zinc-800 rounded-2xl w-full max-w-xl overflow-hidden shadow-2xl">
            <div className="p-6 border-b border-zinc-800 flex justify-between items-center bg-zinc-900/40">
              <div>
                <h4 className="font-bold text-lg text-white">Registrar Nuevo Usuario</h4>
                <p className="text-xs text-zinc-400 mt-1">Crea la cuenta ejecutando sp_registrar_usuario_tx</p>
              </div>
              <button 
                onClick={() => setRegisterModal(false)}
                className="text-zinc-500 hover:text-white"
              >
                ✕
              </button>
            </div>
            
            <form onSubmit={handleRegisterUser} className="p-6 space-y-4 max-h-[70vh] overflow-y-auto">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-zinc-400 mb-2 uppercase">Nombre</label>
                  <input
                    type="text"
                    required
                    value={registerForm.nombre}
                    onChange={(e) => setRegisterForm({ ...registerForm, nombre: e.target.value })}
                    className="w-full px-4 py-2 bg-zinc-900 border border-zinc-800 rounded-xl text-sm outline-none focus:border-netflix-red text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-400 mb-2 uppercase">Apellido</label>
                  <input
                    type="text"
                    required
                    value={registerForm.apellido}
                    onChange={(e) => setRegisterForm({ ...registerForm, apellido: e.target.value })}
                    className="w-full px-4 py-2 bg-zinc-900 border border-zinc-800 rounded-xl text-sm outline-none focus:border-netflix-red text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-zinc-400 mb-2 uppercase">Email</label>
                  <input
                    type="email"
                    required
                    value={registerForm.email}
                    onChange={(e) => setRegisterForm({ ...registerForm, email: e.target.value })}
                    className="w-full px-4 py-2 bg-zinc-900 border border-zinc-800 rounded-xl text-sm outline-none focus:border-netflix-red text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-400 mb-2 uppercase">Teléfono</label>
                  <input
                    type="text"
                    value={registerForm.telefono}
                    onChange={(e) => setRegisterForm({ ...registerForm, telefono: e.target.value })}
                    className="w-full px-4 py-2 bg-zinc-900 border border-zinc-800 rounded-xl text-sm outline-none focus:border-netflix-red text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-zinc-400 mb-2 uppercase">Fecha Nacimiento (Trigger)</label>
                  <input
                    type="date"
                    required
                    value={registerForm.fecha_nacimiento}
                    onChange={(e) => setRegisterForm({ ...registerForm, fecha_nacimiento: e.target.value })}
                    className="w-full px-4 py-2 bg-zinc-900 border border-zinc-800 rounded-xl text-sm outline-none focus:border-netflix-red text-white cursor-pointer"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-400 mb-2 uppercase">Ciudad Residencia</label>
                  <input
                    type="text"
                    required
                    value={registerForm.ciudad}
                    onChange={(e) => setRegisterForm({ ...registerForm, ciudad: e.target.value })}
                    className="w-full px-4 py-2 bg-zinc-900 border border-zinc-800 rounded-xl text-sm outline-none focus:border-netflix-red text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-zinc-400 mb-2 uppercase">Plan Inicial</label>
                  <select
                    value={registerForm.nombre_plan}
                    onChange={(e) => setRegisterForm({ ...registerForm, nombre_plan: e.target.value })}
                    className="w-full px-4 py-2.5 bg-zinc-900 border border-zinc-800 rounded-xl text-sm text-zinc-300 outline-none focus:border-netflix-red"
                  >
                    <option value="Básico">Básico ($15,000)</option>
                    <option value="Estándar">Estándar ($25,000)</option>
                    <option value="Premium">Premium ($35,000)</option>
                    <option value="QuindioPlus">QuindioPlus ($45,000)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-400 mb-2 uppercase">Método Pago Inicial</label>
                  <select
                    value={registerForm.metodo_pago}
                    onChange={(e) => setRegisterForm({ ...registerForm, metodo_pago: e.target.value })}
                    className="w-full px-4 py-2.5 bg-zinc-900 border border-zinc-800 rounded-xl text-sm text-zinc-300 outline-none focus:border-netflix-red"
                  >
                    <option value="Tarjeta de Crédito">Tarjeta de Crédito</option>
                    <option value="PSE">PSE (Débito)</option>
                    <option value="Nequi">Nequi</option>
                    <option value="Daviplata">Daviplata</option>
                  </select>
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-zinc-800">
                <button
                  type="button"
                  onClick={() => setRegisterModal(false)}
                  className="px-5 py-2.5 bg-zinc-900 text-zinc-400 hover:text-white rounded-xl text-sm font-semibold transition-colors"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 bg-netflix-red text-white font-bold rounded-xl text-sm glow-btn-red shadow-neon-red transition-all"
                >
                  Confirmar Registro
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 3: Cambiar Plan de Suscripción (PL/SQL sp_cambiar_plan_tx) */}
      {changePlanModal.open && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-fade-in">
          <div className="bg-zinc-950 border border-zinc-800 rounded-2xl w-full max-w-sm overflow-hidden shadow-2xl">
            <div className="p-6 border-b border-zinc-800 flex justify-between items-center bg-zinc-900/40">
              <h4 className="font-bold text-lg text-white">Cambiar Plan de Suscripción</h4>
              <button 
                onClick={() => setChangePlanModal({ open: false, userId: null, currentPlanId: null })}
                className="text-zinc-500 hover:text-white"
              >
                ✕
              </button>
            </div>
            
            <form onSubmit={handleChangePlan} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-zinc-400 mb-2 uppercase">Seleccione Nuevo Plan</label>
                <select
                  required
                  value={newPlanId}
                  onChange={(e) => setNewPlanId(e.target.value)}
                  className="w-full px-4 py-2.5 bg-zinc-900 border border-zinc-800 rounded-xl text-sm text-zinc-300 outline-none focus:border-netflix-red cursor-pointer"
                >
                  <option value="">-- Seleccionar --</option>
                  {plans
                    .filter(p => p.ID_PLAN !== changePlanModal.currentPlanId)
                    .map(p => (
                      <option key={p.ID_PLAN} value={p.ID_PLAN}>
                        {p.NOMBRE_PLAN} - {formatCOP(p.PRECIO_MENSUAL)}/mes ({p.CALIDAD_VIDEO})
                      </option>
                    ))}
                </select>
              </div>

              <div className="p-3 bg-netflix-red/10 border border-netflix-red/20 text-netflix-red rounded-lg text-xs leading-relaxed">
                <strong>Nota de seguridad:</strong> El cambio de plan validará mediante el trigger <code>trg_perf_max_plan</code> si los perfiles actuales del usuario exceden los permitidos por el plan nuevo.
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-zinc-800">
                <button
                  type="button"
                  onClick={() => setChangePlanModal({ open: false, userId: null, currentPlanId: null })}
                  className="px-5 py-2.5 bg-zinc-900 text-zinc-400 hover:text-white rounded-xl text-sm font-semibold transition-colors"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 bg-netflix-red text-white font-bold rounded-xl text-sm glow-btn-red shadow-neon-red transition-all"
                >
                  Actualizar Plan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};

export default Usuarios;
