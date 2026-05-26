const express = require('express');
const router = express.Router();
const dbConfig = require('../config/oracle');
const auth = require('../middleware/auth');
const roles = require('../middleware/roles');

// Acceso para ROL_QF_CONTENIDO y ROL_QF_ADMIN
const contentAuth = [auth, roles(['ROL_QF_CONTENIDO', 'ROL_QF_ADMIN'])];

// @route   GET api/contenido
// @desc    Obtener lista de contenidos con filtros, búsqueda y paginación
// @access  Private (Cualquier rol autenticado puede consultar el catálogo)
router.get('/', auth, async (req, res) => {
  const { search, categoria, clasificacion, es_original, page = 1, limit = 10 } = req.query;
  const offset = (parseInt(page) - 1) * parseInt(limit);
  const maxRow = offset + parseInt(limit);

  try {
    // Query base sin paginación (para la subquery)
    let baseQuery = `SELECT ID_CONTENIDO, TITULO, ANIO_LANZAMIENTO, DURACION_MINUTOS, CLASIFICACION_EDAD, FECHA_AGREGADO, ES_ORIGINAL, CATEGORIA AS NOMBRE_CAT, RESPONSABLE, GENEROS FROM V_CONTENIDO_COMPLETO WHERE 1=1`;
    const binds = {};

    if (search) {
      baseQuery += ` AND UPPER(TITULO) LIKE UPPER(:patron)`;
      binds.patron = `%${search}%`;
    }
    if (categoria) {
      baseQuery += ` AND ID_CONTENIDO IN (SELECT ID_CONTENIDO FROM CONTENIDO WHERE ID_CATEGORIA = :categoria)`;
      binds.categoria = parseInt(categoria);
    }
    if (clasificacion) {
      baseQuery += ` AND CLASIFICACION_EDAD = :clasificacion`;
      binds.clasificacion = clasificacion;
    }
    if (es_original) {
      baseQuery += ` AND ES_ORIGINAL = :es_original`;
      binds.es_original = es_original;
    }

    baseQuery += ` ORDER BY ID_CONTENIDO`;

    // Paginación Oracle 11g con ROWNUM
    const query = `
      SELECT * FROM (
        SELECT inner.*, ROWNUM AS rn FROM (
          ${baseQuery}
        ) inner WHERE ROWNUM <= :maxRow
      ) WHERE rn > :offset
    `;
    binds.maxRow = maxRow;
    binds.offset = offset;

    const result = await dbConfig.execute(query, binds);

    // Obtener total para calcular páginas
    let countQuery = `SELECT COUNT(*) AS TOTAL FROM V_CONTENIDO_COMPLETO WHERE 1=1`;
    const countBinds = {};
    if (search) { countQuery += ` AND UPPER(TITULO) LIKE UPPER(:patron)`; countBinds.patron = `%${search}%`; }
    if (categoria) { countQuery += ` AND ID_CONTENIDO IN (SELECT ID_CONTENIDO FROM CONTENIDO WHERE ID_CATEGORIA = :categoria)`; countBinds.categoria = parseInt(categoria); }
    if (clasificacion) { countQuery += ` AND CLASIFICACION_EDAD = :clasificacion`; countBinds.clasificacion = clasificacion; }
    if (es_original) { countQuery += ` AND ES_ORIGINAL = :es_original`; countBinds.es_original = es_original; }

    const countResult = await dbConfig.execute(countQuery, countBinds);
    const totalRecords = countResult.rows[0]?.TOTAL || countResult.rows[0]?.total || 0;

    res.json({
      data: result.rows,
      page: parseInt(page),
      limit: parseInt(limit),
      total: totalRecords,
      totalPages: Math.ceil(totalRecords / limit)
    });
  } catch (err) {
    console.error('Error obteniendo contenidos:', err.message);
    res.status(500).json({ error: 'Error al recuperar catálogo de contenidos.' });
  }
});

// @route   GET api/contenido/categorias
router.get('/categorias', auth, async (req, res) => {
  try {
    const result = await dbConfig.execute('SELECT ID_CATEGORIA, NOMBRE_CAT, DESCRIPCION FROM CATEGORIAS ORDER BY NOMBRE_CAT');
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: 'Error al obtener categorías.' });
  }
});

