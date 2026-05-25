import React, { useState, useEffect } from 'react';
import { 
  Plus, 
  Trash2, 
  Edit3, 
  Briefcase, 
  GitMerge, 
  Mail, 
  DollarSign, 
  Calendar,
  Layers,
  ChevronRight
} from 'lucide-react';
import api from '../services/api';

const Empleados = () => {
  const [employees, setEmployees] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [activeSubTab, setActiveSubTab] = useState('empleados'); // 'empleados', 'departamentos'
  const [loading, setLoading] = useState(false);

  // Modales
  const [empModal, setEmpModal] = useState({ open: false, isEdit: false, data: null });
  const [deptModal, setDeptModal] = useState({ open: false, isEdit: false, data: null });

  // Formularios
  const [empForm, setEmpForm] = useState({
    nombre: '',
    apellido: '',
    email_empleado: '',
    cargo: '',
    id_departamento: '',
    id_supervisor: '',
    salario: 2000000
  });

  const [deptForm, setDeptForm] = useState({
    nombre_depto: '',
    id_jefe: ''
  });

  useEffect(() => {
    fetchInternalData();
  }, []);

  const fetchInternalData = async () => {
    setLoading(true);
    try {
      const [empRes, deptRes] = await Promise.all([
        api.get('/empleados'),
        api.get('/empleados/departamentos')
      ]);
      setEmployees(empRes.data);
      setDepartments(deptRes.data);
    } catch (err) {
      console.error('Error fetching internal data:', err);
    } finally {
      setLoading(false);
    }
  };

  // CRUD Empleados
  const handleOpenEmpModal = (isEdit = false, data = null) => {
    if (isEdit && data) {
      setEmpForm({
        nombre: data.NOMBRE,
        apellido: data.APELLIDO,
        email_empleado: data.EMAIL_EMPLEADO,
        cargo: data.CARGO,
        id_departamento: data.ID_DEPARTAMENTO || '',
        id_supervisor: data.ID_SUPERVISOR || '',
        salario: data.SALARIO
      });
      setEmpModal({ open: true, isEdit: true, data });
    } else {
      setEmpForm({
        nombre: '',
        apellido: '',
        email_empleado: '',
        cargo: '',
        id_departamento: departments[0]?.ID_DEPARTAMENTO || '',
        id_supervisor: '',
        salario: 2000000
      });
      setEmpModal({ open: true, isEdit: false, data: null });
    }
  };

  const handleSaveEmployee = async (e) => {
    e.preventDefault();
    try {
      if (empModal.isEdit) {
        await api.put(`/empleados/${empModal.data.ID_EMPLEADO}`, empForm);
      } else {
        await api.post('/empleados', empForm);
      }
      setEmpModal({ open: false, isEdit: false, data: null });
      fetchInternalData();
      alert('Información del empleado guardada correctamente.');
    } catch (err) {
      alert(`Error al guardar empleado: ${err.response?.data?.error || err.message}`);
    }
  };

  const handleDeleteEmployee = async (id) => {
    if (window.confirm('¿Está seguro de eliminar este empleado?')) {
      try {
        await api.delete(`/empleados/${id}`);
        fetchInternalData();
      } catch (err) {
        alert('Error al eliminar empleado.');
      }
    }
  };

  // CRUD Departamentos
  const handleOpenDeptModal = (isEdit = false, data = null) => {
    if (isEdit && data) {
      setDeptForm({
        nombre_depto: data.NOMBRE_DEPTO,
        id_jefe: data.ID_JEFE || ''
      });
      setDeptModal({ open: true, isEdit: true, data });
    } else {
      setDeptForm({
        nombre_depto: '',
        id_jefe: ''
      });
      setDeptModal({ open: true, isEdit: false, data: null });
    }
  };

  const handleSaveDept = async (e) => {
    e.preventDefault();
    try {
      if (deptModal.isEdit) {
        await api.put(`/empleados/departamentos/${deptModal.data.ID_DEPARTAMENTO}`, deptForm);
      } else {
        await api.post('/empleados/departamentos', deptForm);
      }
      setDeptModal({ open: false, isEdit: false, data: null });
      fetchInternalData();
      alert('Departamento guardado correctamente.');
    } catch (err) {
      alert(`Error al guardar departamento: ${err.response?.data?.error || err.message}`);
    }
  };

  const handleDeleteDept = async (id) => {
    if (window.confirm('¿Está seguro de eliminar este departamento?')) {
      try {
        await api.delete(`/empleados/departamentos/${id}`);
        fetchInternalData();
      } catch (err) {
        alert(err.response?.data?.error || 'Fallo al eliminar departamento.');
      }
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
            onClick={() => setActiveSubTab('empleados')}
            className={`pb-2 border-b-2 transition-colors ${
              activeSubTab === 'empleados' ? 'border-netflix-red text-white' : 'border-transparent text-zinc-400 hover:text-white'
            }`}
          >
            Nómina de Empleados
          </button>
          <button
            onClick={() => setActiveSubTab('departamentos')}
            className={`pb-2 border-b-2 transition-colors ${
              activeSubTab === 'departamentos' ? 'border-netflix-red text-white' : 'border-transparent text-zinc-400 hover:text-white'
            }`}
          >
            Departamentos y Áreas
          </button>
        </div>

        <button
          onClick={() => activeSubTab === 'empleados' ? handleOpenEmpModal(false) : handleOpenDeptModal(false)}
          className="flex items-center gap-2 bg-netflix-red px-5 py-2.5 rounded-xl font-bold text-sm glow-btn-red text-white transition-all shadow-neon-red"
        >
          <Plus size={16} />
          <span>{activeSubTab === 'empleados' ? 'Contratar Empleado' : 'Crear Departamento'}</span>
        </button>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-netflix-red"></div>
        </div>
      ) : activeSubTab === 'empleados' ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          
          {/* Listado Principal de Empleados */}
          <div className="lg:col-span-2 space-y-4">
            <div className="glass-panel overflow-hidden border border-zinc-800 text-sm">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-zinc-800 bg-zinc-900/40 text-zinc-400 font-semibold">
                      <th className="p-4">ID</th>
                      <th className="p-4">Colaborador</th>
                      <th className="p-4">Cargo / Depto</th>
                      <th className="p-4">Salario</th>
                      <th className="p-4 text-center">Acciones</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-800/50">
                    {employees.map(e => (
                      <tr key={e.ID_EMPLEADO} className="hover:bg-zinc-900/30 transition-colors">
                        <td className="p-4 font-bold text-zinc-400">#{e.ID_EMPLEADO}</td>
                        <td className="p-4">
                          <div className="flex flex-col">
                            <span className="font-bold text-white leading-normal">{e.NOMBRE} {e.APELLIDO}</span>
                            <span className="text-xs text-zinc-500 mt-0.5">{e.EMAIL_EMPLEADO}</span>
                          </div>
                        </td>
                        <td className="p-4 text-zinc-300">
                          {e.CARGO}
                          <span className="text-[10px] text-zinc-500 block">{e.NOMBRE_DEPTO || 'Sin área asignada'}</span>
                        </td>
                        <td className="p-4 font-semibold text-zinc-300">{formatCOP(e.SALARIO)}</td>
                        <td className="p-4">
                          <div className="flex items-center justify-center gap-2">
                            <button
                              onClick={() => handleOpenEmpModal(true, e)}
                              className="p-1.5 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 hover:text-white rounded-lg transition-colors"
                              title="Editar empleado"
                            >
                              <Edit3 size={14} />
                            </button>
                            <button
                              onClick={() => handleDeleteEmployee(e.ID_EMPLEADO)}
                              className="p-1.5 bg-zinc-850 hover:bg-netflix-red/20 text-zinc-400 hover:text-netflix-red rounded-lg transition-colors"
                              title="Desvincular"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Panel Lateral: Organigrama / Jerarquía */}
          <div className="glass-panel p-6 space-y-6">
            <div>
              <h5 className="font-bold text-white flex items-center gap-2">
                <GitMerge size={16} className="text-netflix-red" />
                Jerarquía y Supervisión
              </h5>
              <p className="text-xs text-zinc-400 mt-1">Estructura jerárquica y canales de reporte de QuindioFlix</p>
            </div>
            
            <div className="space-y-4">
              {employees
                .filter(e => e.ID_SUPERVISOR === null || e.CARGO.toLowerCase().includes('gerente'))
                .map(boss => {
                  const subordinates = employees.filter(e => e.ID_SUPERVISOR === boss.ID_EMPLEADO);
                  return (
                    <div key={boss.ID_EMPLEADO} className="space-y-2">
                      <div className="p-3 bg-zinc-900 border border-zinc-800 rounded-xl">
                        <span className="font-extrabold text-white text-xs block">{boss.NOMBRE} {boss.APELLIDO}</span>
                        <span className="text-[10px] text-netflix-red uppercase tracking-wider font-bold block mt-0.5">{boss.CARGO}</span>
                      </div>
                      
                      {subordinates.length > 0 && (
                        <div className="pl-4 border-l border-zinc-800 space-y-2">
                          {subordinates.map(sub => (
                            <div key={sub.ID_EMPLEADO} className="p-2.5 bg-zinc-950 border border-zinc-900 rounded-lg flex items-center justify-between text-[11px]">
                              <div>
                                <span className="font-bold text-zinc-200 block">{sub.NOMBRE} {sub.APELLIDO}</span>
                                <span className="text-zinc-500 block text-[10px]">{sub.CARGO}</span>
                              </div>
                              <ChevronRight size={12} className="text-zinc-600" />
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
            </div>
          </div>

        </div>
      ) : (
        // MÓDULO DE DEPARTAMENTOS
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-4">
            <div className="glass-panel overflow-hidden border border-zinc-800 text-sm">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-zinc-800 bg-zinc-900/40 text-zinc-400 font-semibold">
                      <th className="p-4">ID Depto</th>
                      <th className="p-4">Nombre del Área</th>
                      <th className="p-4">Jefe de Departamento</th>
                      <th className="p-4 text-center">Acciones</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-800/50 text-xs">
                    {departments.map(d => (
                      <tr key={d.ID_DEPARTAMENTO} className="hover:bg-zinc-900/30 transition-colors">
                        <td className="p-4 font-bold text-zinc-400">#DEP-{d.ID_DEPARTAMENTO}</td>
                        <td className="p-4 font-bold text-white text-sm">{d.NOMBRE_DEPTO}</td>
                        <td className="p-4 font-medium text-zinc-300">{d.JEFE_NOMBRE || 'No asignado'}</td>
                        <td className="p-4">
                          <div className="flex items-center justify-center gap-2">
                            <button
                              onClick={() => handleOpenDeptModal(true, d)}
                              className="p-1.5 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 hover:text-white rounded-lg transition-colors"
                              title="Editar departamento"
                            >
                              <Edit3 size={14} />
                            </button>
                            <button
                              onClick={() => handleDeleteDept(d.ID_DEPARTAMENTO)}
                              className="p-1.5 bg-zinc-850 hover:bg-netflix-red/20 text-zinc-400 hover:text-netflix-red rounded-lg transition-colors"
                              title="Eliminar departamento"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
          
          <div className="glass-panel p-6 space-y-4">
            <h5 className="font-bold text-white text-sm">Resumen Corporativo</h5>
            <div className="space-y-3 text-xs text-zinc-400">
              <p>El organigrama consta de {departments.length} departamentos activos administrando a {employees.length} colaboradores internos.</p>
              <div className="p-3 bg-zinc-900 rounded-lg border border-zinc-800 space-y-1">
                <span className="font-bold text-white block">Regla organizativa (DB)</span>
                <span className="text-[10px] leading-relaxed block text-zinc-500">Un empleado puede pertenecer solo a un departamento, y cada jefe de departamento debe ser empleado de la misma organización (clave foránea cruzada).</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 1: Contratar o Editar Empleado */}
      {empModal.open && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-fade-in">
          <div className="bg-zinc-950 border border-zinc-800 rounded-2xl w-full max-w-lg overflow-hidden shadow-2xl">
            <div className="p-6 border-b border-zinc-800 flex justify-between items-center bg-zinc-900/40">
              <h4 className="font-bold text-lg text-white">
                {empModal.isEdit ? 'Modificar Empleado' : 'Ficha de Contratación'}
              </h4>
              <button 
                onClick={() => setEmpModal({ open: false, isEdit: false, data: null })}
                className="text-zinc-500 hover:text-white"
              >
                ✕
              </button>
            </div>
            
            <form onSubmit={handleSaveEmployee} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-zinc-400 mb-2 uppercase">Nombre</label>
                  <input
                    type="text"
                    required
                    value={empForm.nombre}
                    onChange={(e) => setEmpForm({ ...empForm, nombre: e.target.value })}
                    className="w-full px-4 py-2 bg-zinc-900 border border-zinc-800 rounded-xl text-sm outline-none focus:border-netflix-red text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-400 mb-2 uppercase">Apellido</label>
                  <input
                    type="text"
                    required
                    value={empForm.apellido}
                    onChange={(e) => setEmpForm({ ...empForm, apellido: e.target.value })}
                    className="w-full px-4 py-2 bg-zinc-900 border border-zinc-800 rounded-xl text-sm outline-none focus:border-netflix-red text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-400 mb-2 uppercase">Email Corporativo</label>
                <input
                  type="email"
                  required
                  value={empForm.email_empleado}
                  onChange={(e) => setEmpForm({ ...empForm, email_empleado: e.target.value })}
                  className="w-full px-4 py-2 bg-zinc-900 border border-zinc-800 rounded-xl text-sm outline-none focus:border-netflix-red text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-zinc-400 mb-2 uppercase">Cargo</label>
                  <input
                    type="text"
                    required
                    value={empForm.cargo}
                    onChange={(e) => setEmpForm({ ...empForm, cargo: e.target.value })}
                    className="w-full px-4 py-2 bg-zinc-900 border border-zinc-800 rounded-xl text-sm outline-none focus:border-netflix-red text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-400 mb-2 uppercase">Salario Mensual</label>
                  <input
                    type="number"
                    required
                    value={empForm.salario}
                    onChange={(e) => setEmpForm({ ...empForm, salario: e.target.value })}
                    className="w-full px-4 py-2 bg-zinc-900 border border-zinc-800 rounded-xl text-sm outline-none focus:border-netflix-red text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-zinc-400 mb-2 uppercase">Departamento</label>
                  <select
                    value={empForm.id_departamento}
                    onChange={(e) => setEmpForm({ ...empForm, id_departamento: e.target.value })}
                    className="w-full px-4 py-2 bg-zinc-900 border border-zinc-800 rounded-xl text-sm text-zinc-300 outline-none focus:border-netflix-red"
                  >
                    {departments.map(d => (
                      <option key={d.ID_DEPARTAMENTO} value={d.ID_DEPARTAMENTO}>{d.NOMBRE_DEPTO}</option>
                    ))}
                  </select>
                </div>
                
                <div>
                  <label className="block text-xs font-semibold text-zinc-400 mb-2 uppercase">Supervisor Directo</label>
                  <select
                    value={empForm.id_supervisor}
                    onChange={(e) => setEmpForm({ ...empForm, id_supervisor: e.target.value })}
                    className="w-full px-4 py-2 bg-zinc-900 border border-zinc-800 rounded-xl text-sm text-zinc-300 outline-none focus:border-netflix-red"
                  >
                    <option value="">Ninguno (Gerente / Jefe)</option>
                    {employees
                      .filter(emp => empModal.isEdit ? emp.ID_EMPLEADO !== empModal.data.ID_EMPLEADO : true)
                      .map(emp => (
                        <option key={emp.ID_EMPLEADO} value={emp.ID_EMPLEADO}>{emp.NOMBRE} {emp.APELLIDO}</option>
                      ))}
                  </select>
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-zinc-800">
                <button
                  type="button"
                  onClick={() => setEmpModal({ open: false, isEdit: false, data: null })}
                  className="px-5 py-2.5 bg-zinc-900 text-zinc-400 hover:text-white rounded-xl text-sm font-semibold transition-colors"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 bg-netflix-red text-white font-bold rounded-xl text-sm glow-btn-red shadow-neon-red transition-all"
                >
                  {empModal.isEdit ? 'Modificar Ficha' : 'Vincular Empleado'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: Crear o Editar Departamento */}
      {deptModal.open && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-fade-in">
          <div className="bg-zinc-950 border border-zinc-800 rounded-2xl w-full max-w-sm overflow-hidden shadow-2xl">
            <div className="p-6 border-b border-zinc-800 flex justify-between items-center bg-zinc-900/40">
              <h4 className="font-bold text-lg text-white">
                {deptModal.isEdit ? 'Modificar Área' : 'Nuevo Departamento'}
              </h4>
              <button 
                onClick={() => setDeptModal({ open: false, isEdit: false, data: null })}
                className="text-zinc-500 hover:text-white"
              >
                ✕
              </button>
            </div>
            
            <form onSubmit={handleSaveDept} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-zinc-400 mb-2 uppercase">Nombre del Departamento</label>
                <input
                  type="text"
                  required
                  value={deptForm.nombre_depto}
                  onChange={(e) => setDeptForm({ ...deptForm, nombre_depto: e.target.value })}
                  className="w-full px-4 py-2 bg-zinc-900 border border-zinc-800 rounded-xl text-sm outline-none focus:border-netflix-red text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-400 mb-2 uppercase">Jefe de Departamento</label>
                <select
                  value={deptForm.id_jefe}
                  onChange={(e) => setDeptForm({ ...deptForm, id_jefe: e.target.value })}
                  className="w-full px-4 py-2.5 bg-zinc-900 border border-zinc-800 rounded-xl text-sm text-zinc-300 outline-none focus:border-netflix-red"
                >
                  <option value="">Sin asignar jefe</option>
                  {employees.map(emp => (
                    <option key={emp.ID_EMPLEADO} value={emp.ID_EMPLEADO}>{emp.NOMBRE} {emp.APELLIDO} ({emp.CARGO})</option>
                  ))}
                </select>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-zinc-800">
                <button
                  type="button"
                  onClick={() => setDeptModal({ open: false, isEdit: false, data: null })}
                  className="px-5 py-2.5 bg-zinc-900 text-zinc-400 hover:text-white rounded-xl text-sm font-semibold transition-colors"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 bg-netflix-red text-white font-bold rounded-xl text-sm glow-btn-red shadow-neon-red transition-all"
                >
                  Guardar Área
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};

export default Empleados;
