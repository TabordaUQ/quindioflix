import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { 
  Plus, 
  Search, 
  SlidersHorizontal, 
  Trash2, 
  Edit3, 
  ListPlus, 
  RefreshCw,
  Sparkles,
  Link2,
  Tv,
  ChevronRight,
  FolderPlus,
  PlaySquare
} from 'lucide-react';
import api from '../services/api';

const Contenido = () => {
  const { hasRole } = useAuth();
  const canEdit = hasRole(['ROL_QF_CONTENIDO']);

  // Catálogo y filtros
  const [catalog, setCatalog] = useState([]);
  const [categories, setCategories] = useState([]);
  const [genres, setGenres] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('');
  const [ageFilter, setAgeFilter] = useState('');
  const [origFilter, setOrigFilter] = useState('');
  
  // Paginación
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(false);
  const [popLoading, setPopLoading] = useState(false);

  // Modales
  const [contentModal, setContentModal] = useState({ open: false, isEdit: false, data: null });
  const [seasonsModal, setSeasonsModal] = useState({ open: false, contentId: null, data: [] });
  const [relationModal, setRelationModal] = useState({ open: false, contentId: null, targetId: '', relType: 'Recomendado', desc: '' });
  const [activeTab, setActiveTab] = useState('catalogo'); // 'catalogo', 'categorias', 'generos'

  // Formulario Contenido
  const [formData, setFormData] = useState({
    titulo: '',
    anio_lanzamiento: new Date().getFullYear(),
    duracion_minutos: 90,
    sinopsis: '',
    clasificacion_edad: 'TP',
    es_original: 'N',
    id_categoria: '',
    id_empleado_resp: '',
    generosIds: []
  });

  // Carga inicial
  useEffect(() => {
    fetchMetadata();
  }, []);

  useEffect(() => {
    fetchCatalog();
  }, [search, catFilter, ageFilter, origFilter, page]);

  const fetchMetadata = async () => {
    try {
      const [catsRes, gensRes] = await Promise.all([
        api.get('/contenido/categorias'),
        api.get('/contenido/generos')
      ]);
      setCategories(catsRes.data);
      setGenres(gensRes.data);

      // Si es admin, cargar empleados para asignación
      if (hasRole(['ROL_QF_ADMIN'])) {
        const empRes = await api.get('/empleados');
        setEmployees(empRes.data);
      }
    } catch (err) {
      console.error('Error fetching metadata:', err);
    }
  };

  const fetchCatalog = async () => {
    setLoading(true);
    try {
      const response = await api.get('/contenido', {
        params: {
          search,
          categoria: catFilter,
          clasificacion: ageFilter,
          es_original: origFilter,
          page,
          limit: 6
        }
      });
      setCatalog(response.data.data);
      setTotalPages(response.data.totalPages);
    } catch (err) {
      console.error('Error loading catalog:', err);
    } finally {
      setLoading(false);
    }
  };

  // Crear o Editar Contenido
  const handleOpenContentModal = (isEdit = false, data = null) => {
    if (isEdit && data) {
      // Cargar detalles completos del contenido para obtener géneros asignados
      api.get(`/contenido/${data.ID_CONTENIDO}`).then(res => {
        const fullData = res.data;
        setFormData({
          titulo: fullData.TITULO,
          anio_lanzamiento: fullData.ANIO_LANZAMIENTO,
          duracion_minutos: fullData.DURACION_MINUTOS,
          sinopsis: fullData.SINOPSIS,
          clasificacion_edad: fullData.CLASIFICACION_EDAD,
          es_original: fullData.ES_ORIGINAL,
          id_categoria: fullData.ID_CATEGORIA,
          id_empleado_resp: fullData.ID_EMPLEADO_RESP || '',
          generosIds: fullData.generos.map(g => g.ID_GENERO)
        });
        setContentModal({ open: true, isEdit: true, data: fullData });
      });
    } else {
      setFormData({
        titulo: '',
        anio_lanzamiento: new Date().getFullYear(),
        duracion_minutos: 90,
        sinopsis: '',
        clasificacion_edad: 'TP',
        es_original: 'N',
        id_categoria: categories[0]?.ID_CATEGORIA || '',
        id_empleado_resp: '',
        generosIds: []
      });
      setContentModal({ open: true, isEdit: false, data: null });
    }
  };

  const handleSaveContent = async (e) => {
    e.preventDefault();
    try {
      let contentId;
      if (contentModal.isEdit) {
        contentId = contentModal.data.ID_CONTENIDO;
        await api.put(`/contenido/${contentId}`, formData);
      } else {
        const response = await api.post('/contenido', formData);
        contentId = response.data.id_contenido;
      }

      // Guardar géneros
      await api.post(`/contenido/${contentId}/generos`, { generosIds: formData.generosIds });

      setContentModal({ open: false, isEdit: false, data: null });
      fetchCatalog();
    } catch (err) {
      alert(`Error al guardar contenido: ${err.response?.data?.error || err.message}`);
    }
  };

  // Eliminar contenido
  const handleDeleteContent = async (id) => {
    if (window.confirm('¿Está seguro de eliminar este contenido? Se eliminarán todas las temporadas, episodios y relaciones asociadas.')) {
      try {
        await api.delete(`/contenido/${id}`);
        fetchCatalog();
      } catch (err) {
        alert('Error al eliminar contenido.');
      }
    }
  };

  // Ejecutar sp_act_pop
  const handleUpdatePopularity = async () => {
    setPopLoading(true);
    try {
      const res = await api.post('/contenido/update-popularity');
      alert(res.data.message);
      fetchCatalog();
    } catch (err) {
      alert('Error ejecutando sp_act_pop.');
    } finally {
      setPopLoading(false);
    }
  };

  // Abrir Modal de Temporadas y Episodios
  const handleOpenSeasons = async (contentId) => {
    try {
      const res = await api.get(`/contenido/${contentId}/temporadas`);
      setSeasonsModal({ open: true, contentId, data: res.data });
    } catch (err) {
      console.error('Error al cargar temporadas:', err);
    }
  };

  const handleAddSeason = async () => {
    const num = prompt('Número de la nueva temporada:');
    if (!num) return;
    const title = prompt('Título de la temporada (opcional):');
    const anio = prompt('Año de estreno:', new Date().getFullYear());

    try {
      await api.post(`/contenido/${seasonsModal.contentId}/temporadas`, {
        numero_temp: num,
        titulo_temp: title || `Temporada ${num}`,
        anio_estreno: anio
      });
      // Recargar temporadas
      handleOpenSeasons(seasonsModal.contentId);
    } catch (err) {
      alert('Fallo al agregar temporada.');
    }
  };

  const handleAddEpisode = async (seasonId) => {
    const num = prompt('Número del episodio:');
    if (!num) return;
    const title = prompt('Título del episodio:');
    const dur = prompt('Duración en minutos:', 45);
    const sinop = prompt('Sinopsis corta:');

    try {
      await api.post(`/contenido/temporadas/${seasonId}/episodios`, {
        numero_episodio: num,
        titulo_ep: title || `Episodio ${num}`,
        duracion_minutos: dur,
        sinopsis_ep: sinop || ''
      });
      alert('Episodio agregado correctamente.');
    } catch (err) {
      alert('Fallo al agregar episodio.');
    }
  };

  // Vincular relación
  const handleOpenRelation = (contentId) => {
    setRelationModal({ open: true, contentId, targetId: '', relType: 'Recomendado', desc: '' });
  };

  const handleSaveRelation = async (e) => {
    e.preventDefault();
    if (!relationModal.targetId) return;

    try {
      await api.post(`/contenido/${relationModal.contentId}/relacionar`, {
        id_contenido_rel: relationModal.targetId,
        tipo_relacion: relationModal.relType,
        descripcion_relacion: relationModal.desc
      });
      setRelationModal({ open: false, contentId: null, targetId: '', relType: 'Recomendado', desc: '' });
      alert('Relación establecida.');
    } catch (err) {
      alert(`Error al relacionar contenidos: ${err.response?.data?.error || err.message}`);
    }
  };

  // Alternar géneros en multiselect
  const handleToggleGenre = (genreId) => {
    const ids = [...formData.generosIds];
    const idx = ids.indexOf(genreId);
    if (idx === -1) {
      ids.push(genreId);
    } else {
      ids.splice(idx, 1);
    }
    setFormData({ ...formData, generosIds: ids });
  };

  return (
    <div className="space-y-8">
      {/* Cabecera y acciones */}
      <div className="flex flex-col md:flex-row gap-4 items-start md:items-center justify-between">
        {/* Pestañas secundarias de administración */}
        <div className="flex gap-2 bg-zinc-900 border border-zinc-800 p-1.5 rounded-xl text-sm font-semibold">
          <button 
            onClick={() => setActiveTab('catalogo')}
            className={`px-4 py-2 rounded-lg transition-all ${activeTab === 'catalogo' ? 'bg-netflix-red text-white' : 'text-zinc-400 hover:text-white'}`}
          >
            Catálogo
          </button>
          <button 
            onClick={() => setActiveTab('categorias')}
            className={`px-4 py-2 rounded-lg transition-all ${activeTab === 'categorias' ? 'bg-netflix-red text-white' : 'text-zinc-400 hover:text-white'}`}
          >
            Categorías
          </button>
          <button 
            onClick={() => setActiveTab('generos')}
            className={`px-4 py-2 rounded-lg transition-all ${activeTab === 'generos' ? 'bg-netflix-red text-white' : 'text-zinc-400 hover:text-white'}`}
          >
            Géneros
          </button>
        </div>

        {/* Botones de acción del catálogo */}
        {activeTab === 'catalogo' && (
          <div className="flex flex-wrap gap-3">
            <button
              onClick={handleUpdatePopularity}
              disabled={popLoading}
              className="flex items-center gap-2 bg-zinc-900 border border-zinc-800 px-4 py-2.5 rounded-xl hover:bg-zinc-800 font-semibold text-sm transition-all"
            >
              <RefreshCw size={16} className={popLoading ? 'animate-spin text-netflix-red' : 'text-white'} />
              <span>{popLoading ? 'Procesando SP...' : 'Actualizar Popularidad (SP)'}</span>
            </button>

            {canEdit && (
              <button
                onClick={() => handleOpenContentModal(false)}
                className="flex items-center gap-2 bg-netflix-red px-5 py-2.5 rounded-xl font-bold text-sm glow-btn-red text-white transition-all shadow-neon-red"
              >
                <Plus size={16} />
                <span>Agregar Contenido</span>
              </button>
            )}
          </div>
        )}
      </div>

      {activeTab === 'catalogo' ? (
        <>
          {/* Controles de Búsqueda y Filtro */}
          <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
            <div className="md:col-span-2 relative">
              <Search className="absolute left-4 top-3.5 text-zinc-500" size={18} />
              <input
                type="text"
                placeholder="Buscar contenido por título..."
                value={search}
                onChange={(e) => { setSearch(e.target.value); setPage(1); }}
                className="w-full pl-12 pr-4 py-3 bg-zinc-900 border border-zinc-800 rounded-xl text-sm focus:border-netflix-red outline-none transition-colors"
              />
            </div>
            
            <div>
              <select
                value={catFilter}
                onChange={(e) => { setCatFilter(e.target.value); setPage(1); }}
                className="w-full px-4 py-3 bg-zinc-900 border border-zinc-800 rounded-xl text-sm text-zinc-300 outline-none focus:border-netflix-red cursor-pointer transition-colors"
              >
                <option value="">Todas las Categorías</option>
                {categories.map(c => (
                  <option key={c.ID_CATEGORIA} value={c.ID_CATEGORIA}>{c.NOMBRE_CAT}</option>
                ))}
              </select>
            </div>

            <div>
              <select
                value={ageFilter}
                onChange={(e) => { setAgeFilter(e.target.value); setPage(1); }}
                className="w-full px-4 py-3 bg-zinc-900 border border-zinc-800 rounded-xl text-sm text-zinc-300 outline-none focus:border-netflix-red cursor-pointer transition-colors"
              >
                <option value="">Clasificación (Todas)</option>
                <option value="TP">TP (Todo Público)</option>
                <option value="+7">+7 Años</option>
                <option value="+13">+13 Años</option>
                <option value="+18">+18 Años</option>
              </select>
            </div>

            <div>
              <select
                value={origFilter}
                onChange={(e) => { setOrigFilter(e.target.value); setPage(1); }}
                className="w-full px-4 py-3 bg-zinc-900 border border-zinc-800 rounded-xl text-sm text-zinc-300 outline-none focus:border-netflix-red cursor-pointer transition-colors"
              >
                <option value="">Producciones (Todas)</option>
                <option value="S">Solo Originales</option>
                <option value="N">Solo Adquiridos</option>
              </select>
            </div>
          </div>

          {/* Catálogo en Grilla */}
          {loading ? (
            <div className="flex items-center justify-center h-48">
              <div className="animate-spin rounded-full h-10 w-10 border-t-2 border-b-2 border-netflix-red"></div>
            </div>
          ) : catalog.length === 0 ? (
            <div className="text-center py-20 border border-dashed border-zinc-800 rounded-2xl text-zinc-500">
              No se encontraron contenidos para los filtros seleccionados.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {catalog.map(c => {
                const isOriginal = c.ES_ORIGINAL === 'S' || c.es_original === 'S';
                return (
                  <div key={c.ID_CONTENIDO} className="glass-panel overflow-hidden border border-zinc-800/80 hover:border-zinc-700/80 transition-all duration-300 flex flex-col justify-between group">
                    <div className="p-6 space-y-4">
                      {/* Cabecera de la tarjeta */}
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h5 className="font-extrabold text-white group-hover:text-netflix-red transition-colors text-lg leading-tight">
                            {c.TITULO || c.titulo}
                          </h5>
                          <span className="text-[11px] font-semibold text-zinc-400 uppercase tracking-wider block mt-1">
                            {c.NOMBRE_CAT || c.nombre_cat} • {c.ANIO_LANZAMIENTO || c.anio_lanzamiento} • {c.DURACION_MINUTOS || c.duracion_minutos} min
                          </span>
                        </div>
                        {isOriginal && (
                          <span className="bg-netflix-red/10 border border-netflix-red/30 text-netflix-red text-[9px] px-2 py-0.5 rounded font-extrabold uppercase tracking-widest flex items-center gap-1">
                            <Sparkles size={8} /> Original
                          </span>
                        )}
                      </div>

                      {/* Sinopsis */}
                      <p className="text-xs text-zinc-400 line-clamp-3 leading-relaxed">
                        {c.SINOPSIS || c.sinopsis}
                      </p>

                      {/* Géneros */}
                      <div className="flex flex-wrap gap-1">
                        {c.GENEROS?.split(', ').map(g => (
                          <span key={g} className="bg-zinc-800 text-zinc-300 text-[10px] px-2.5 py-0.5 rounded-full font-medium">
                            {g}
                          </span>
                        ))}
                      </div>

                      {/* Info adicional */}
                      <div className="flex items-center justify-between text-xs pt-2 border-t border-zinc-800 text-zinc-500">
                        <span>Clasificación: <strong className="text-zinc-300 font-semibold">{c.CLASIFICACION_EDAD}</strong></span>
                        <span className="flex items-center gap-1">
                          Popularidad: <strong className="text-amber-400 font-bold">{c.POPULARIDAD || 0}%</strong>
                        </span>
                      </div>
                    </div>

                    {/* Botones de acción */}
                    {canEdit && (
                      <div className="bg-zinc-900/50 border-t border-zinc-800 px-6 py-4 flex items-center justify-between gap-3 text-xs">
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => handleOpenContentModal(true, c)}
                            className="p-2 bg-zinc-800 hover:bg-zinc-700 rounded-lg text-zinc-300 hover:text-white transition-colors"
                            title="Editar detalles"
                          >
                            <Edit3 size={14} />
                          </button>
                          <button
                            onClick={() => handleDeleteContent(c.ID_CONTENIDO)}
                            className="p-2 bg-zinc-850 hover:bg-netflix-red/20 rounded-lg text-zinc-400 hover:text-netflix-red transition-colors"
                            title="Eliminar contenido"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>

                        <div className="flex items-center gap-2 font-semibold">
                          <button
                            onClick={() => handleOpenRelation(c.ID_CONTENIDO)}
                            className="flex items-center gap-1.5 px-3 py-1.5 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 hover:text-white rounded-lg transition-colors"
                          >
                            <Link2 size={12} />
                            <span>Relacionar</span>
                          </button>
                          
                          {(c.NOMBRE_CAT === 'Series' || c.nombre_cat === 'Series') && (
                            <button
                              onClick={() => handleOpenSeasons(c.ID_CONTENIDO)}
                              className="flex items-center gap-1.5 px-3 py-1.5 bg-netflix-red/10 border border-netflix-red/20 text-netflix-red hover:bg-netflix-red hover:text-white rounded-lg transition-all"
                            >
                              <Tv size={12} />
                              <span>Episodios</span>
                            </button>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* Controles de Paginación */}
          {totalPages > 1 && (
            <div className="flex justify-center items-center gap-2 mt-8">
              <button
                disabled={page === 1}
                onClick={() => setPage(p => Math.max(p - 1, 1))}
                className="px-4 py-2 bg-zinc-950 hover:bg-zinc-900 border border-zinc-800 disabled:opacity-40 text-xs font-semibold rounded-lg transition-colors"
              >
                Anterior
              </button>
              <span className="text-xs text-zinc-400">Página {page} de {totalPages}</span>
              <button
                disabled={page === totalPages}
                onClick={() => setPage(p => Math.min(p + 1, totalPages))}
                className="px-4 py-2 bg-zinc-950 hover:bg-zinc-900 border border-zinc-800 disabled:opacity-40 text-xs font-semibold rounded-lg transition-colors"
              >
                Siguiente
              </button>
            </div>
          )}
        </>
      ) : activeTab === 'categorias' ? (
        <div className="glass-panel p-6 max-w-xl">
          <h4 className="font-bold text-white mb-4">Categorías Disponibles</h4>
          <div className="space-y-2">
            {categories.map(c => (
              <div key={c.ID_CATEGORIA} className="p-4 bg-zinc-900 border border-zinc-850 rounded-xl flex items-center justify-between">
                <div>
                  <span className="font-bold text-white block text-sm">{c.NOMBRE_CAT}</span>
                  <span className="text-xs text-zinc-400 mt-0.5 block">{c.DESCRIPCION}</span>
                </div>
                <span className="text-xs bg-zinc-850 text-zinc-300 border border-zinc-800 px-3 py-1 rounded-full">ID: {c.ID_CATEGORIA}</span>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="glass-panel p-6 max-w-xl">
          <h4 className="font-bold text-white mb-4">Géneros Disponibles</h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {genres.map(g => (
              <div key={g.ID_GENERO} className="p-4 bg-zinc-900 border border-zinc-850 rounded-xl flex flex-col justify-between">
                <div>
                  <span className="font-bold text-white text-sm">{g.NOMBRE_GENERO}</span>
                  <p className="text-[11px] text-zinc-400 mt-1 leading-relaxed">{g.DESCRIPCION}</p>
                </div>
                <span className="text-[9px] bg-zinc-850 text-zinc-300 border border-zinc-800 px-2 py-0.5 rounded self-start mt-2">ID: {g.ID_GENERO}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* MODAL 1: Crear o Editar Contenido */}
      {contentModal.open && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-fade-in">
          <div className="bg-zinc-950 border border-zinc-800 rounded-2xl w-full max-w-2xl overflow-hidden shadow-2xl">
            <div className="p-6 border-b border-zinc-800 flex justify-between items-center bg-zinc-900/40">
              <h4 className="font-bold text-lg text-white">
                {contentModal.isEdit ? `Editar detalles: ${contentModal.data?.TITULO}` : 'Agregar Contenido al Catálogo'}
              </h4>
              <button 
                onClick={() => setContentModal({ open: false, isEdit: false, data: null })}
                className="text-zinc-500 hover:text-white"
              >
                ✕
              </button>
            </div>
            
            <form onSubmit={handleSaveContent} className="p-6 space-y-4 max-h-[70vh] overflow-y-auto">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-zinc-400 mb-2 uppercase">Título del Contenido</label>
                  <input
                    type="text"
                    required
                    value={formData.titulo}
                    onChange={(e) => setFormData({ ...formData, titulo: e.target.value })}
                    className="w-full px-4 py-2.5 bg-zinc-900 border border-zinc-800 rounded-xl text-sm outline-none focus:border-netflix-red text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-400 mb-2 uppercase">Año de Lanzamiento</label>
                  <input
                    type="number"
                    required
                    value={formData.anio_lanzamiento}
                    onChange={(e) => setFormData({ ...formData, anio_lanzamiento: e.target.value })}
                    className="w-full px-4 py-2.5 bg-zinc-900 border border-zinc-800 rounded-xl text-sm outline-none focus:border-netflix-red text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-zinc-400 mb-2 uppercase">Duración (Minutos)</label>
                  <input
                    type="number"
                    required
                    value={formData.duracion_minutos}
                    onChange={(e) => setFormData({ ...formData, duracion_minutos: e.target.value })}
                    className="w-full px-4 py-2.5 bg-zinc-900 border border-zinc-800 rounded-xl text-sm outline-none focus:border-netflix-red text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-400 mb-2 uppercase">Clasificación de Edad</label>
                  <select
                    value={formData.clasificacion_edad}
                    onChange={(e) => setFormData({ ...formData, clasificacion_edad: e.target.value })}
                    className="w-full px-4 py-2.5 bg-zinc-900 border border-zinc-800 rounded-xl text-sm text-zinc-300 outline-none focus:border-netflix-red"
                  >
                    <option value="TP">TP (Todo Público)</option>
                    <option value="+7">+7 Años</option>
                    <option value="+13">+13 Años</option>
                    <option value="+18">+18 Años</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-zinc-400 mb-2 uppercase">Categoría</label>
                  <select
                    value={formData.id_categoria}
                    onChange={(e) => setFormData({ ...formData, id_categoria: e.target.value })}
                    className="w-full px-4 py-2.5 bg-zinc-900 border border-zinc-800 rounded-xl text-sm text-zinc-300 outline-none focus:border-netflix-red"
                  >
                    {categories.map(c => (
                      <option key={c.ID_CATEGORIA} value={c.ID_CATEGORIA}>{c.NOMBRE_CAT}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-400 mb-2 uppercase">Producción Original</label>
                  <div className="flex gap-4 mt-2">
                    <label className="flex items-center gap-2 cursor-pointer text-sm">
                      <input
                        type="radio"
                        name="es_original"
                        value="S"
                        checked={formData.es_original === 'S'}
                        onChange={() => setFormData({ ...formData, es_original: 'S' })}
                        className="text-netflix-red focus:ring-netflix-red"
                      />
                      <span>Original QuindioFlix (Sí)</span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer text-sm">
                      <input
                        type="radio"
                        name="es_original"
                        value="N"
                        checked={formData.es_original === 'N'}
                        onChange={() => setFormData({ ...formData, es_original: 'N' })}
                        className="text-netflix-red focus:ring-netflix-red"
                      />
                      <span>Adquirido (No)</span>
                    </label>
                  </div>
                </div>
              </div>

              {/* Asignación de empleado (Solo para ROL_QF_ADMIN) */}
              {hasRole(['ROL_QF_ADMIN']) && (
                <div>
                  <label className="block text-xs font-semibold text-zinc-400 mb-2 uppercase">Empleado Responsable (Curador)</label>
                  <select
                    value={formData.id_empleado_resp}
                    onChange={(e) => setFormData({ ...formData, id_empleado_resp: e.target.value })}
                    className="w-full px-4 py-2.5 bg-zinc-900 border border-zinc-800 rounded-xl text-sm text-zinc-300 outline-none focus:border-netflix-red"
                  >
                    <option value="">Sin empleado asignado</option>
                    {employees.filter(e => e.CARGO.toLowerCase().includes('curador') || e.CARGO.toLowerCase().includes('director')).map(emp => (
                      <option key={emp.ID_EMPLOYEE || emp.ID_EMPLEADO} value={emp.ID_EMPLOYEE || emp.ID_EMPLEADO}>
                        {emp.NOMBRE} {emp.APELLIDO} ({emp.CARGO})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-zinc-400 mb-2 uppercase">Sinopsis del Contenido</label>
                <textarea
                  rows="3"
                  value={formData.sinopsis}
                  onChange={(e) => setFormData({ ...formData, sinopsis: e.target.value })}
                  className="w-full px-4 py-2.5 bg-zinc-900 border border-zinc-800 rounded-xl text-sm outline-none focus:border-netflix-red text-white"
                ></textarea>
              </div>

              {/* Géneros Multiselect */}
              <div>
                <label className="block text-xs font-semibold text-zinc-400 mb-2 uppercase">Géneros Asociados</label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 bg-zinc-900/40 p-4 border border-zinc-800 rounded-xl max-h-40 overflow-y-auto">
                  {genres.map(g => {
                    const isChecked = formData.generosIds.includes(g.ID_GENERO);
                    return (
                      <div 
                        key={g.ID_GENERO} 
                        onClick={() => handleToggleGenre(g.ID_GENERO)}
                        className={`flex items-center gap-2 px-3 py-2 border rounded-lg text-xs font-semibold cursor-pointer transition-all ${
                          isChecked 
                            ? 'bg-netflix-red/10 border-netflix-red/30 text-netflix-red' 
                            : 'bg-zinc-900 border-zinc-850 hover:bg-zinc-800 hover:border-zinc-700 text-zinc-400'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => {}} // Manejado por onClick del div
                          className="rounded text-netflix-red focus:ring-netflix-red h-3.5 w-3.5 border-zinc-700"
                        />
                        <span>{g.NOMBRE_GENERO}</span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Botones de acción */}
              <div className="flex justify-end gap-3 pt-4 border-t border-zinc-800">
                <button
                  type="button"
                  onClick={() => setContentModal({ open: false, isEdit: false, data: null })}
                  className="px-5 py-2.5 bg-zinc-900 hover:bg-zinc-855 text-zinc-400 hover:text-white rounded-xl text-sm font-semibold transition-colors"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 bg-netflix-red text-white font-bold rounded-xl text-sm glow-btn-red shadow-neon-red transition-all"
                >
                  {contentModal.isEdit ? 'Guardar Cambios' : 'Agregar a Catálogo'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: Gestión de Temporadas y Episodios */}
      {seasonsModal.open && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 z-40 animate-fade-in">
          <div className="bg-zinc-950 border border-zinc-800 rounded-2xl w-full max-w-2xl overflow-hidden shadow-2xl flex flex-col">
            <div className="p-6 border-b border-zinc-800 flex justify-between items-center bg-zinc-900/40">
              <div>
                <h4 className="font-bold text-lg text-white">Administrar Temporadas y Episodios</h4>
                <p className="text-xs text-zinc-400 mt-1">Inserta temporadas y episodios usando seq_temporadas y seq_episodios</p>
              </div>
              <button 
                onClick={() => setSeasonsModal({ open: false, contentId: null, data: [] })}
                className="text-zinc-500 hover:text-white"
              >
                ✕
              </button>
            </div>

            <div className="p-6 space-y-4 overflow-y-auto max-h-[60vh] flex-grow">
              <div className="flex justify-between items-center mb-2">
                <span className="text-xs font-semibold text-zinc-400 uppercase">Temporadas Creadas</span>
                <button
                  onClick={handleAddSeason}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-zinc-900 hover:bg-zinc-800 text-zinc-300 text-xs font-bold rounded-lg border border-zinc-800 transition-colors"
                >
                  <Plus size={12} />
                  <span>Agregar Temporada</span>
                </button>
              </div>

              {seasonsModal.data.length === 0 ? (
                <div className="text-center py-12 border border-dashed border-zinc-800 rounded-xl text-zinc-500 text-sm">
                  Esta serie no tiene temporadas configuradas todavía.
                </div>
              ) : (
                <div className="space-y-4">
                  {seasonsModal.data.map(t => (
                    <SeasonAccordion 
                      key={t.ID_TEMPORADA} 
                      season={t} 
                      onAddEpisode={handleAddEpisode} 
                    />
                  ))}
                </div>
              )}
            </div>

            <div className="p-6 border-t border-zinc-800 flex justify-end">
              <button
                onClick={() => setSeasonsModal({ open: false, contentId: null, data: [] })}
                className="px-6 py-2.5 bg-zinc-900 text-zinc-400 hover:text-white rounded-xl text-sm font-semibold transition-colors"
              >
                Cerrar Panel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 3: Vincular Relación de Contenidos */}
      {relationModal.open && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-fade-in">
          <div className="bg-zinc-950 border border-zinc-800 rounded-2xl w-full max-w-md overflow-hidden shadow-2xl">
            <div className="p-6 border-b border-zinc-800 flex justify-between items-center bg-zinc-900/40">
              <h4 className="font-bold text-lg text-white">Vincular Contenidos Relacionados</h4>
              <button 
                onClick={() => setRelationModal({ open: false, contentId: null, targetId: '', relType: 'Recomendado', desc: '' })}
                className="text-zinc-500 hover:text-white"
              >
                ✕
              </button>
            </div>
            
            <form onSubmit={handleSaveRelation} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-zinc-400 mb-2 uppercase">Seleccionar Contenido Vinculado</label>
                <select
                  required
                  value={relationModal.targetId}
                  onChange={(e) => setRelationModal({ ...relationModal, targetId: e.target.value })}
                  className="w-full px-4 py-2.5 bg-zinc-900 border border-zinc-800 rounded-xl text-sm text-zinc-300 outline-none focus:border-netflix-red"
                >
                  <option value="">-- Seleccione Contenido --</option>
                  {catalog
                    .filter(c => c.ID_CONTENIDO !== relationModal.contentId)
                    .map(c => (
                      <option key={c.ID_CONTENIDO} value={c.ID_CONTENIDO}>{c.TITULO}</option>
                    ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-400 mb-2 uppercase">Tipo de Relación</label>
                <select
                  value={relationModal.relType}
                  onChange={(e) => setRelationModal({ ...relationModal, relType: e.target.value })}
                  className="w-full px-4 py-2.5 bg-zinc-900 border border-zinc-800 rounded-xl text-sm text-zinc-300 outline-none focus:border-netflix-red"
                >
                  <option value="Recomendado">Recomendado</option>
                  <option value="Precuela">Precuela</option>
                  <option value="Secuela">Secuela</option>
                  <option value="Spin-off">Spin-off</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-400 mb-2 uppercase">Descripción de la Relación</label>
                <textarea
                  rows="2"
                  value={relationModal.desc}
                  onChange={(e) => setRelationModal({ ...relationModal, desc: e.target.value })}
                  className="w-full px-4 py-2.5 bg-zinc-900 border border-zinc-800 rounded-xl text-sm outline-none focus:border-netflix-red text-white"
                  placeholder="Ej: Recomendado si te gustó la trama de intriga..."
                ></textarea>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-zinc-800">
                <button
                  type="button"
                  onClick={() => setRelationModal({ open: false, contentId: null, targetId: '', relType: 'Recomendado', desc: '' })}
                  className="px-5 py-2.5 bg-zinc-900 text-zinc-400 hover:text-white rounded-xl text-sm font-semibold transition-colors"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 bg-netflix-red text-white font-bold rounded-xl text-sm glow-btn-red shadow-neon-red transition-all"
                >
                  Crear Vínculo
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};

// Componente acordeón para renderizar temporadas y cargar episodios dinámicamente
const SeasonAccordion = ({ season, onAddEpisode }) => {
  const [expanded, setExpanded] = useState(false);
  const [episodes, setEpisodes] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (expanded) {
      loadEpisodes();
    }
  }, [expanded]);

  const loadEpisodes = async () => {
    setLoading(true);
    try {
      const res = await api.get(`/contenido/temporadas/${season.ID_TEMPORADA}/episodios`);
      setEpisodes(res.data);
    } catch (err) {
      console.error('Error cargando episodios:', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="border border-zinc-850 rounded-xl overflow-hidden bg-zinc-900/35">
      {/* Cabecera del Acordeón */}
      <div 
        onClick={() => setExpanded(!expanded)}
        className="p-4 flex items-center justify-between cursor-pointer hover:bg-zinc-900/60 transition-colors"
      >
        <div>
          <span className="font-bold text-white text-sm">
            {season.TITULO_TEMP || `Temporada ${season.NUMERO_TEMP}`}
          </span>
          <span className="text-xs text-zinc-400 ml-3 uppercase font-medium tracking-wide">
            Estreno: {season.ANIO_ESTRENO}
          </span>
        </div>
        <ChevronRight size={16} className={`text-zinc-400 transition-transform duration-300 ${expanded ? 'rotate-90 text-netflix-red' : ''}`} />
      </div>

      {/* Contenido expandido */}
      {expanded && (
        <div className="p-4 border-t border-zinc-850 bg-zinc-950/40 space-y-4">
          <div className="flex justify-between items-center border-b border-zinc-900 pb-2">
            <span className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider">Episodios</span>
            <button
              onClick={() => onAddEpisode(season.ID_TEMPORADA)}
              className="flex items-center gap-1 px-2.5 py-1 bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-[11px] text-zinc-300 hover:text-white rounded font-bold transition-all"
            >
              <FolderPlus size={10} />
              <span>Agregar Episodio</span>
            </button>
          </div>

          {loading ? (
            <div className="flex items-center justify-center py-4">
              <div className="animate-spin rounded-full h-5 w-5 border-t border-b border-netflix-red"></div>
            </div>
          ) : episodes.length === 0 ? (
            <p className="text-xs text-zinc-500 italic text-center py-2">No hay episodios cargados para esta temporada.</p>
          ) : (
            <div className="space-y-3">
              {episodes.map(ep => (
                <div key={ep.ID_EPISODIO} className="flex gap-3 p-3 bg-zinc-900/60 border border-zinc-900 rounded-lg">
                  <div className="bg-netflix-red/10 border border-netflix-red/20 text-netflix-red text-xs px-2 py-1 h-7 rounded font-bold flex items-center justify-center shrink-0">
                    Ep {ep.NUMERO_EPISODIO}
                  </div>
                  <div>
                    <span className="text-xs font-bold text-white block">
                      {ep.TITULO_EP} <span className="text-zinc-500 font-normal">({ep.DURACION_MINUTOS} min)</span>
                    </span>
                    <p className="text-[10px] text-zinc-400 mt-1 leading-relaxed">{ep.SINOPSIS_EP}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default Contenido;