// @route   GET api/contenido/generos
router.get('/generos', auth, async (req, res) => {
  try {
    const result = await dbConfig.execute('SELECT ID_GENERO, NOMBRE_GENERO, DESCRIPCION FROM GENEROS ORDER BY NOMBRE_GENERO');
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: 'Error al obtener géneros.' });
  }
});

// @route   GET api/contenido/:id
// @desc    Obtener detalle completo de un contenido
// @access  Private
router.get('/:id', auth, async (req, res) => {
  try {
    const contentRes = await dbConfig.execute(
      `SELECT ID_CONTENIDO, TITULO, ANIO_LANZAMIENTO, DURACION_MINUTOS, CLASIFICACION_EDAD, FECHA_AGREGADO, ES_ORIGINAL, CATEGORIA AS NOMBRE_CAT, RESPONSABLE, GENEROS FROM V_CONTENIDO_COMPLETO WHERE ID_CONTENIDO = :id`,
      { id: parseInt(req.params.id) }
    );

    if (contentRes.rows.length === 0) {
      return res.status(404).json({ error: 'Contenido no encontrado.' });
    }

    // Obtener géneros asociados
    const genRes = await dbConfig.execute(
      `SELECT g.ID_GENERO, g.NOMBRE_GENERO, g.DESCRIPCION FROM CONTENIDO_GENERO cg JOIN GENEROS g ON cg.ID_GENERO = g.ID_GENERO WHERE cg.ID_CONTENIDO = :id`,
      { id: parseInt(req.params.id) }
    );

    // Obtener relaciones asociadas
    const relRes = await dbConfig.execute(
      `SELECT r.ID_CONTENIDO_BASE, r.ID_CONTENIDO_REL, r.TIPO_RELACION, r.DESCRIPCION_RELACION, c.TITULO AS TITULO_REL 
       FROM CONTENIDO_RELACIONADO r 
       JOIN CONTENIDO c ON r.ID_CONTENIDO_REL = c.ID_CONTENIDO 
       WHERE r.ID_CONTENIDO_BASE = :id`,
      { id: parseInt(req.params.id) }
    );

    // Calificaciones promedio
    const scoreRes = await dbConfig.execute(
      `SELECT PROMEDIO_ESTRELLAS, TOTAL_CALIFICACIONES FROM V_CALIFICACIONES_RESUMEN WHERE ID_CONTENIDO = :id`,
      { id: parseInt(req.params.id) }
    );

    res.json({
      ...contentRes.rows[0],
      generos: genRes.rows,
      relaciones: relRes.rows,
      calificacion: scoreRes.rows[0] || { PROMEDIO_ESTRELLAS: 0, TOTAL_CALIFICACIONES: 0 }
    });
  } catch (err) {
    console.error('Error cargando detalle de contenido:', err.message);
    res.status(500).json({ error: 'Error al recuperar detalles del contenido.' });
  }
});

// @route   POST api/contenido
// @desc    Crear un contenido nuevo (con validaciones de triggers)
// @access  Private (Solo Contenido y Admin)
router.post('/', contentAuth, async (req, res) => {
  const { titulo, anio_lanzamiento, duracion_minutos, sinopsis, clasificacion_edad, es_original, id_categoria, id_empleado_resp } = req.body;

  if (!titulo || !anio_lanzamiento || !id_categoria) {
    return res.status(400).json({ error: 'Por favor, ingrese campos obligatorios (titulo, anio_lanzamiento, id_categoria).' });
  }

  // Parse numeric fields and validate
  const anio = parseInt(anio_lanzamiento);
  const duracion = parseInt(duracion_minutos);
  const categoria = parseInt(id_categoria);

  if (isNaN(anio) || isNaN(duracion) || isNaN(categoria)) {
    return res.status(400).json({ error: 'Los campos anio_lanzamiento, duracion_minutos e id_categoria deben ser números válidos.' });
  }

  try {
    const sql = `
      INSERT INTO CONTENIDO (
        ID_CONTENIDO, TITULO, ANIO_LANZAMIENTO, DURACION_MINUTOS, SINOPSIS, 
        CLASIFICACION_EDAD, FECHA_AGREGADO, ES_ORIGINAL, ID_CATEGORIA, 
        ID_EMPLEADO_RESP, POPULARIDAD
      ) VALUES (
        seq_contenido.NEXTVAL, :titulo, :anio_lanzamiento, :duracion_minutos, :sinopsis,
        :clasificacion_edad, SYSDATE, :es_original, :id_categoria,
        :id_empleado_resp, 0
      )
      RETURNING ID_CONTENIDO INTO :id_contenido
    `;

    const binds = {
      titulo,
      anio_lanzamiento: anio,
      duracion_minutos: duracion,
      sinopsis: sinopsis || '',
      clasificacion_edad: clasificacion_edad || 'TP',
      es_original: es_original || 'N',
      id_categoria: categoria,
      id_empleado_resp: id_empleado_resp ? parseInt(id_empleado_resp) : null,
      id_contenido: { dir: oracledb.BIND_OUT, type: oracledb.NUMBER }
    };

    const result = await dbConfig.execute(sql, binds);
    const newId = result.outBinds.id_contenido[0];

    res.status(201).json({
      message: 'Contenido creado exitosamente.',
      id_contenido: newId
    });
  } catch (err) {
    console.error('Error insertando contenido:', err.message);
    res.status(500).json({ error: `Error en base de datos Oracle: ${err.message}` });
  }
});

