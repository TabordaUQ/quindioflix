import React, { useState, useEffect } from 'react';
import {
  Tv,
  Search,
  Calendar,
  Sparkles,
  BarChart2,
  ListFilter,
  Star,
  FileText
} from 'lucide-react';
import api from '../services/api';

const Reproducciones = () => {
  // Datos
  const [playbackHistory, setPlaybackHistory] = useState([]);
  const [rankings, setRankings] = useState([]);
  const [ratings, setRatings] = useState({ resumen: [], reseñas: [] });
  const [users, setUsers] = useState([]);

  // Filtros
  const [deviceFilter, setDeviceFilter] = useState('');
  const [searchUser, setSearchUser] = useState('');
  const [loading, setLoading] = useState(false);
  const [activeSubTab, setActiveSubTab] = useState('historial'); // 'historial', 'ranking', 'resenas'

  // Variables para sp_rep_consumo
  const [selectedUserId, setSelectedUserId] = useState('');
  const [spDateIni, setSpDateIni] = useState('2026-05-01');
  const [spDateFin, setSpDateFin] = useState('2026-05-31');
  const [spReportData, setSpReportData] = useState(null);
  const [spLoading, setSpLoading] = useState(false);

  useEffect(() => {
    fetchPlaybackData();
    fetchUsers();
  }, [deviceFilter, searchUser]);

  const fetchUsers = async () => {
    try {
      const res = await api.get('/usuarios');
      setUsers(res.data);
      if (res.data.length > 0) {
        setSelectedUserId(res.data[0].ID_USUARIO);
      }
    } catch (err) {
      console.error('Error fetching users for SP:', err);
    }
  };

  const fetchPlaybackData = async () => {
    setLoading(true);
    try {
      const [historyRes, rankingRes, ratingsRes] = await Promise.all([
        api.get('/reproducciones/history', {
          params: { dispositivo: deviceFilter, usuario: searchUser }
        }),
        api.get('/reproducciones/ranking'),
        api.get('/reproducciones/calificaciones')
      ]);
      setPlaybackHistory(historyRes.data);
      setRankings(rankingRes.data);
      setRatings(ratingsRes.data);
    } catch (err) {
      console.error('Error loading playbacks:', err);
    } finally {
      setLoading(false);
    }
  };

  // Ejecutar sp_rep_consumo
  const handleRunSpReport = async (e) => {
    e.preventDefault();
    if (!selectedUserId) return;
    setSpLoading(true);
    try {
      const res = await api.get('/reproducciones/reporte-consumo', {
        params: {
          id_usuario: selectedUserId,
          fecha_ini: spDateIni,
          fecha_fin: spDateFin
        }
      });
      setSpReportData(res.data);
    } catch (err) {
      alert(`Error al generar reporte: ${err.response?.data?.error || err.message}`);
    } finally {
      setSpLoading(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Selector de pestañas */}
      <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between border-b border-zinc-800 pb-4">
        <div className="flex gap-4 text-sm font-semibold">
          <button
            onClick={() => setActiveSubTab('historial')}
            className={`pb-2 border-b-2 transition-colors ${activeSubTab === 'historial' ? 'border-netflix-red text-white' : 'border-transparent text-zinc-400 hover:text-white'
              }`}
          >
            Historial General
          </button>
          <button
            onClick={() => setActiveSubTab('ranking')}
            className={`pb-2 border-b-2 transition-colors ${activeSubTab === 'ranking' ? 'border-netflix-red text-white' : 'border-transparent text-zinc-400 hover:text-white'
              }`}
          >
            Ranking Popularidad (Vistas)
          </button>
          <button
            onClick={() => setActiveSubTab('resenas')}
            className={`pb-2 border-b-2 transition-colors ${activeSubTab === 'resenas' ? 'border-netflix-red text-white' : 'border-transparent text-zinc-400 hover:text-white'
              }`}
          >
            Calificaciones y Reseñas
          </button>
        </div>
      </div>

      {activeSubTab === 'historial' ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">

          {/* Listado de Historial */}
          <div className="lg:col-span-2 space-y-4">
            <h4 className="font-bold text-lg text-white flex items-center gap-2">
              <Tv size={18} className="text-netflix-red" />
              Historial de Reproducciones Recientes
            </h4>

            {/* Controles de filtro */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="relative">
                <Search className="absolute left-3 top-2.5 text-zinc-500" size={16} />
                <input
                  type="text"
                  placeholder="Buscar usuario..."
                  value={searchUser}
                  onChange={(e) => setSearchUser(e.target.value)}
                  className="w-full pl-9 pr-4 py-2 bg-zinc-900 border border-zinc-800 rounded-xl text-xs focus:border-netflix-red outline-none transition-colors"
                />
              </div>

              <div>
                <select
                  value={deviceFilter}
                  onChange={(e) => setDeviceFilter(e.target.value)}
                  className="w-full px-4 py-2 bg-zinc-900 border border-zinc-800 rounded-xl text-xs text-zinc-300 outline-none focus:border-netflix-red cursor-pointer"
                >
                  <option value="">Dispositivo (Todos)</option>
                  <option value="TV">TV</option>
                  <option value="CELULAR">Celular</option>
                  <option value="TABLET">Tablet</option>
                  <option value="COMPUTADOR">Computador</option>
                </select>
              </div>
            </div>

            {loading ? (
              <div className="flex items-center justify-center py-10">
                <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-netflix-red"></div>
              </div>
            ) : playbackHistory.length === 0 ? (
              <p className="text-center py-12 border border-dashed border-zinc-800 rounded-xl text-zinc-500 text-sm">No se encontraron reproducciones.</p>
            ) : (
              <div className="glass-panel overflow-hidden border border-zinc-800 text-sm">
                <div className="overflow-x-auto">
                  <table className="w-full text-left">
                    <thead>
                      <tr className="border-b border-zinc-800 bg-zinc-900/40 text-zinc-400 font-semibold text-xs uppercase tracking-wider">
                        <th className="p-4">Usuario / Perfil</th>
                        <th className="p-4">Contenido</th>
                        <th className="p-4">Dispositivo</th>
                        <th className="p-4">Avance</th>
                        <th className="p-4">Fecha</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-800/40 text-xs">
                      {playbackHistory.map(r => (
                        <tr key={r.ID_REPRODUCCION} className="hover:bg-zinc-900/20 transition-colors">
                          <td className="p-4">
                            <div className="font-bold text-white">{r.USUARIO}</div>
                            <div className="text-[10px] text-zinc-400 mt-0.5">Perfil: {r.NOMBRE_PERFIL}</div>
                          </td>
                          <td className="p-4">
                            <span className="font-bold text-zinc-200">{r.CONTENIDO}</span>
                            {r.EPISODIO && <span className="text-zinc-400 block text-[10px] mt-0.5">{r.EPISODIO}</span>}
                          </td>
                          <td className="p-4 text-zinc-400">{r.DISPOSITIVO}</td>
                          <td className="p-4">
                            <div className="flex items-center gap-2">
                              <div className="w-16 bg-zinc-800 h-1.5 rounded-full overflow-hidden">
                                <div className="bg-netflix-red h-full" style={{ width: `${r.PORCENTAJE_AVANCE}%` }}></div>
                              </div>
                              <span className="font-extrabold text-netflix-red">{r.PORCENTAJE_AVANCE}%</span>
                            </div>
                          </td>
                          <td className="p-4 text-zinc-500">{new Date(r.FECHA_HORA_INICIO).toLocaleString()}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>

          {/* Formulario de Reporte de Consumo (sp_rep_consumo) */}
          <div className="glass-panel p-6 space-y-6">
            <div>
              <h5 className="font-bold text-white flex items-center gap-2">
                <FileText size={16} className="text-netflix-red" />
                Reporte Consumo (sp_rep_consumo)
              </h5>
              <p className="text-xs text-zinc-400 mt-1">Genera un listado detallado filtrando por usuario y fechas</p>
            </div>

            <form onSubmit={handleRunSpReport} className="space-y-4">
              <div>
                <label className="block text-[10px] font-bold text-zinc-400 uppercase mb-1.5">Usuario Propietario</label>
                <select
                  value={selectedUserId}
                  onChange={(e) => setSelectedUserId(e.target.value)}
                  className="w-full px-3 py-2 bg-zinc-900 border border-zinc-800 rounded-lg text-xs text-zinc-300 outline-none focus:border-netflix-red cursor-pointer"
                >
                  {users.map(u => (
                    <option key={u.ID_USUARIO} value={u.ID_USUARIO}>
                      {u.NOMBRE_COMPLETO || `${u.NOMBRE || ''} ${u.APELLIDO || ''}`.trim() || `Usuario #${u.ID_USUARIO}`}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-bold text-zinc-400 uppercase mb-1.5">Fecha Inicial</label>
                  <input
                    type="date"
                    value={spDateIni}
                    onChange={(e) => setSpDateIni(e.target.value)}
                    className="w-full px-3 py-2 bg-zinc-900 border border-zinc-800 rounded-lg text-xs text-zinc-300 outline-none focus:border-netflix-red cursor-pointer"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-zinc-400 uppercase mb-1.5">Fecha Final</label>
                  <input
                    type="date"
                    value={spDateFin}
                    onChange={(e) => setSpDateFin(e.target.value)}
                    className="w-full px-3 py-2 bg-zinc-900 border border-zinc-800 rounded-lg text-xs text-zinc-300 outline-none focus:border-netflix-red cursor-pointer"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={spLoading}
                className="w-full bg-netflix-red hover:bg-netflix-red/90 text-white text-xs font-bold py-2.5 rounded-lg transition-all glow-btn-red shadow-neon-red"
              >
                {spLoading ? 'Ejecutando SP...' : 'Generar Reporte PL/SQL'}
              </button>
            </form>

            {/* Resultado del SP */}
            {spReportData && (
              <div className="border-t border-zinc-800 pt-4 space-y-3">
                <span className="text-[10px] font-extrabold text-zinc-400 uppercase tracking-widest block">Resultados ({spReportData.length})</span>
                {spReportData.length === 0 ? (
                  <p className="text-xs text-zinc-500 italic">No hay consumos en este rango de fechas.</p>
                ) : (
                  <div className="space-y-2 max-h-48 overflow-y-auto pr-2 text-xs">
                    {spReportData.map(r => (
                      <div key={r.ID_REPRODUCCION} className="p-2.5 bg-zinc-900 border border-zinc-850 rounded-lg space-y-1">
                        <div className="flex justify-between font-bold">
                          <span className="text-white font-bold flex-1 min-w-0 truncate">{r.CONTENIDO}</span>
                          <span className="text-netflix-red shrink-0">{r.MINUTOS} min</span>
                        </div>
                        <div className="flex justify-between text-[10px] text-zinc-400">
                          <span>Perfil: {r.PERFIL} ({r.DISPOSITIVO})</span>
                          <span>{new Date(r.FECHA).toLocaleDateString()}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

        </div>
      ) : activeSubTab === 'ranking' ? (
        <div className="glass-panel p-6 max-w-3xl">
          <h4 className="font-bold text-white mb-6 flex items-center gap-2">
            <BarChart2 size={18} className="text-netflix-red" />
            Ranking de Contenidos Más Reproducidos (V_CONTENIDO_MAS_REPRODUCIDO)
          </h4>
          <div className="space-y-4">
            {rankings.map((r, index) => (
              <div key={r.ID_CONTENIDO} className="flex items-center gap-4 p-4 bg-zinc-900/40 border border-zinc-850 rounded-xl">
                <span className="text-3xl font-black text-zinc-700 w-8 shrink-0 text-center">
                  {index + 1}
                </span>
                <div className="flex-1 min-w-0">
                  <span className="font-bold text-white text-sm block truncate">{r.TITULO}</span>
                  <span className="text-xs text-zinc-400 mt-1 block">Categoría: {r.CATEGORIA}</span>
                </div>
                <div className="text-right shrink-0">
                  <span className="bg-netflix-red/10 border border-netflix-red/20 text-netflix-red text-xs px-3 py-1 rounded-full font-extrabold">
                    {r.TOTAL_REPRODUCCIONES || 0} vistas
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">

          {/* Listado de reseñas detalladas */}
          <div className="lg:col-span-2 space-y-4">
            <h4 className="font-bold text-lg text-white flex items-center gap-2">
              <Star size={18} className="text-amber-400 fill-amber-400" />
              Reseñas y Comentarios de Usuarios
            </h4>
            <div className="space-y-4">
              {ratings.reseñas?.length === 0 ? (
                <p className="text-zinc-500 italic text-center py-10">No hay comentarios en la plataforma.</p>
              ) : (
                ratings.reseñas?.map(item => (
                  <div key={item.ID_CALIFICACION} className="glass-panel p-6 border border-zinc-800 space-y-3">
                    <div className="flex justify-between items-start gap-2">
                      <div>
                        <span className="font-bold text-white text-sm">{item.CONTENIDO}</span>
                        <span className="text-[10px] text-zinc-500 block mt-0.5">Por: {item.NOMBRE_PERFIL} • Fecha: {item.FECHA}</span>
                      </div>
                      <div className="flex items-center text-amber-450 gap-0.5">
                        {[...Array(5)].map((_, i) => (
                          <Star
                            key={i}
                            size={12}
                            className={i < item.ESTRELLAS ? 'text-amber-400 fill-amber-400' : 'text-zinc-600'}
                          />
                        ))}
                      </div>
                    </div>
                    <p className="text-xs text-zinc-300 leading-relaxed italic bg-zinc-900/40 p-3 rounded-lg border border-zinc-850">
                      "{item.RESENA}"
                    </p>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Resumen agregador de estrellas */}
          <div className="glass-panel p-6 space-y-4">
            <h5 className="font-bold text-white text-sm">Resumen Promedio de Estrellas</h5>
            <div className="space-y-3">
              {ratings.resumen?.map(item => (
                <div key={item.ID_CONTENIDO} className="p-3 bg-zinc-900/60 border border-zinc-850 rounded-lg text-xs flex justify-between items-center">
                  <span className="font-bold text-white min-w-0 flex-1 pr-2 break-words">{item.TITULO}</span>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="text-amber-400 font-extrabold flex items-center gap-1">
                      ★ {item.PROMEDIO_ESTRELLAS}
                    </span>
                    <span className="text-zinc-500 text-[10px]">({item.TOTAL_CALIFICACIONES} califs)</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

        </div>
      )}
    </div>
  );
};

export default Reproducciones;