// @route   PUT api/contenido/:id
// @desc    Actualizar un contenido
// @access  Private (Solo Contenido y Admin)
router.put('/:id', contentAuth, async (req, res) => {
  const { titulo, anio_lanzamiento, duracion_minutos, sinopsis, clasificacion_edad, es_original, id_categoria, id_empleado_resp } = req.body;
  const id_contenido = parseInt(req.params.id);

  // Validación: evitar NaN en campos numéricos obligatorios
  const anio = parseInt(anio_lanzamiento);
  const duracion = parseInt(duracion_minutos);
  const categoria = parseInt(id_categoria);

  if (isNaN(anio) || isNaN(duracion) || isNaN(categoria)) {
    return res.status(400).json({
      error: 'Los campos anio_lanzamiento, duracion_minutos e id_categoria deben ser números válidos.'
    });
  }

  try {
    const sql = `
      UPDATE CONTENIDO SET 
        TITULO = :titulo,
        ANIO_LANZAMIENTO = :anio_lanzamiento,
        DURACION_MINUTOS = :duracion_minutos,
        SINOPSIS = :sinopsis,
        CLASIFICACION_EDAD = :clasificacion_edad,
        ES_ORIGINAL = :es_original,
        ID_CATEGORIA = :id_categoria,
        ID_EMPLEADO_RESP = :id_empleado_resp
      WHERE ID_CONTENIDO = :id_contenido
    `;

    const binds = {
      id_contenido,
      titulo,
      anio_lanzamiento: anio,
      duracion_minutos: duracion,
      sinopsis: sinopsis || '',
      clasificacion_edad: clasificacion_edad || 'TP',
      es_original: es_original || 'N',
      id_categoria: categoria,
      id_empleado_resp: id_empleado_resp ? parseInt(id_empleado_resp) : null
    };

    const result = await dbConfig.execute(sql, binds);
    if (result.rowsAffected === 0) {
      return res.status(404).json({ error: 'Contenido no encontrado para actualizar.' });
    }

    res.json({ message: 'Contenido actualizado correctamente.' });
  } catch (err) {
    res.status(500).json({ error: `Fallo de actualización: ${err.message}` });
  }
});

// @route   DELETE api/contenido/:id
// @desc    Eliminar un contenido y sus cascadas
// @access  Private (Solo Contenido y Admin)
router.delete('/:id', contentAuth, async (req, res) => {
  const id_contenido = parseInt(req.params.id);

  try {
    const result = await dbConfig.execute(
      `DELETE FROM CONTENIDO WHERE ID_CONTENIDO = :id_contenido`,
      { id_contenido }
    );

    if (result.rowsAffected === 0) {
      return res.status(404).json({ error: 'Contenido no encontrado.' });
    }

    res.json({ message: 'Contenido y dependencias asociadas eliminadas correctamente.' });
  } catch (err) {
    res.status(500).json({ error: `Fallo de eliminación: ${err.message}` });
  }
});

// --- SUB-RUTAS: TEMPORADAS ---

// GET temporadas por contenido
router.get('/:id/temporadas', auth, async (req, res) => {
  try {
    const result = await dbConfig.execute(
      `SELECT ID_TEMPORADA, ID_CONTENIDO, NUMERO_TEMP, TITULO_TEMP, ANIO_ESTRENO FROM TEMPORADAS WHERE ID_CONTENIDO = :id ORDER BY NUMERO_TEMP`,
      { id: parseInt(req.params.id) }
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: 'Error al recuperar temporadas.' });
  }
});

// POST agregar temporada
router.post('/:id/temporadas', contentAuth, async (req, res) => {
  const { numero_temp, titulo_temp, anio_estreno } = req.body;
  const id_contenido = parseInt(req.params.id);

  try {
    const sql = `
      INSERT INTO TEMPORADAS (ID_TEMPORADA, ID_CONTENIDO, NUMERO_TEMP, TITULO_TEMP, ANIO_ESTRENO)
      VALUES (seq_temporadas.NEXTVAL, :id_contenido, :numero_temp, :titulo_temp, :anio_estreno)
      RETURNING ID_TEMPORADA INTO :id_temporada
    `;
    const result = await dbConfig.execute(sql, {
      id_contenido,
      numero_temp: parseInt(numero_temp),
      titulo_temp,
      anio_estreno: parseInt(anio_estreno),
      id_temporada: { dir: oracledb.BIND_OUT, type: oracledb.NUMBER }
    });
    res.status(201).json({
      message: 'Temporada agregada con éxito.',
      id_temporada: result.outBinds.id_temporada[0]
    });
  } catch (err) {
    res.status(500).json({ error: `Error: ${err.message}` });
  }
});

// --- SUB-RUTAS: EPISODIOS ---

// GET episodios por temporada
router.get('/temporadas/:idTemp/episodios', auth, async (req, res) => {
  try {
    const result = await dbConfig.execute(
      `SELECT ID_EPISODIO, ID_TEMPORADA, NUMERO_EPISODIO, TITULO_EP, DURACION_MINUTOS, SINOPSIS_EP FROM EPISODIOS WHERE ID_TEMPORADA = :idTemp ORDER BY NUMERO_EPISODIO`,
      { idTemp: parseInt(req.params.idTemp) }
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: 'Error al recuperar episodios.' });
  }
});

// POST agregar episodio
router.post('/temporadas/:idTemp/episodios', contentAuth, async (req, res) => {
  const { numero_episodio, titulo_ep, duracion_minutos, sinopsis_ep } = req.body;
  const id_temporada = parseInt(req.params.idTemp);

  try {
    const sql = `
      INSERT INTO EPISODIOS (ID_EPISODIO, ID_TEMPORADA, NUMERO_EPISODIO, TITULO_EP, DURACION_MINUTOS, SINOPSIS_EP)
      VALUES (seq_episodios.NEXTVAL, :id_temporada, :numero_episodio, :titulo_ep, :duracion_minutos, :sinopsis_ep)
      RETURNING ID_EPISODIO INTO :id_episodio
    `;
    const result = await dbConfig.execute(sql, {
      id_temporada,
      numero_episodio: parseInt(numero_episodio),
      titulo_ep,
      duracion_minutos: parseInt(duracion_minutos),
      sinopsis_ep,
      id_episodio: { dir: oracledb.BIND_OUT, type: oracledb.NUMBER }
    });
    res.status(201).json({
      message: 'Episodio agregado con éxito.',
      id_episodio: result.outBinds.id_episodio[0]
    });
  } catch (err) {
    res.status(500).json({ error: `Error: ${err.message}` });
  }
});

// --- RELACIONES Y GÉNEROS ---

// POST asignar géneros a contenido
router.post('/:id/generos', contentAuth, async (req, res) => {
  const id_contenido = parseInt(req.params.id);
  const { generosIds } = req.body; // Array de IDs de géneros

  try {
    // 1. Limpiar géneros existentes
    await dbConfig.execute(
      `DELETE FROM CONTENIDO_GENERO WHERE ID_CONTENIDO = :id_contenido`,
      { id_contenido }
    );

    // 2. Insertar nuevos géneros
    if (generosIds && Array.isArray(generosIds)) {
      for (const genId of generosIds) {
        await dbConfig.execute(
          `INSERT INTO CONTENIDO_GENERO (ID_CONTENIDO, ID_GENERO) VALUES (:id_contenido, :genId)`,
          { id_contenido, genId: parseInt(genId) }
        );
      }
    }

    res.json({ message: 'Géneros de contenido actualizados correctamente.' });
  } catch (err) {
    res.status(500).json({ error: `Error actualizando géneros: ${err.message}` });
  }
});

// POST relacionar contenidos
router.post('/:id/relacionar', contentAuth, async (req, res) => {
  const id_contenido_base = parseInt(req.params.id);
  const { id_contenido_rel, tipo_relacion, descripcion_relacion } = req.body;

  try {
    await dbConfig.execute(
      `INSERT INTO CONTENIDO_RELACIONADO (ID_CONTENIDO_BASE, ID_CONTENIDO_REL, TIPO_RELACION, DESCRIPCION_RELACION)
       VALUES (:id_contenido_base, :id_contenido_rel, :tipo_relacion, :descripcion_relacion)`,
      {
        id_contenido_base,
        id_contenido_rel: parseInt(id_contenido_rel),
        tipo_relacion,
        descripcion_relacion
      }
    );
    res.json({ message: 'Contenidos relacionados vinculados con éxito.' });
  } catch (err) {
    res.status(500).json({ error: `Error al vincular relación: ${err.message}` });
  }
});

// --- ACTUALIZAR POPULARIDAD (PL/SQL SP) ---

// @route   POST api/contenido/update-popularity
// @desc    Actualizar popularidad de todo el contenido ejecutando sp_act_pop
// @access  Private (Solo Contenido y Admin)
router.post('/update-popularity', contentAuth, async (req, res) => {
  try {
    await dbConfig.execute(`BEGIN sp_act_pop(); END;`);
    res.json({ message: 'Popularidad actualizada correctamente en todo el catálogo.' });
  } catch (err) {
    res.status(500).json({ error: `Fallo al ejecutar SP sp_act_pop: ${err.message}` });
  }
});

// ----------------------------------------------------------
// VISTAS DE SOLO LECTURA (datos enriquecidos)
// ----------------------------------------------------------

// @route   GET api/contenido/vistas/originales
// @desc    Contenido marcado como original QFlix (V_CONTENIDO_ORIGINAL)
// @access  Private (Contenido y Admin)
router.get('/vistas/originales', contentAuth, async (req, res) => {
  try {
    const result = await dbConfig.execute('SELECT * FROM V_CONTENIDO_ORIGINAL');
    res.json(result.rows);
  } catch (err) {
    console.error('Error en vistas/originales:', err.message);
    res.status(500).json({ error: 'Error interno del servidor.' });
  }
});

// @route   GET api/contenido/vistas/infantil
// @desc    Contenido apto para perfiles infantiles (V_CONTENIDO_INFANTIL)
// @access  Private (Contenido y Admin)
router.get('/vistas/infantil', contentAuth, async (req, res) => {
  try {
    const result = await dbConfig.execute('SELECT * FROM V_CONTENIDO_INFANTIL');
    res.json(result.rows);
  } catch (err) {
    console.error('Error en vistas/infantil:', err.message);
    res.status(500).json({ error: 'Error interno del servidor.' });
  }
});

// @route   GET api/contenido/vistas/series-detalle
// @desc    Series con detalle de temporadas y episodios (V_SERIES_DETALLE)
// @access  Private (Contenido y Admin)
router.get('/vistas/series-detalle', contentAuth, async (req, res) => {
  try {
    const result = await dbConfig.execute('SELECT * FROM V_SERIES_DETALLE');
    res.json(result.rows);
  } catch (err) {
    console.error('Error en vistas/series-detalle:', err.message);
    res.status(500).json({ error: 'Error interno del servidor.' });
  }
});

// @route   GET api/contenido/vistas/episodios-por-temporada
// @desc    Episodios agrupados por temporada (V_EPISODIOS_POR_TEMPORADA)
// @access  Private (Contenido y Admin)
router.get('/vistas/episodios-por-temporada', contentAuth, async (req, res) => {
  try {
    const result = await dbConfig.execute('SELECT * FROM V_EPISODIOS_POR_TEMPORADA');
    res.json(result.rows);
  } catch (err) {
    console.error('Error en vistas/episodios-por-temporada:', err.message);
    res.status(500).json({ error: 'Error interno del servidor.' });
  }
});

// @route   GET api/contenido/vistas/relaciones-detalle
// @desc    Relaciones entre contenidos con detalle (V_CONT_RELA_DETALLE)
// @access  Private (Contenido y Admin)
router.get('/vistas/relaciones-detalle', contentAuth, async (req, res) => {
  try {
    const result = await dbConfig.execute('SELECT * FROM V_CONT_RELA_DETALLE');
    res.json(result.rows);
  } catch (err) {
    console.error('Error en vistas/relaciones-detalle:', err.message);
    res.status(500).json({ error: 'Error interno del servidor.' });
  }
});

// ----------------------------------------------------------
// FUNCIÓN: Contenido recomendado para un perfil
// ----------------------------------------------------------

// @route   GET api/contenido/recomendado/:id_perfil
// @desc    Ejecuta fn_cont_recomendado y devuelve el título recomendado
// @access  Private (Contenido y Admin)
router.get('/recomendado/:id_perfil', auth, async (req, res) => {
  const { id_perfil } = req.params;
  const query = `SELECT fn_cont_recomendado(:p_id_perfil) AS recomendacion FROM DUAL`;
  const binds = { p_id_perfil: parseInt(id_perfil) };
  try {
    const result = await dbConfig.execute(query, binds);
    const recomendacion = result.rows[0]?.RECOMENDACION || result.rows[0]?.recomendacion || 'Sin recomendacion disponible';
    res.json({ recomendacion });
  } catch (err) {
    console.error('Error en contenido/recomendado:', err.message);
    res.status(500).json({ error: 'Error interno del servidor.' });
  }
});

// ----------------------------------------------------------
// FAVORITOS CRUD
// ----------------------------------------------------------

// @route   GET api/contenido/favoritos/:id_perfil
// @desc    Obtener favoritos de un perfil
// @access  Private
router.get('/favoritos/:id_perfil', auth, async (req, res) => {
  const { id_perfil } = req.params;
  try {
    const result = await dbConfig.execute(
      `SELECT f.ID_PERFIL, f.ID_CONTENIDO, c.TITULO, cat.NOMBRE_CAT AS categoria
       FROM FAVORITOS f
       JOIN CONTENIDO c ON f.ID_CONTENIDO = c.ID_CONTENIDO
       JOIN CATEGORIAS cat ON c.ID_CATEGORIA = cat.ID_CATEGORIA
       WHERE f.ID_PERFIL = :id_perfil
       ORDER BY c.TITULO`,
      { id_perfil: parseInt(id_perfil) }
    );
    res.json(result.rows);
  } catch (err) {
    console.error('Error obteniendo favoritos:', err.message);
    res.status(500).json({ error: 'Error interno del servidor.' });
  }
});

// @route   POST api/contenido/favoritos
// @desc    Agregar contenido a favoritos de un perfil
// @access  Private
router.post('/favoritos', auth, async (req, res) => {
  const { id_perfil, id_contenido } = req.body;
  if (!id_perfil || !id_contenido) {
    return res.status(400).json({ error: 'id_perfil e id_contenido son obligatorios.' });
  }
  try {
    await dbConfig.execute(
      `INSERT INTO FAVORITOS (ID_PERFIL, ID_CONTENIDO) VALUES (:id_perfil, :id_contenido)`,
      { id_perfil: parseInt(id_perfil), id_contenido: parseInt(id_contenido) }
    );
    res.status(201).json({ message: 'Favorito agregado correctamente.' });
  } catch (err) {
    console.error('Error agregando favorito:', err.message);
    res.status(500).json({ error: 'Error interno del servidor.' });
  }
});

// @route   DELETE api/contenido/favoritos/:id_perfil/:id_contenido
// @desc    Eliminar contenido de favoritos de un perfil
// @access  Private
router.delete('/favoritos/:id_perfil/:id_contenido', auth, async (req, res) => {
  const { id_perfil, id_contenido } = req.params;
  try {
    const result = await dbConfig.execute(
      `DELETE FROM FAVORITOS WHERE ID_PERFIL = :id_perfil AND ID_CONTENIDO = :id_contenido`,
      { id_perfil: parseInt(id_perfil), id_contenido: parseInt(id_contenido) }
    );
    if (result.rowsAffected === 0) {
      return res.status(404).json({ error: 'Favorito no encontrado.' });
    }
    res.json({ message: 'Favorito eliminado correctamente.' });
  } catch (err) {
    console.error('Error eliminando favorito:', err.message);
    res.status(500).json({ error: 'Error interno del servidor.' });
  }
});

module.exports = router;