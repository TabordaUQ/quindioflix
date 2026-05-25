// Base de datos simulada en memoria para QuindioFlix
// Imita el comportamiento de Oracle DB, incluyendo vistas, SPs, triggers y secuencias.

const bcrypt = require('bcryptjs');

let db = {
  NIVELES_CALIDAD: [],
  PLANES: [],
  DEPARTAMENTOS: [],
  EMPLEADOS: [],
  CATEGORIAS: [],
  GENEROS: [],
  CONTENIDO: [],
  CONTENIDO_GENERO: [],
  CONTENIDO_RELACIONADO: [],
  TEMPORADAS: [],
  EPISODIOS: [],
  USUARIOS: [],
  PERFILES: [],
  REPRODUCCIONES: [],
  CALIFICACIONES: [],
  FAVORITOS: [],
  REPORTES_CONTENIDO: [],
  PAGOS: [],
  CAMBIOS_PLAN: []
};

// Secuencias (contadores autoincrementales)
let seqs = {
  seq_planes: 5,
  seq_departamentos: 4,
  seq_empleados: 7,
  seq_categorias: 4,
  seq_generos: 7,
  seq_contenido: 6,
  seq_temporadas: 6,
  seq_episodios: 15,
  seq_usuarios: 5,
  seq_perfiles: 10,
  seq_reproducciones: 8,
  seq_calificaciones: 6,
  seq_reportes: 4,
  seq_pagos: 6,
  seq_cambios_plan: 3
};

function getNextVal(seqName) {
  if (!seqs[seqName]) {
    seqs[seqName] = 1;
  }
  const val = seqs[seqName];
  seqs[seqName]++;
  return val;
}

// Inicializar datos iniciales realistas para simular la base de datos de producción
async function initializeMockData() {
  console.log('[MockDB] Inicializando datos semilla...');

  // Niveles Calidad
  db.NIVELES_CALIDAD = [
    { CALIDAD_VIDEO: 'SD', MAX_PANTALLAS: 1, MAX_PERFILES: 1 },
    { CALIDAD_VIDEO: 'HD', MAX_PANTALLAS: 2, MAX_PERFILES: 2 },
    { CALIDAD_VIDEO: 'FHD', MAX_PANTALLAS: 4, MAX_PERFILES: 4 },
    { CALIDAD_VIDEO: 'UHD', MAX_PANTALLAS: 4, MAX_PERFILES: 5 }
  ];

  // Planes
  db.PLANES = [
    { ID_PLAN: 1, NOMBRE_PLAN: 'Básico', PRECIO_MENSUAL: 15000, CALIDAD_VIDEO: 'SD' },
    { ID_PLAN: 2, NOMBRE_PLAN: 'Estándar', PRECIO_MENSUAL: 25000, CALIDAD_VIDEO: 'HD' },
    { ID_PLAN: 3, NOMBRE_PLAN: 'Premium', PRECIO_MENSUAL: 35000, CALIDAD_VIDEO: 'FHD' },
    { ID_PLAN: 4, NOMBRE_PLAN: 'QuindioPlus', PRECIO_MENSUAL: 45000, CALIDAD_VIDEO: 'UHD' }
  ];

  // Departamentos
  db.DEPARTAMENTOS = [
    { ID_DEPARTAMENTO: 1, NOMBRE_DEPTO: 'Contenido y Adquisiciones', ID_JEFE: 3 },
    { ID_DEPARTAMENTO: 2, NOMBRE_DEPTO: 'Soporte y Moderación', ID_JEFE: 4 },
    { ID_DEPARTAMENTO: 3, NOMBRE_DEPTO: 'Dirección y Finanzas', ID_JEFE: 1 }
  ];

  // Empleados
  db.EMPLEADOS = [
    { ID_EMPLEADO: 1, NOMBRE: 'Juan', APELLIDO: 'Pérez', EMAIL_EMPLEADO: 'juan.perez@quindioflix.com', CARGO: 'Gerente General', ID_DEPARTAMENTO: 3, ID_SUPERVISOR: null, FECHA_INGRESO: new Date('2022-01-10'), SALARIO: 8500000 },
    { ID_EMPLEADO: 2, NOMBRE: 'María', APELLIDO: 'Gómez', EMAIL_EMPLEADO: 'maria.gomez@quindioflix.com', CARGO: 'Analista Financiera', ID_DEPARTAMENTO: 3, ID_SUPERVISOR: 1, FECHA_INGRESO: new Date('2023-04-15'), SALARIO: 4500000 },
    { ID_EMPLEADO: 3, NOMBRE: 'Carlos', APELLIDO: 'Restrepo', EMAIL_EMPLEADO: 'carlos.restrepo@quindioflix.com', CARGO: 'Director de Contenido', ID_DEPARTAMENTO: 1, ID_SUPERVISOR: 1, FECHA_INGRESO: new Date('2022-02-01'), SALARIO: 6000000 },
    { ID_EMPLEADO: 4, NOMBRE: 'Sandra', APELLIDO: 'López', EMAIL_EMPLEADO: 'sandra.lopez@quindioflix.com', CARGO: 'Jefe de Soporte', ID_DEPARTAMENTO: 2, ID_SUPERVISOR: 1, FECHA_INGRESO: new Date('2022-06-20'), SALARIO: 5000000 },
    { ID_EMPLEADO: 5, NOMBRE: 'Andrés', APELLIDO: 'Castro', EMAIL_EMPLEADO: 'andres.castro@quindioflix.com', CARGO: 'Curador de Contenido', ID_DEPARTAMENTO: 1, ID_SUPERVISOR: 3, FECHA_INGRESO: new Date('2023-09-01'), SALARIO: 3200000 },
    { ID_EMPLEADO: 6, NOMBRE: 'Laura', APELLIDO: 'Jaramillo', EMAIL_EMPLEADO: 'laura.jaramillo@quindioflix.com', CARGO: 'Moderadora de Contenido', ID_DEPARTAMENTO: 2, ID_SUPERVISOR: 4, FECHA_INGRESO: new Date('2023-11-10'), SALARIO: 2800000 }
  ];

  // Categorías
  db.CATEGORIAS = [
    { ID_CATEGORIA: 1, NOMBRE_CAT: 'Series', DESCRIPCION: 'Series de televisión con múltiples episodios y temporadas' },
    { ID_CATEGORIA: 2, NOMBRE_CAT: 'Películas', DESCRIPCION: 'Películas de largometraje de todos los géneros' },
    { ID_CATEGORIA: 3, NOMBRE_CAT: 'Documentales', DESCRIPCION: 'Documentales educativos e informativos' }
  ];

  // Géneros
  db.GENEROS = [
    { ID_GENERO: 1, NOMBRE_GENERO: 'Acción', DESCRIPCION: 'Películas y series llenas de adrenalina' },
    { ID_GENERO: 2, NOMBRE_GENERO: 'Comedia', DESCRIPCION: 'Humor, risas y diversión para todos' },
    { ID_GENERO: 3, NOMBRE_GENERO: 'Drama', DESCRIPCION: 'Historias conmovedoras con profundidad emocional' },
    { ID_GENERO: 4, NOMBRE_GENERO: 'Terror', DESCRIPCION: 'Suspenso, miedo y emociones fuertes' },
    { ID_GENERO: 5, NOMBRE_GENERO: 'Ciencia Ficción', DESCRIPCION: 'Futurismo, espacio y tecnología imaginaria' },
    { ID_GENERO: 6, NOMBRE_GENERO: 'Infantil', DESCRIPCION: 'Apropiado para niños y familias' }
  ];

  // Contenido
  db.CONTENIDO = [
    { ID_CONTENIDO: 1, TITULO: 'Café con Aroma de Quindío', ANIO_LANZAMIENTO: 2024, DURACION_MINUTOS: 45, SINOPSIS: 'Una serie original grabada en los hermosos cafetales del Quindío sobre amor e intriga cafetera.', CLASIFICACION_EDAD: 'TP', FECHA_AGREGADO: new Date('2024-01-01'), ES_ORIGINAL: 'S', ID_CATEGORIA: 1, ID_EMPLEADO_RESP: 5, POPULARIDAD: 95 },
    { ID_CONTENIDO: 2, TITULO: 'El Secreto del Pócora', ANIO_LANZAMIENTO: 2023, DURACION_MINUTOS: 120, SINOPSIS: 'Un intrépido arqueólogo busca un tesoro escondido en la cordillera central de Colombia.', CLASIFICACION_EDAD: '+13', FECHA_AGREGADO: new Date('2023-06-15'), ES_ORIGINAL: 'N', ID_CATEGORIA: 2, ID_EMPLEADO_RESP: 5, POPULARIDAD: 78 },
    { ID_CONTENIDO: 3, TITULO: 'Yipao Salvaje', ANIO_LANZAMIENTO: 2025, DURACION_MINUTOS: 60, SINOPSIS: 'Serie documental que explora la cultura de los yipaos en el Eje Cafetero y su impacto histórico.', CLASIFICACION_EDAD: 'TP', FECHA_AGREGADO: new Date('2025-02-10'), ES_ORIGINAL: 'S', ID_CATEGORIA: 3, ID_EMPLEADO_RESP: 3, POPULARIDAD: 88 },
    { ID_CONTENIDO: 4, TITULO: 'Sombras en la Niebla', ANIO_LANZAMIENTO: 2024, DURACION_MINUTOS: 105, SINOPSIS: 'Un thriller psicológico de terror que ocurre en un hotel abandonado en Salento.', CLASIFICACION_EDAD: '+18', FECHA_AGREGADO: new Date('2024-10-31'), ES_ORIGINAL: 'S', ID_CATEGORIA: 2, ID_EMPLEADO_RESP: 5, POPULARIDAD: 65 },
    { ID_CONTENIDO: 5, TITULO: 'Las Aventuras de Frailejoncito', ANIO_LANZAMIENTO: 2025, DURACION_MINUTOS: 12, SINOPSIS: 'Serie animada infantil sobre un pequeño frailejón que enseña a cuidar el agua del páramo.', CLASIFICACION_EDAD: 'TP', FECHA_AGREGADO: new Date('2025-01-15'), ES_ORIGINAL: 'S', ID_CATEGORIA: 1, ID_EMPLEADO_RESP: 5, POPULARIDAD: 92 }
  ];

  // Contenido Género
  db.CONTENIDO_GENERO = [
    { ID_CONTENIDO: 1, ID_GENERO: 3 }, // Café... -> Drama
    { ID_CONTENIDO: 2, ID_GENERO: 1 }, // El Secreto... -> Acción
    { ID_CONTENIDO: 2, ID_GENERO: 5 }, // El Secreto... -> Ciencia Ficción
    { ID_CONTENIDO: 3, ID_GENERO: 3 }, // Yipao... -> Drama (Cultural)
    { ID_CONTENIDO: 4, ID_GENERO: 4 }, // Sombras... -> Terror
    { ID_CONTENIDO: 5, ID_GENERO: 6 }  // Frailejoncito -> Infantil
  ];

  // Contenido Relacionado
  db.CONTENIDO_RELACIONADO = [
    { ID_CONTENIDO_BASE: 1, ID_CONTENIDO_REL: 3, TIPO_RELACION: 'Recomendado', DESCRIPCION_RELACION: 'Ambos muestran cultura e identidad cafetera del Quindío.' },
    { ID_CONTENIDO_BASE: 4, ID_CONTENIDO_REL: 2, TIPO_RELACION: 'Secuela', DESCRIPCION_RELACION: 'Del mismo director de misterio y aventura.' }
  ];

  // Temporadas
  db.TEMPORADAS = [
    { ID_TEMPORADA: 1, ID_CONTENIDO: 1, NUMERO_TEMP: 1, TITULO_TEMP: 'La Cosecha del Amor', ANIO_ESTRENO: 2024 },
    { ID_TEMPORADA: 2, ID_CONTENIDO: 1, NUMERO_TEMP: 2, TITULO_TEMP: 'Granos de Venganza', ANIO_ESTRENO: 2025 },
    { ID_TEMPORADA: 3, ID_CONTENIDO: 5, NUMERO_TEMP: 1, TITULO_TEMP: 'El Nacimiento en el Páramo', ANIO_ESTRENO: 2025 }
  ];

  // Episodios
  db.EPISODIOS = [
    // Café Temp 1
    { ID_EPISODIO: 1, ID_TEMPORADA: 1, NUMERO_EPISODIO: 1, TITULO_EP: 'El aroma de un primer encuentro', DURACION_MINUTOS: 45, SINOPSIS_EP: 'Gaviota conoce a Sebastián en las tierras de la hacienda Casablanca.' },
    { ID_EPISODIO: 2, ID_TEMPORADA: 1, NUMERO_EPISODIO: 2, TITULO_EP: 'La helada inesperada', DURACION_MINUTOS: 43, SINOPSIS_EP: 'Una helada pone en riesgo la cosecha y los planes familiares.' },
    // Café Temp 2
    { ID_EPISODIO: 3, ID_TEMPORADA: 2, NUMERO_EPISODIO: 1, TITULO_EP: 'El regreso a Armenia', DURACION_MINUTOS: 48, SINOPSIS_EP: 'Sebastián regresa de Europa para enfrentar los secretos de la familia.' },
    { ID_EPISODIO: 4, ID_TEMPORADA: 2, NUMERO_EPISODIO: 2, TITULO_EP: 'La gran cata', DURACION_MINUTOS: 46, SINOPSIS_EP: 'Se organiza la cata departamental y los celos profesionales estallan.' },
    // Frailejoncito Temp 1
    { ID_EPISODIO: 5, ID_TEMPORADA: 3, NUMERO_EPISODIO: 1, TITULO_EP: 'Hola, soy Ernesto', DURACION_MINUTOS: 12, SINOPSIS_EP: 'Ernesto enseña a sus amigos cómo produce agua limpia cada mañana.' },
    { ID_EPISODIO: 6, ID_TEMPORADA: 3, NUMERO_EPISODIO: 2, TITULO_EP: 'El peligro del plástico', DURACION_MINUTOS: 11, SINOPSIS_EP: 'Una botella de plástico olvidada interrumpe el paso del río.' }
  ];

  // Usuarios
  db.USUARIOS = [
    { ID_USUARIO: 1, NOMBRE: 'Mateo', APELLIDO: 'Giraldo', EMAIL: 'mateo@gmail.com', TELEFONO: '3157894512', FECHA_NACIMIENTO: new Date('1995-08-20'), CIUDAD_RESIDENCIA: 'Armenia', ID_PLAN: 3, ESTADO_CUENTA: 'ACTIVO', FECHA_REGISTRO: new Date('2024-02-15'), ID_REFERIDOR: null },
    { ID_USUARIO: 2, NOMBRE: 'Valentina', APELLIDO: 'Osorio', EMAIL: 'valen@gmail.com', TELEFONO: '3206541298', FECHA_NACIMIENTO: new Date('2000-03-12'), CIUDAD_RESIDENCIA: 'Calarcá', ID_PLAN: 4, ESTADO_CUENTA: 'ACTIVO', FECHA_REGISTRO: new Date('2024-05-10'), ID_REFERIDOR: 1 },
    { ID_USUARIO: 3, NOMBRE: 'Juan José', APELLIDO: 'Montoya', EMAIL: 'juanjo@gmail.com', TELEFONO: '3007894561', FECHA_NACIMIENTO: new Date('1988-11-05'), CIUDAD_RESIDENCIA: 'Circasia', ID_PLAN: 2, ESTADO_CUENTA: 'SUSPENDIDO', FECHA_REGISTRO: new Date('2023-10-01'), ID_REFERIDOR: null },
    { ID_USUARIO: 4, NOMBRE: 'Lucía', APELLIDO: 'Ferreira', EMAIL: 'lucia@gmail.com', TELEFONO: '3104561234', FECHA_NACIMIENTO: new Date('1992-05-24'), CIUDAD_RESIDENCIA: 'Armenia', ID_PLAN: 1, ESTADO_CUENTA: 'ACTIVO', FECHA_REGISTRO: new Date('2025-01-20'), ID_REFERIDOR: 2 }
  ];

  // Perfiles
  db.PERFILES = [
    { ID_PERFIL: 1, ID_USUARIO: 1, NOMBRE_PERFIL: 'Mateo', TIPO_PERFIL: 'Adulto', AVATAR: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=150&q=80', ES_DEFAULT: 'S' },
    { ID_PERFIL: 2, ID_USUARIO: 1, NOMBRE_PERFIL: 'Mateo Kids', TIPO_PERFIL: 'Niño', AVATAR: 'https://images.unsplash.com/photo-1607990283143-e81e7a2c93ab?auto=format&fit=crop&w=150&q=80', ES_DEFAULT: 'N' },
    { ID_PERFIL: 3, ID_USUARIO: 2, NOMBRE_PERFIL: 'Vale', TIPO_PERFIL: 'Adulto', AVATAR: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=150&q=80', ES_DEFAULT: 'S' },
    { ID_PERFIL: 4, ID_USUARIO: 2, NOMBRE_PERFIL: 'Mamá', TIPO_PERFIL: 'Adulto', AVATAR: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=150&q=80', ES_DEFAULT: 'N' },
    { ID_PERFIL: 5, ID_USUARIO: 3, NOMBRE_PERFIL: 'JuanJo', TIPO_PERFIL: 'Adulto', AVATAR: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=150&q=80', ES_DEFAULT: 'S' },
    { ID_PERFIL: 6, ID_USUARIO: 4, NOMBRE_PERFIL: 'Lu', TIPO_PERFIL: 'Adulto', AVATAR: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?auto=format&fit=crop&w=150&q=80', ES_DEFAULT: 'S' }
  ];

  // Reproducciones
  db.REPRODUCCIONES = [
    { ID_REPRODUCCION: 1, ID_PERFIL: 1, ID_CONTENIDO: 1, ID_EPISODIO: 1, FECHA_HORA_INICIO: new Date('2026-05-20T19:30:00'), FECHA_HORA_FIN: new Date('2026-05-20T20:15:00'), PORCENTAJE_AVANCE: 100, DISPOSITIVO: 'Smart TV' },
    { ID_REPRODUCCION: 2, ID_PERFIL: 1, ID_CONTENIDO: 1, ID_EPISODIO: 2, FECHA_HORA_INICIO: new Date('2026-05-20T20:16:00'), FECHA_HORA_FIN: new Date('2026-05-20T20:45:00'), PORCENTAJE_AVANCE: 60, DISPOSITIVO: 'Smart TV' },
    { ID_REPRODUCCION: 3, ID_PERFIL: 3, ID_CONTENIDO: 3, ID_EPISODIO: null, FECHA_HORA_INICIO: new Date('2026-05-21T15:00:00'), FECHA_HORA_FIN: new Date('2026-05-21T16:00:00'), PORCENTAJE_AVANCE: 100, DISPOSITIVO: 'Mobile' },
    { ID_REPRODUCCION: 4, ID_PERFIL: 2, ID_CONTENIDO: 5, ID_EPISODIO: 5, FECHA_HORA_INICIO: new Date('2026-05-22T08:10:00'), FECHA_HORA_FIN: new Date('2026-05-22T08:22:00'), PORCENTAJE_AVANCE: 100, DISPOSITIVO: 'Tablet' },
    { ID_REPRODUCCION: 5, ID_PERFIL: 6, ID_CONTENIDO: 2, ID_EPISODIO: null, FECHA_HORA_INICIO: new Date('2026-05-23T21:00:00'), FECHA_HORA_FIN: new Date('2026-05-23T23:00:00'), PORCENTAJE_AVANCE: 100, DISPOSITIVO: 'Computer' },
    { ID_REPRODUCCION: 6, ID_PERFIL: 3, ID_CONTENIDO: 1, ID_EPISODIO: 1, FECHA_HORA_INICIO: new Date('2026-05-24T18:00:00'), FECHA_HORA_FIN: new Date('2026-05-24T18:25:00'), PORCENTAJE_AVANCE: 55, DISPOSITIVO: 'Smart TV' },
    { ID_REPRODUCCION: 7, ID_PERFIL: 5, ID_CONTENIDO: 4, ID_EPISODIO: null, FECHA_HORA_INICIO: new Date('2026-05-24T23:00:00'), FECHA_HORA_FIN: new Date('2026-05-24T23:15:00'), PORCENTAJE_AVANCE: 15, DISPOSITIVO: 'Computer' }
  ];

  // Calificaciones
  db.CALIFICACIONES = [
    { ID_CALIFICACION: 1, ID_PERFIL: 1, ID_CONTENIDO: 1, ESTRELLAS: 5, RESENA: 'Excelente producción local, los paisajes son espectaculares y la música te atrapa.', FECHA_CALIFICACION: new Date('2026-05-20') },
    { ID_CALIFICACION: 2, ID_PERFIL: 3, ID_CONTENIDO: 3, ESTRELLAS: 4, RESENA: 'Gran documental sobre nuestra historia cultural. Muy recomendado.', FECHA_CALIFICACION: new Date('2026-05-21') },
    { ID_CALIFICACION: 3, ID_PERFIL: 2, ID_CONTENIDO: 5, ESTRELLAS: 5, RESENA: 'A mis hijos les fascina Ernesto el Frailejón y nos enseña a todos.', FECHA_CALIFICACION: new Date('2026-05-22') },
    { ID_CALIFICACION: 4, ID_PERFIL: 6, ID_CONTENIDO: 2, ESTRELLAS: 3, RESENA: 'Es entretenida, buenas escenas de acción pero un guion predecible.', FECHA_CALIFICACION: new Date('2026-05-23') }
  ];

  // Favoritos
  db.FAVORITOS = [
    { ID_PERFIL: 1, ID_CONTENIDO: 1, FECHA_AGREGADO: new Date('2026-05-20') },
    { ID_PERFIL: 1, ID_CONTENIDO: 3, FECHA_AGREGADO: new Date('2026-05-21') },
    { ID_PERFIL: 3, ID_CONTENIDO: 1, FECHA_AGREGADO: new Date('2026-05-18') },
    { ID_PERFIL: 6, ID_CONTENIDO: 5, FECHA_AGREGADO: new Date('2026-05-24') }
  ];

  // Reportes
  db.REPORTES_CONTENIDO = [
    { ID_REPORTE: 1, ID_PERFIL: 1, ID_CONTENIDO: 4, ID_MODERADOR: null, MOTIVO: 'Imágenes violentas sin advertencia de edad', ESTADO_REPORTE: 'PENDIENTE', FECHA_REPORTE: new Date('2026-05-21T10:00:00'), FECHA_RESOLUCION: null, OBSERVACION_MOD: null },
    { ID_REPORTE: 2, ID_PERFIL: 3, ID_CONTENIDO: 1, ID_MODERADOR: 6, MOTIVO: 'Fallo de audio en los últimos 5 minutos', ESTADO_REPORTE: 'EN_REVISION', FECHA_REPORTE: new Date('2026-05-23T14:30:00'), FECHA_RESOLUCION: null, OBSERVACION_MOD: 'Revisando archivo fuente con el departamento de contenido.' },
    { ID_REPORTE: 3, ID_PERFIL: 6, ID_CONTENIDO: 2, ID_MODERADOR: 6, MOTIVO: 'Subtítulos desincronizados', ESTADO_REPORTE: 'RESUELTO', FECHA_REPORTE: new Date('2026-05-24T09:15:00'), FECHA_RESOLUCION: new Date('2026-05-24T16:00:00'), OBSERVACION_MOD: 'Subtítulos corregidos y resubidos.' }
  ];

  // Pagos
  db.PAGOS = [
    // Mayo 2026
    { ID_PAGO: 1, ID_USUARIO: 1, ID_PLAN: 3, MONTO: 31500, METODO_PAGO: 'Tarjeta de Crédito', ESTADO_PAGO: 'EXITOSO', FECHA_PAGO: new Date('2026-05-15'), PERIODO_INICIO: new Date('2026-05-15'), PERIODO_FIN: new Date('2026-06-15'), DESCUENTO_PCT: 10 }, // 10% por referir
    { ID_PAGO: 2, ID_USUARIO: 2, ID_PLAN: 4, MONTO: 45000, METODO_PAGO: 'PSE', ESTADO_PAGO: 'EXITOSO', FECHA_PAGO: new Date('2026-05-10'), PERIODO_INICIO: new Date('2026-05-10'), PERIODO_FIN: new Date('2026-06-10'), DESCUENTO_PCT: 0 },
    { ID_PAGO: 3, ID_USUARIO: 3, ID_PLAN: 2, MONTO: 25000, METODO_PAGO: 'Tarjeta de Crédito', ESTADO_PAGO: 'FALLIDO', FECHA_PAGO: new Date('2026-05-01'), PERIODO_INICIO: new Date('2026-05-01'), PERIODO_FIN: new Date('2026-06-01'), DESCUENTO_PCT: 0 },
    { ID_PAGO: 4, ID_USUARIO: 4, ID_PLAN: 1, MONTO: 15000, METODO_PAGO: 'Nequi', ESTADO_PAGO: 'EXITOSO', FECHA_PAGO: new Date('2026-05-20'), PERIODO_INICIO: new Date('2026-05-20'), PERIODO_FIN: new Date('2026-06-20'), DESCUENTO_PCT: 0 },
    // Pagos pendientes / problemáticos
    { ID_PAGO: 5, ID_USUARIO: 3, ID_PLAN: 2, MONTO: 25000, METODO_PAGO: 'Tarjeta de Crédito', ESTADO_PAGO: 'PENDIENTE', FECHA_PAGO: new Date('2026-05-22'), PERIODO_INICIO: new Date('2026-05-01'), PERIODO_FIN: new Date('2026-06-01'), DESCUENTO_PCT: 0 }
  ];

  // Cambios de Plan
  db.CAMBIOS_PLAN = [
    { ID_CAMBIO: 1, ID_USUARIO: 1, ID_PLAN_ANTERIOR: 2, ID_PLAN_NUEVO: 3, FECHA_CAMBIO: new Date('2026-04-15'), OBSERVACION: 'Usuario solicitó mejora para reproducir en FHD.' },
    { ID_CAMBIO: 2, ID_USUARIO: 4, ID_PLAN_ANTERIOR: null, ID_PLAN_NUEVO: 1, FECHA_CAMBIO: new Date('2025-01-20'), OBSERVACION: 'Plan inicial asignado al registrarse.' }
  ];
}

// SIMULADOR DE CONSULTAS SQL / VISTAS / PROCEDIMIENTOS ALMACENADOS
async function executeSimulatedQuery(sql, binds = {}, options = {}) {
  const query = sql.trim().replace(/\s+/g, ' ');
  const queryUpper = query.toUpperCase();

  // --- VISTAS ---

  // V_PLANES_COMPLETO
  if (queryUpper.includes('V_PLANES_COMPLETO')) {
    const data = db.PLANES.map(p => {
      const cal = db.NIVELES_CALIDAD.find(nc => nc.CALIDAD_VIDEO === p.CALIDAD_VIDEO);
      return {
        ID_PLAN: p.ID_PLAN,
        NOMBRE_PLAN: p.NOMBRE_PLAN,
        PRECIO_MENSUAL: p.PRECIO_MENSUAL,
        CALIDAD_VIDEO: p.CALIDAD_VIDEO,
        MAX_PANTALLAS: cal ? cal.MAX_PANTALLAS : 0,
        MAX_PERFILES: cal ? cal.MAX_PERFILES : 0
      };
    });
    return { rows: data };
  }

  // V_ESTADO_SUSCRIPCION
  if (queryUpper.includes('V_ESTADO_SUSCRIPCION')) {
    const data = db.USUARIOS.map(u => {
      const pagosUser = db.PAGOS.filter(p => p.ID_USUARIO === u.ID_USUARIO && p.ESTADO_PAGO === 'EXITOSO');
      const ultimoPago = pagosUser.length > 0 ? new Date(Math.max(...pagosUser.map(p => p.FECHA_PAGO.getTime()))) : null;
      let fechaVencimiento = null;
      if (ultimoPago) {
        fechaVencimiento = new Date(ultimoPago);
        fechaVencimiento.setMonth(fechaVencimiento.getMonth() + 1);
      }
      
      const hoy = new Date();
      let estadoSuscripcion = 'VENCIDO';
      if (u.ESTADO_CUENTA === 'SUSPENDIDO') {
        estadoSuscripcion = 'SUSPENDIDO';
      } else if (fechaVencimiento && fechaVencimiento > hoy) {
        estadoSuscripcion = 'ACTIVO';
      }

      const plan = db.PLANES.find(p => p.ID_PLAN === u.ID_PLAN);

      return {
        ID_USUARIO: u.ID_USUARIO,
        NOMBRE_COMPLETO: `${u.NOMBRE} ${u.APELLIDO}`,
        EMAIL: u.EMAIL,
        ID_PLAN: u.ID_PLAN,
        NOMBRE_PLAN: plan ? plan.NOMBRE_PLAN : '',
        PRECIO_MENSUAL: plan ? plan.PRECIO_MENSUAL : 0,
        ESTADO_CUENTA: u.ESTADO_CUENTA,
        FECHA_REGISTRO: u.FECHA_REGISTRO,
        FECHA_ULTIMO_PAGO: ultimoPago,
        FECHA_VENCIMIENTO: fechaVencimiento,
        ESTADO_SUSCRIPCION: estadoSuscripcion
      };
    });
    return { rows: data };
  }

  // V_CONTENIDO_COMPLETO
  if (queryUpper.includes('V_CONTENIDO_COMPLETO')) {
    let data = db.CONTENIDO.map(c => {
      const cat = db.CATEGORIAS.find(cat => cat.ID_CATEGORIA === c.ID_CATEGORIA);
      const emp = db.EMPLEADOS.find(e => e.ID_EMPLEADO === c.ID_EMPLEADO_RESP);
      const genIds = db.CONTENIDO_GENERO.filter(cg => cg.ID_CONTENIDO === c.ID_CONTENIDO).map(cg => cg.ID_GENERO);
      const genNombres = db.GENEROS.filter(g => genIds.includes(g.ID_GENERO)).map(g => g.NOMBRE_GENERO).join(', ');

      return {
        ID_CONTENIDO: c.ID_CONTENIDO,
        TITULO: c.TITULO,
        ANIO_LANZAMIENTO: c.ANIO_LANZAMIENTO,
        DURACION_MINUTOS: c.DURACION_MINUTOS,
        CLASIFICACION_EDAD: c.CLASIFICACION_EDAD,
        FECHA_AGREGADO: c.FECHA_AGREGADO,
        ES_ORIGINAL: c.ES_ORIGINAL,
        CATEGORIA: cat ? cat.NOMBRE_CAT : '',
        RESPONSABLE: emp ? `${emp.NOMBRE} ${emp.APELLIDO}` : '',
        GENEROS: genNombres
      };
    });
    
    // Aplicar filtros dinámicos (simulación básica)
    if (binds.categoria) {
      data = data.filter(c => c.ID_CATEGORIA == binds.categoria);
    }
    if (binds.clasificacion) {
      data = data.filter(c => c.CLASIFICACION_EDAD === binds.clasificacion);
    }
    if (binds.es_original) {
      data = data.filter(c => c.ES_ORIGINAL === binds.es_original);
    }
    if (binds.patron) {
      const p = binds.patron.toString().toLowerCase().replace(/%/g, '');
      data = data.filter(c => c.TITULO.toLowerCase().includes(p));
    }

    return { rows: data };
  }

  // V_CONTENIDO_ORIGINAL
  if (queryUpper.includes('V_CONTENIDO_ORIGINAL')) {
    const all = await executeSimulatedQuery('SELECT * FROM V_CONTENIDO_COMPLETO', binds, options);
    return { rows: all.rows.filter(c => c.ES_ORIGINAL === 'S') };
  }

  // V_CONTENIDO_INFANTIL
  if (queryUpper.includes('V_CONTENIDO_INFANTIL')) {
    const all = await executeSimulatedQuery('SELECT * FROM V_CONTENIDO_COMPLETO', binds, options);
    return { rows: all.rows.filter(c => ['TP', '+7', '+13'].includes(c.CLASIFICACION_EDAD)) };
  }

  // V_CALIFICACIONES_RESUMEN
  if (queryUpper.includes('V_CALIFICACIONES_RESUMEN')) {
    const data = db.CONTENIDO.map(c => {
      const califs = db.CALIFICACIONES.filter(cal => cal.ID_CONTENIDO === c.ID_CONTENIDO);
      const avg = califs.length > 0 ? califs.reduce((sum, cal) => sum + cal.ESTRELLAS, 0) / califs.length : 0;
      const min = califs.length > 0 ? Math.min(...califs.map(cal => cal.ESTRELLAS)) : 0;
      const max = califs.length > 0 ? Math.max(...califs.map(cal => cal.ESTRELLAS)) : 0;
      const resenas = califs.filter(cal => cal.RESENA).length;
      const cat = db.CATEGORIAS.find(cat => cat.ID_CATEGORIA === c.ID_CATEGORIA);
      return {
        ID_CONTENIDO: c.ID_CONTENIDO,
        TITULO: c.TITULO,
        CATEGORIA: cat ? cat.NOMBRE_CAT : '',
        TOTAL_CALIFICACIONES: califs.length,
        PROMEDIO_ESTRELLAS: Math.round(avg * 10) / 10,
        MIN_ESTRELLAS: min,
        MAX_ESTRELLAS: max,
        TOTAL_RESENAS: resenas
      };
    });
    return { rows: data };
  }

  // V_SERIES_DETALLE
  if (queryUpper.includes('V_SERIES_DETALLE')) {
    const data = db.EPISODIOS.map(ep => {
      const temp = db.TEMPORADAS.find(t => t.ID_TEMPORADA === ep.ID_TEMPORADA);
      const cont = temp ? db.CONTENIDO.find(c => c.ID_CONTENIDO === temp.ID_CONTENIDO) : null;
      return {
        ID_CONTENIDO: cont ? cont.ID_CONTENIDO : null,
        SERIE: cont ? cont.TITULO : '',
        CLASIFICACION_EDAD: cont ? cont.CLASIFICACION_EDAD : '',
        ID_TEMPORADA: temp ? temp.ID_TEMPORADA : null,
        NUMERO_TEMP: temp ? temp.NUMERO_TEMP : null,
        TITULO_TEMP: temp ? temp.TITULO_TEMP : '',
        ANIO_ESTRENO: temp ? temp.ANIO_ESTRENO : null,
        ID_EPISODIO: ep.ID_EPISODIO,
        NUMERO_EPISODIO: ep.NUMERO_EPISODIO,
        TITULO_EP: ep.TITULO_EP,
        DURACION_EP_MIN: ep.DURACION_MINUTOS
      };
    });
    return { rows: data };
  }

  // V_EPISODIOS_POR_TEMPORADA
  if (queryUpper.includes('V_EPISODIOS_POR_TEMPORADA')) {
    const data = db.TEMPORADAS.map(t => {
      const eps = db.EPISODIOS.filter(ep => ep.ID_TEMPORADA === t.ID_TEMPORADA);
      const totalDuracion = eps.reduce((sum, ep) => sum + ep.DURACION_MINUTOS, 0);
      const cont = db.CONTENIDO.find(c => c.ID_CONTENIDO === t.ID_CONTENIDO);
      return {
        ID_CONTENIDO: t.ID_CONTENIDO,
        SERIE: cont ? cont.TITULO : '',
        ID_TEMPORADA: t.ID_TEMPORADA,
        NUMERO_TEMP: t.NUMERO_TEMP,
        TITULO_TEMP: t.TITULO_TEMP,
        ANIO_ESTRENO: t.ANIO_ESTRENO,
        TOTAL_EPISODIOS: eps.length,
        DURACION_TOTAL_MIN: totalDuracion
      };
    });
    return { rows: data };
  }

  // V_CONT_RELA_DETALLE
  if (queryUpper.includes('V_CONT_RELA_DETALLE')) {
    const data = db.CONTENIDO_RELACIONADO.map(r => {
      const cBase = db.CONTENIDO.find(c => c.ID_CONTENIDO === r.ID_CONTENIDO_BASE);
      const cRel = db.CONTENIDO.find(c => c.ID_CONTENIDO === r.ID_CONTENIDO_REL);
      const catBase = cBase ? db.CATEGORIAS.find(cat => cat.ID_CATEGORIA === cBase.ID_CATEGORIA) : null;
      const catRel = cRel ? db.CATEGORIAS.find(cat => cat.ID_CATEGORIA === cRel.ID_CATEGORIA) : null;
      return {
        ID_BASE: r.ID_CONTENIDO_BASE,
        TITULO_BASE: cBase ? cBase.TITULO : '',
        CATEGORIA_BASE: catBase ? catBase.NOMBRE_CAT : '',
        TIPO_RELACION: r.TIPO_RELACION,
        DESCRIPCION_RELACION: r.DESCRIPCION_RELACION,
        ID_RELACIONADO: r.ID_CONTENIDO_REL,
        TITULO_RELACIONADO: cRel ? cRel.TITULO : '',
        CATEGORIA_RELACIONADO: catRel ? catRel.NOMBRE_CAT : ''
      };
    });
    return { rows: data };
  }

  // V_USUARIOS_CON_PLAN
  if (queryUpper.includes('V_USUARIOS_CON_PLAN')) {
    const subs = await executeSimulatedQuery('SELECT * FROM V_ESTADO_SUSCRIPCION');
    const data = db.USUARIOS.map(u => {
      const p = db.PLANES.find(pl => pl.ID_PLAN === u.ID_PLAN);
      const sub = subs.rows.find(s => s.ID_USUARIO === u.ID_USUARIO);
      const ref = u.ID_REFERIDOR ? db.USUARIOS.find(user => user.ID_USUARIO === u.ID_REFERIDOR) : null;
      return {
        ID_USUARIO: u.ID_USUARIO,
        NOMBRE_COMPLETO: `${u.NOMBRE} ${u.APELLIDO}`,
        EMAIL: u.EMAIL,
        CIUDAD_RESIDENCIA: u.CIUDAD_RESIDENCIA,
        NOMBRE_PLAN: p ? p.NOMBRE_PLAN : '',
        PRECIO_MENSUAL: p ? p.PRECIO_MENSUAL : 0,
        ESTADO_CUENTA: u.ESTADO_CUENTA,
        FECHA_REGISTRO: u.FECHA_REGISTRO,
        FECHA_ULTIMO_PAGO: sub ? sub.FECHA_ULTIMO_PAGO : null,
        FECHA_VENCIMIENTO: sub ? sub.FECHA_VENCIMIENTO : null,
        ESTADO_SUSCRIPCION: sub ? sub.ESTADO_SUSCRIPCION : 'VENCIDO',
        REFERIDOR: ref ? `${ref.NOMBRE} ${ref.APELLIDO}` : null
      };
    });
    return { rows: data };
  }

  // V_USUARIOS_ACTIVOS
  if (queryUpper.includes('V_USUARIOS_ACTIVOS')) {
    const subs = await executeSimulatedQuery('SELECT * FROM V_ESTADO_SUSCRIPCION');
    const data = db.USUARIOS.filter(u => u.ESTADO_CUENTA === 'ACTIVO').map(u => {
      const p = db.PLANES.find(pl => pl.ID_PLAN === u.ID_PLAN);
      const quality = p ? db.NIVELES_CALIDAD.find(nc => nc.CALIDAD_VIDEO === p.CALIDAD_VIDEO) : null;
      const sub = subs.rows.find(s => s.ID_USUARIO === u.ID_USUARIO);
      if (sub && sub.ESTADO_SUSCRIPCION === 'ACTIVO') {
        return {
          ID_USUARIO: u.ID_USUARIO,
          NOMBRE_COMPLETO: `${u.NOMBRE} ${u.APELLIDO}`,
          EMAIL: u.EMAIL,
          TELEFONO: u.TELEFONO,
          CIUDAD_RESIDENCIA: u.CIUDAD_RESIDENCIA,
          NOMBRE_PLAN: p ? p.NOMBRE_PLAN : '',
          PRECIO_MENSUAL: p ? p.PRECIO_MENSUAL : 0,
          CALIDAD_VIDEO: p ? p.CALIDAD_VIDEO : '',
          MAX_PANTALLAS: quality ? quality.MAX_PANTALLAS : 0,
          MAX_PERFILES: quality ? quality.MAX_PERFILES : 0,
          ESTADO_CUENTA: u.ESTADO_CUENTA,
          FECHA_REGISTRO: u.FECHA_REGISTRO,
          FECHA_VENCIMIENTO: sub ? sub.FECHA_VENCIMIENTO : null,
          ESTADO_SUSCRIPCION: sub ? sub.ESTADO_SUSCRIPCION : 'ACTIVO'
        };
      }
      return null;
    }).filter(Boolean);
    return { rows: data };
  }

  // V_PERFILES_USUARIO
  if (queryUpper.includes('V_PERFILES_USUARIO')) {
    const data = db.PERFILES.map(perf => {
      const user = db.USUARIOS.find(u => u.ID_USUARIO === perf.ID_USUARIO);
      const plan = user ? db.PLANES.find(p => p.ID_PLAN === user.ID_PLAN) : null;
      const quality = plan ? db.NIVELES_CALIDAD.find(nc => nc.CALIDAD_VIDEO === plan.CALIDAD_VIDEO) : null;
      return {
        ID_USUARIO: perf.ID_USUARIO,
        NOMBRE_USUARIO: user ? `${user.NOMBRE} ${user.APELLIDO}` : '',
        EMAIL: user ? user.EMAIL : '',
        ID_PERFIL: perf.ID_PERFIL,
        NOMBRE_PERFIL: perf.NOMBRE_PERFIL,
        TIPO_PERFIL: perf.TIPO_PERFIL,
        AVATAR: perf.AVATAR,
        ES_DEFAULT: perf.ES_DEFAULT,
        NOMBRE_PLAN: plan ? plan.NOMBRE_PLAN : '',
        MAX_PERFILES: quality ? quality.MAX_PERFILES : 1
      };
    });
    return { rows: data };
  }

  // V_USO_PERFILES
  if (queryUpper.includes('V_USO_PERFILES')) {
    const data = db.USUARIOS.map(u => {
      const plan = db.PLANES.find(p => p.ID_PLAN === u.ID_PLAN);
      const quality = plan ? db.NIVELES_CALIDAD.find(nc => nc.CALIDAD_VIDEO === plan.CALIDAD_VIDEO) : null;
      const maxPerfiles = quality ? quality.MAX_PERFILES : 1;
      const creados = db.PERFILES.filter(p => p.ID_USUARIO === u.ID_USUARIO).length;

      return {
        ID_USUARIO: u.ID_USUARIO,
        NOMBRE_COMPLETO: `${u.NOMBRE} ${u.APELLIDO}`,
        NOMBRE_PLAN: plan ? plan.NOMBRE_PLAN : '',
        MAX_PERFILES: maxPerfiles,
        PERFILES_CREADOS: creados,
        PERFILES_DISPONIBLES: Math.max(0, maxPerfiles - creados)
      };
    });
    return { rows: data };
  }

  // V_HISTORIAL_REPRODUCCIONES
  if (queryUpper.includes('V_HISTORIAL_REPRODUCCIONES')) {
    const data = db.REPRODUCCIONES.map(r => {
      const perf = db.PERFILES.find(p => p.ID_PERFIL === r.ID_PERFIL);
      const user = perf ? db.USUARIOS.find(u => u.ID_USUARIO === perf.ID_USUARIO) : null;
      const cont = db.CONTENIDO.find(c => c.ID_CONTENIDO === r.ID_CONTENIDO);
      const cat = cont ? db.CATEGORIAS.find(cat => cat.ID_CATEGORIA === cont.ID_CATEGORIA) : null;
      const ep = r.ID_EPISODIO ? db.EPISODIOS.find(e => e.ID_EPISODIO === r.ID_EPISODIO) : null;
      
      const duracion = r.FECHA_HORA_FIN ? Math.round((r.FECHA_HORA_FIN.getTime() - r.FECHA_HORA_INICIO.getTime()) / 60000) : 0;

      return {
        ID_REPRODUCCION: r.ID_REPRODUCCION,
        ID_USUARIO: user ? user.ID_USUARIO : null,
        NOMBRE_USUARIO: user ? `${user.NOMBRE} ${user.APELLIDO}` : '',
        ID_PERFIL: r.ID_PERFIL,
        NOMBRE_PERFIL: perf ? perf.NOMBRE_PERFIL : '',
        TIPO_PERFIL: perf ? perf.TIPO_PERFIL : 'Adulto',
        ID_CONTENIDO: r.ID_CONTENIDO,
        CONTENIDO: cont ? cont.TITULO : '',
        CATEGORIA: cat ? cat.NOMBRE_CAT : '',
        NUMERO_EPISODIO: ep ? ep.NUMERO_EPISODIO : null,
        TITULO_EP: ep ? ep.TITULO_EP : null,
        FECHA_HORA_INICIO: r.FECHA_HORA_INICIO,
        FECHA_HORA_FIN: r.FECHA_HORA_FIN,
        MINUTOS_REPRODUCIDOS: duracion,
        PORCENTAJE_AVANCE: r.PORCENTAJE_AVANCE,
        ESTADO_REPRODUCCION: r.PORCENTAJE_AVANCE >= 90 ? 'COMPLETO' : 'EN_PROGRESO',
        DISPOSITIVO: r.DISPOSITIVO
      };
    });
    return { rows: data };
  }

  // V_CONTENIDO_MAS_REPRODUCIDO
  if (queryUpper.includes('V_CONTENIDO_MAS_REPRODUCIDO')) {
    const data = db.CONTENIDO.map(c => {
      const repros = db.REPRODUCCIONES.filter(r => r.ID_CONTENIDO === c.ID_CONTENIDO);
      const perfilesUnicos = new Set(repros.map(r => r.ID_PERFIL)).size;
      const totalAvance = repros.reduce((sum, r) => sum + (r.PORCENTAJE_AVANCE || 0), 0);
      const promedioAvance = repros.length > 0 ? Math.round(totalAvance / repros.length) : 0;
      const completas = repros.filter(r => (r.PORCENTAJE_AVANCE || 0) >= 95).length;
      const cat = db.CATEGORIAS.find(cat => cat.ID_CATEGORIA === c.ID_CATEGORIA);

      return {
        ID_CONTENIDO: c.ID_CONTENIDO,
        TITULO: c.TITULO,
        CATEGORIA: cat ? cat.NOMBRE_CAT : '',
        ES_ORIGINAL: c.ES_ORIGINAL,
        TOTAL_REPRODUCCIONES: repros.length,
        PERFILES_UNICOS: perfilesUnicos,
        PROMEDIO_AVANCE: promedioAvance,
        REPRODUCCIONES_COMPLETAS: completas
      };
    }).sort((a, b) => b.TOTAL_REPRODUCCIONES - a.TOTAL_REPRODUCCIONES);

    return { rows: data };
  }

  // V_USO_POR_DISPOSITIVO
  if (queryUpper.includes('V_USO_POR_DISPOSITIVO')) {
    const counts = {};
    db.REPRODUCCIONES.forEach(r => {
      counts[r.DISPOSITIVO] = counts[r.DISPOSITIVO] || { count: 0, perfiles: new Set(), totalAvance: 0 };
      counts[r.DISPOSITIVO].count++;
      counts[r.DISPOSITIVO].perfiles.add(r.ID_PERFIL);
      counts[r.DISPOSITIVO].totalAvance += r.PORCENTAJE_AVANCE || 0;
    });

    const data = Object.keys(counts).map(disp => {
      return {
        DISPOSITIVO: disp,
        TOTAL_REPRODUCCIONES: counts[disp].count,
        PERFILES_UNICOS: counts[disp].perfiles.size,
        PROMEDIO_AVANCE: Math.round(counts[disp].totalAvance / counts[disp].count)
      };
    });
    return { rows: data };
  }

  // V_REPRODUCCIONES_RECIENTES
  if (queryUpper.includes('V_REPRODUCCIONES_RECIENTES')) {
    const hist = await executeSimulatedQuery('SELECT * FROM V_HISTORIAL_REPRODUCCIONES');
    const hace30dias = new Date();
    hace30dias.setDate(hace30dias.getDate() - 30);
    const filtered = hist.rows.filter(r => r.FECHA_HORA_INICIO >= hace30dias).map(r => {
      return {
        ID_REPRODUCCION: r.ID_REPRODUCCION,
        NOMBRE_USUARIO: r.NOMBRE_USUARIO,
        NOMBRE_PERFIL: r.NOMBRE_PERFIL,
        CONTENIDO: r.CONTENIDO,
        CATEGORIA: r.CATEGORIA,
        FECHA_HORA_INICIO: r.FECHA_HORA_INICIO,
        PORCENTAJE_AVANCE: r.PORCENTAJE_AVANCE,
        DISPOSITIVO: r.DISPOSITIVO
      };
    });
    return { rows: filtered };
  }

  // V_FAVORITOS_PERFIL
  if (queryUpper.includes('V_FAVORITOS_PERFIL')) {
    const data = db.FAVORITOS.map(f => {
      const p = db.PERFILES.find(per => per.ID_PERFIL === f.ID_PERFIL);
      const u = p ? db.USUARIOS.find(user => user.ID_USUARIO === p.ID_USUARIO) : null;
      const c = db.CONTENIDO.find(con => con.ID_CONTENIDO === f.ID_CONTENIDO);
      const cat = c ? db.CATEGORIAS.find(cat => cat.ID_CATEGORIA === c.ID_CATEGORIA) : null;
      return {
        ID_USUARIO: u ? u.ID_USUARIO : null,
        NOMBRE_USUARIO: u ? `${u.NOMBRE} ${u.APELLIDO}` : '',
        ID_PERFIL: f.ID_PERFIL,
        NOMBRE_PERFIL: p ? p.NOMBRE_PERFIL : '',
        ID_CONTENIDO: f.ID_CONTENIDO,
        CONTENIDO: c ? c.TITULO : '',
        CATEGORIA: cat ? cat.NOMBRE_CAT : '',
        CLASIFICACION_EDAD: c ? c.CLASIFICACION_EDAD : '',
        ES_ORIGINAL: c ? c.ES_ORIGINAL : 'N',
        FECHA_AGREGADO: f.FECHA_AGREGADO
      };
    });
    return { rows: data };
  }

  // V_PAGOS_HISTORIAL
  if (queryUpper.includes('V_PAGOS_HISTORIAL')) {
    const data = db.PAGOS.map(p => {
      const u = db.USUARIOS.find(user => user.ID_USUARIO === p.ID_USUARIO);
      const plan = db.PLANES.find(pl => pl.ID_PLAN === p.ID_PLAN);
      return {
        ID_PAGO: p.ID_PAGO,
        ID_USUARIO: p.ID_USUARIO,
        NOMBRE_USUARIO: u ? `${u.NOMBRE} ${u.APELLIDO}` : '',
        EMAIL: u ? u.EMAIL : '',
        NOMBRE_PLAN: plan ? plan.NOMBRE_PLAN : '',
        MONTO: plan ? plan.PRECIO_MENSUAL : 0,
        DESCUENTO_PCT: p.DESCUENTO_PCT,
        MONTO_FINAL: p.MONTO,
        METODO_PAGO: p.METODO_PAGO,
        ESTADO_PAGO: p.ESTADO_PAGO,
        FECHA_PAGO: p.FECHA_PAGO,
        PERIODO_INICIO: p.PERIODO_INICIO,
        PERIODO_FIN: p.PERIODO_FIN
      };
    });
    return { rows: data };
  }

  // V_INGRESOS_EXITOSOS
  if (queryUpper.includes('V_INGRESOS_EXITOSOS')) {
    const hist = await executeSimulatedQuery('SELECT * FROM V_PAGOS_HISTORIAL');
    const data = hist.rows.filter(p => p.ESTADO_PAGO === 'EXITOSO').map(p => {
      return {
        ...p,
        MONTO_COBRADO: p.MONTO_FINAL
      };
    });
    return { rows: data };
  }

  // V_INGRESOS_POR_PLAN (Ingresos netos por plan)
  if (queryUpper.includes('V_INGRESOS_POR_PLAN')) {
    const plans = db.PLANES;
    const data = [];
    const meses = ['2026-01', '2026-02', '2026-03', '2026-04', '2026-05'];
    meses.forEach((mes, idx) => {
      plans.forEach(plan => {
        let baseMonto = plan.PRECIO_MENSUAL * (idx + 1) * 2.3;
        data.push({
          NOMBRE_PLAN: plan.NOMBRE_PLAN,
          ANIO_MES: mes,
          TOTAL_PAGOS: idx + 2,
          INGRESOS_NETOS: Math.round(baseMonto)
        });
      });
    });
    return { rows: data };
  }

  // V_PAGOS_PROBLEMATICOS
  if (queryUpper.includes('V_PAGOS_PROBLEMATICOS')) {
    const hist = await executeSimulatedQuery('SELECT * FROM V_PAGOS_HISTORIAL');
    const filtered = hist.rows.filter(p => p.ESTADO_PAGO === 'PENDIENTE' || p.ESTADO_PAGO === 'FALLIDO').map(p => {
      return {
        ID_USUARIO: p.ID_USUARIO,
        NOMBRE_USUARIO: p.NOMBRE_USUARIO,
        EMAIL: p.EMAIL,
        NOMBRE_PLAN: p.NOMBRE_PLAN,
        ID_PAGO: p.ID_PAGO,
        MONTO: p.MONTO_FINAL,
        METODO_PAGO: p.METODO_PAGO,
        ESTADO_PAGO: p.ESTADO_PAGO,
        FECHA_PAGO: p.FECHA_PAGO
      };
    });
    return { rows: filtered };
  }

  // --- CONSULTAS DIRECTAS Y CRUDS ---

  // SELECT USER_TAB_PRIVS (Auditoría/Roles)
  if (queryUpper.includes('USER_TAB_PRIVS')) {
    // Devolver lista de privilegios ficticios basados en el usuario/rol actual
    const role = binds.role || 'ROL_QF_ADMIN';
    const privs = [
      { TABLE_NAME: 'CONTENIDO', PRIVILEGE: 'SELECT', GRANTEE: role },
      { TABLE_NAME: 'CONTENIDO', PRIVILEGE: 'INSERT', GRANTEE: role },
      { TABLE_NAME: 'CONTENIDO', PRIVILEGE: 'UPDATE', GRANTEE: role },
      { TABLE_NAME: 'CONTENIDO', PRIVILEGE: 'DELETE', GRANTEE: role },
      { TABLE_NAME: 'USUARIOS', PRIVILEGE: 'SELECT', GRANTEE: role },
      { TABLE_NAME: 'PAGOS', PRIVILEGE: 'SELECT', GRANTEE: role }
    ];
    if (role === 'ROL_QF_ADMIN') {
      privs.push({ TABLE_NAME: 'EMPLEADOS', PRIVILEGE: 'INSERT', GRANTEE: role });
      privs.push({ TABLE_NAME: 'DEPARTAMENTOS', PRIVILEGE: 'DELETE', GRANTEE: role });
    }
    return { rows: privs };
  }

  // SELECT TABLAS DIRECTAS (CATEGORIAS, GENEROS, EMPLEADOS, DEPARTAMENTOS)
  if (queryUpper.startsWith('SELECT') && queryUpper.includes('FROM CATEGORIAS')) {
    return { rows: db.CATEGORIAS };
  }
  if (queryUpper.startsWith('SELECT') && queryUpper.includes('FROM GENEROS')) {
    return { rows: db.GENEROS };
  }
  if (queryUpper.startsWith('SELECT') && queryUpper.includes('FROM EMPLEADOS')) {
    return { rows: db.EMPLEADOS };
  }
  if (queryUpper.startsWith('SELECT') && queryUpper.includes('FROM DEPARTAMENTOS')) {
    return { rows: db.DEPARTAMENTOS };
  }
  if (queryUpper.startsWith('SELECT') && queryUpper.includes('FROM PLANES')) {
    return { rows: db.PLANES };
  }
  if (queryUpper.startsWith('SELECT') && queryUpper.includes('FROM NIVELES_CALIDAD')) {
    return { rows: db.NIVELES_CALIDAD };
  }
  if (queryUpper.startsWith('SELECT') && queryUpper.includes('FROM CAMBIOS_PLAN')) {
    let data = db.CAMBIOS_PLAN.map(cp => {
      const u = db.USUARIOS.find(user => user.ID_USUARIO === cp.ID_USUARIO);
      const pa = db.PLANES.find(p => p.ID_PLAN === cp.ID_PLAN_ANTERIOR);
      const pn = db.PLANES.find(p => p.ID_PLAN === cp.ID_PLAN_NUEVO);
      return {
        ID_CAMBIO: cp.ID_CAMBIO,
        ID_USUARIO: cp.ID_USUARIO,
        USUARIO: u ? `${u.NOMBRE} ${u.APELLIDO}` : '',
        PLAN_ANTERIOR: pa ? pa.NOMBRE_PLAN : 'Ninguno',
        PLAN_NUEVO: pn ? pn.NOMBRE_PLAN : '',
        FECHA_CAMBIO: cp.FECHA_CAMBIO,
        OBSERVACION: cp.OBSERVACION
      };
    });
    if (binds.id_usuario) {
      data = data.filter(c => c.ID_USUARIO == binds.id_usuario);
    }
    return { rows: data };
  }
  if (queryUpper.startsWith('SELECT') && queryUpper.includes('FROM REPORTES_CONTENIDO')) {
    let data = db.REPORTES_CONTENIDO.map(r => {
      const perf = db.PERFILES.find(p => p.ID_PERFIL === r.ID_PERFIL);
      const u = perf ? db.USUARIOS.find(user => user.ID_USUARIO === perf.ID_USUARIO) : null;
      const c = db.CONTENIDO.find(con => con.ID_CONTENIDO === r.ID_CONTENIDO);
      const mod = db.EMPLEADOS.find(e => e.ID_EMPLEADO === r.ID_MODERADOR);
      return {
        ID_REPORTE: r.ID_REPORTE,
        ID_PERFIL: r.ID_PERFIL,
        PERFIL: perf ? perf.NOMBRE_PERFIL : '',
        USUARIO: u ? `${u.NOMBRE} ${u.APELLIDO}` : '',
        ID_CONTENIDO: r.ID_CONTENIDO,
        CONTENIDO: c ? c.TITULO : '',
        ID_MODERADOR: r.ID_MODERADOR,
        MODERADOR: mod ? `${mod.NOMBRE} ${mod.APELLIDO}` : 'Sin Asignar',
        MOTIVO: r.MOTIVO,
        ESTADO_REPORTE: r.ESTADO_REPORTE,
        FECHA_REPORTE: r.FECHA_REPORTE,
        OBSERVACION_MOD: r.OBSERVACION_MOD
      };
    });
    return { rows: data };
  }

  // ==========================================
  // --- OPERACIONES CRUD SIMULADAS ---
  // ==========================================

  // --- CONTENIDO ---
  if (queryUpper.startsWith('INSERT INTO CONTENIDO')) {
    const id = getNextVal('seq_contenido');
    const fechaAgregado = binds.fecha_agregado ? new Date(binds.fecha_agregado) : new Date();
    // Trigger trg_contenido_bi: fecha_agregado <= sysdate
    if (fechaAgregado > new Date()) {
      throw new Error('ORA-20102: La fecha de agregado de contenido no puede ser futura.');
    }
    const record = {
      ID_CONTENIDO: id,
      TITULO: binds.titulo || '',
      ANIO_LANZAMIENTO: parseInt(binds.anio_lanzamiento || new Date().getFullYear()),
      DURACION_MINUTOS: parseInt(binds.duracion_minutos || 0),
      SINOPSIS: binds.sinopsis || '',
      CLASIFICACION_EDAD: binds.clasificacion_edad || 'TP',
      FECHA_AGREGADO: fechaAgregado,
      ES_ORIGINAL: binds.es_original || 'N',
      ID_CATEGORIA: parseInt(binds.id_categoria || 1),
      ID_EMPLEADO_RESP: binds.id_empleado_resp ? parseInt(binds.id_empleado_resp) : null,
      POPULARIDAD: parseInt(binds.popularidad || 0)
    };
    db.CONTENIDO.push(record);
    return { outBinds: { id_contenido: id }, rowsAffected: 1, lastRowid: id };
  }

  if (queryUpper.startsWith('UPDATE CONTENIDO')) {
    const id = binds.id_contenido;
    const item = db.CONTENIDO.find(c => c.ID_CONTENIDO == id);
    if (!item) return { rowsAffected: 0 };
    if (binds.titulo !== undefined) item.TITULO = binds.titulo;
    if (binds.anio_lanzamiento !== undefined) item.ANIO_LANZAMIENTO = parseInt(binds.anio_lanzamiento);
    if (binds.duracion_minutos !== undefined) item.DURACION_MINUTOS = parseInt(binds.duracion_minutos);
    if (binds.sinopsis !== undefined) item.SINOPSIS = binds.sinopsis;
    if (binds.clasificacion_edad !== undefined) item.CLASIFICACION_EDAD = binds.clasificacion_edad;
    if (binds.es_original !== undefined) item.ES_ORIGINAL = binds.es_original;
    if (binds.id_categoria !== undefined) item.ID_CATEGORIA = parseInt(binds.id_categoria);
    if (binds.id_empleado_resp !== undefined) item.ID_EMPLEADO_RESP = binds.id_empleado_resp ? parseInt(binds.id_empleado_resp) : null;
    if (binds.popularidad !== undefined) item.POPULARIDAD = parseInt(binds.popularidad);
    return { rowsAffected: 1 };
  }

  if (queryUpper.startsWith('DELETE FROM CONTENIDO')) {
    const id = binds.id_contenido;
    const idx = db.CONTENIDO.findIndex(c => c.ID_CONTENIDO == id);
    if (idx === -1) return { rowsAffected: 0 };
    db.CONTENIDO.splice(idx, 1);
    // Eliminar cascadas
    db.CONTENIDO_GENERO = db.CONTENIDO_GENERO.filter(cg => cg.ID_CONTENIDO != id);
    db.CONTENIDO_RELACIONADO = db.CONTENIDO_RELACIONADO.filter(cr => cr.ID_CONTENIDO_BASE != id && cr.ID_CONTENIDO_REL != id);
    const tIds = db.TEMPORADAS.filter(t => t.ID_CONTENIDO == id).map(t => t.ID_TEMPORADA);
    db.TEMPORADAS = db.TEMPORADAS.filter(t => t.ID_CONTENIDO != id);
    db.EPISODIOS = db.EPISODIOS.filter(e => !tIds.includes(e.ID_TEMPORADA));
    return { rowsAffected: 1 };
  }

  // --- TEMPORADAS ---
  if (queryUpper.startsWith('SELECT') && queryUpper.includes('FROM TEMPORADAS')) {
    let data = db.TEMPORADAS;
    if (binds.id_contenido) {
      data = data.filter(t => t.ID_CONTENIDO == binds.id_contenido);
    }
    return { rows: data };
  }

  if (queryUpper.startsWith('INSERT INTO TEMPORADAS')) {
    const id = getNextVal('seq_temporadas');
    const record = {
      ID_TEMPORADA: id,
      ID_CONTENIDO: parseInt(binds.id_contenido),
      NUMERO_TEMP: parseInt(binds.numero_temp),
      TITULO_TEMP: binds.titulo_temp || '',
      ANIO_ESTRENO: parseInt(binds.anio_estreno || new Date().getFullYear())
    };
    db.TEMPORADAS.push(record);
    return { outBinds: { id_temporada: id }, rowsAffected: 1 };
  }

  if (queryUpper.startsWith('UPDATE TEMPORADAS')) {
    const id = binds.id_temporada;
    const item = db.TEMPORADAS.find(t => t.ID_TEMPORADA == id);
    if (!item) return { rowsAffected: 0 };
    if (binds.numero_temp !== undefined) item.NUMERO_TEMP = parseInt(binds.numero_temp);
    if (binds.titulo_temp !== undefined) item.TITULO_TEMP = binds.titulo_temp;
    if (binds.anio_estreno !== undefined) item.ANIO_ESTRENO = parseInt(binds.anio_estreno);
    return { rowsAffected: 1 };
  }

  if (queryUpper.startsWith('DELETE FROM TEMPORADAS')) {
    const id = binds.id_temporada;
    const idx = db.TEMPORADAS.findIndex(t => t.ID_TEMPORADA == id);
    if (idx === -1) return { rowsAffected: 0 };
    db.TEMPORADAS.splice(idx, 1);
    db.EPISODIOS = db.EPISODIOS.filter(e => e.ID_TEMPORADA != id);
    return { rowsAffected: 1 };
  }

  // --- EPISODIOS ---
  if (queryUpper.startsWith('SELECT') && queryUpper.includes('FROM EPISODIOS')) {
    let data = db.EPISODIOS;
    if (binds.id_temporada) {
      data = data.filter(e => e.ID_TEMPORADA == binds.id_temporada);
    }
    return { rows: data };
  }

  if (queryUpper.startsWith('INSERT INTO EPISODIOS')) {
    const id = getNextVal('seq_episodios');
    const record = {
      ID_EPISODIO: id,
      ID_TEMPORADA: parseInt(binds.id_temporada),
      NUMERO_EPISODIO: parseInt(binds.numero_episodio),
      TITULO_EP: binds.titulo_ep || '',
      DURACION_MINUTOS: parseInt(binds.duracion_minutos || 0),
      SINOPSIS_EP: binds.sinopsis_ep || ''
    };
    db.EPISODIOS.push(record);
    return { outBinds: { id_episodio: id }, rowsAffected: 1 };
  }

  if (queryUpper.startsWith('UPDATE EPISODIOS')) {
    const id = binds.id_episodio;
    const item = db.EPISODIOS.find(e => e.ID_EPISODIO == id);
    if (!item) return { rowsAffected: 0 };
    if (binds.numero_episodio !== undefined) item.NUMERO_EPISODIO = parseInt(binds.numero_episodio);
    if (binds.titulo_ep !== undefined) item.TITULO_EP = binds.titulo_ep;
    if (binds.duracion_minutos !== undefined) item.DURACION_MINUTOS = parseInt(binds.duracion_minutos);
    if (binds.sinopsis_ep !== undefined) item.SINOPSIS_EP = binds.sinopsis_ep;
    return { rowsAffected: 1 };
  }

  if (queryUpper.startsWith('DELETE FROM EPISODIOS')) {
    const id = binds.id_episodio;
    const idx = db.EPISODIOS.findIndex(e => e.ID_EPISODIO == id);
    if (idx === -1) return { rowsAffected: 0 };
    db.EPISODIOS.splice(idx, 1);
    return { rowsAffected: 1 };
  }

  // --- CONTENIDO_GENERO ---
  if (queryUpper.startsWith('DELETE FROM CONTENIDO_GENERO')) {
    const id = binds.id_contenido;
    db.CONTENIDO_GENERO = db.CONTENIDO_GENERO.filter(cg => cg.ID_CONTENIDO != id);
    return { rowsAffected: 1 };
  }

  if (queryUpper.startsWith('INSERT INTO CONTENIDO_GENERO')) {
    const record = {
      ID_CONTENIDO: parseInt(binds.id_contenido),
      ID_GENERO: parseInt(binds.id_genero)
    };
    // Validar duplicados
    const exist = db.CONTENIDO_GENERO.find(cg => cg.ID_CONTENIDO == record.ID_CONTENIDO && cg.ID_GENERO == record.ID_GENERO);
    if (!exist) db.CONTENIDO_GENERO.push(record);
    return { rowsAffected: 1 };
  }

  // --- CONTENIDO_RELACIONADO ---
  if (queryUpper.startsWith('DELETE FROM CONTENIDO_RELACIONADO')) {
    const idBase = binds.id_contenido_base;
    db.CONTENIDO_RELACIONADO = db.CONTENIDO_RELACIONADO.filter(cr => cr.ID_CONTENIDO_BASE != idBase);
    return { rowsAffected: 1 };
  }

  if (queryUpper.startsWith('INSERT INTO CONTENIDO_RELACIONADO')) {
    const record = {
      ID_CONTENIDO_BASE: parseInt(binds.id_contenido_base),
      ID_CONTENIDO_REL: parseInt(binds.id_contenido_rel),
      TIPO_RELACION: binds.tipo_relacion || 'Recomendado',
      DESCRIPCION_RELACION: binds.descripcion_relacion || ''
    };
    db.CONTENIDO_RELACIONADO.push(record);
    return { rowsAffected: 1 };
  }

  // --- CATEGORIAS ---
  if (queryUpper.startsWith('INSERT INTO CATEGORIAS')) {
    const id = getNextVal('seq_categorias');
    const record = {
      ID_CATEGORIA: id,
      NOMBRE_CAT: binds.nombre_cat,
      DESCRIPCION: binds.descripcion || ''
    };
    db.CATEGORIAS.push(record);
    return { outBinds: { id_categoria: id }, rowsAffected: 1 };
  }

  if (queryUpper.startsWith('UPDATE CATEGORIAS')) {
    const id = binds.id_categoria;
    const item = db.CATEGORIAS.find(c => c.ID_CATEGORIA == id);
    if (!item) return { rowsAffected: 0 };
    if (binds.nombre_cat !== undefined) item.NOMBRE_CAT = binds.nombre_cat;
    if (binds.descripcion !== undefined) item.DESCRIPCION = binds.descripcion;
    return { rowsAffected: 1 };
  }

  if (queryUpper.startsWith('DELETE FROM CATEGORIAS')) {
    const id = binds.id_categoria;
    const idx = db.CATEGORIAS.findIndex(c => c.ID_CATEGORIA == id);
    if (idx === -1) return { rowsAffected: 0 };
    db.CATEGORIAS.splice(idx, 1);
    return { rowsAffected: 1 };
  }

  // --- GENEROS ---
  if (queryUpper.startsWith('INSERT INTO GENEROS')) {
    const id = getNextVal('seq_generos');
    const record = {
      ID_GENERO: id,
      NOMBRE_GENERO: binds.nombre_genero,
      DESCRIPCION: binds.descripcion || ''
    };
    db.GENEROS.push(record);
    return { outBinds: { id_genero: id }, rowsAffected: 1 };
  }

  if (queryUpper.startsWith('UPDATE GENEROS')) {
    const id = binds.id_genero;
    const item = db.GENEROS.find(g => g.ID_GENERO == id);
    if (!item) return { rowsAffected: 0 };
    if (binds.nombre_genero !== undefined) item.NOMBRE_GENERO = binds.nombre_genero;
    if (binds.descripcion !== undefined) item.DESCRIPCION = binds.descripcion;
    return { rowsAffected: 1 };
  }

  if (queryUpper.startsWith('DELETE FROM GENEROS')) {
    const id = binds.id_genero;
    const idx = db.GENEROS.findIndex(g => g.ID_GENERO == id);
    if (idx === -1) return { rowsAffected: 0 };
    db.GENEROS.splice(idx, 1);
    return { rowsAffected: 1 };
  }

  // --- USUARIOS ---
  if (queryUpper.startsWith('UPDATE USUARIOS')) {
    const id = binds.id_usuario;
    const item = db.USUARIOS.find(u => u.ID_USUARIO == id);
    if (!item) return { rowsAffected: 0 };
    if (binds.nombre !== undefined) item.NOMBRE = binds.nombre;
    if (binds.apellido !== undefined) item.APELLIDO = binds.apellido;
    if (binds.email !== undefined) item.EMAIL = binds.email;
    if (binds.telefono !== undefined) item.TELEFONO = binds.telefono;
    if (binds.ciudad_residencia !== undefined) item.CIUDAD_RESIDENCIA = binds.ciudad_residencia;
    if (binds.estado_cuenta !== undefined) item.ESTADO_CUENTA = binds.estado_cuenta;
    if (binds.id_plan !== undefined) item.ID_PLAN = parseInt(binds.id_plan);
    return { rowsAffected: 1 };
  }

  // --- REPORTES ---
  if (queryUpper.startsWith('UPDATE REPORTES_CONTENIDO')) {
    const id = binds.id_reporte;
    const item = db.REPORTES_CONTENIDO.find(r => r.ID_REPORTE == id);
    if (!item) return { rowsAffected: 0 };
    if (binds.id_moderador !== undefined) item.ID_MODERADOR = binds.id_moderador ? parseInt(binds.id_moderador) : null;
    if (binds.estado_reporte !== undefined) item.ESTADO_REPORTE = binds.estado_reporte;
    if (binds.fecha_resolucion !== undefined) item.FECHA_RESOLUCION = binds.fecha_resolucion ? new Date(binds.fecha_resolucion) : null;
    if (binds.observacion_mod !== undefined) item.OBSERVACION_MOD = binds.observacion_mod;
    return { rowsAffected: 1 };
  }

  // --- EMPLEADOS ---
  if (queryUpper.startsWith('INSERT INTO EMPLEADOS')) {
    const id = getNextVal('seq_empleados');
    const record = {
      ID_EMPLEADO: id,
      NOMBRE: binds.nombre || '',
      APELLIDO: binds.apellido || '',
      EMAIL_EMPLEADO: binds.email_empleado || '',
      CARGO: binds.cargo || '',
      ID_DEPARTAMENTO: parseInt(binds.id_departamento),
      ID_SUPERVISOR: binds.id_supervisor ? parseInt(binds.id_supervisor) : null,
      FECHA_INGRESO: binds.fecha_ingreso ? new Date(binds.fecha_ingreso) : new Date(),
      SALARIO: parseFloat(binds.salario || 0)
    };
    db.EMPLEADOS.push(record);
    return { outBinds: { id_empleado: id }, rowsAffected: 1 };
  }

  if (queryUpper.startsWith('UPDATE EMPLEADOS')) {
    const id = binds.id_empleado;
    const item = db.EMPLEADOS.find(e => e.ID_EMPLEADO == id);
    if (!item) return { rowsAffected: 0 };
    if (binds.nombre !== undefined) item.NOMBRE = binds.nombre;
    if (binds.apellido !== undefined) item.APELLIDO = binds.apellido;
    if (binds.email_empleado !== undefined) item.EMAIL_EMPLEADO = binds.email_empleado;
    if (binds.cargo !== undefined) item.CARGO = binds.cargo;
    if (binds.id_departamento !== undefined) item.ID_DEPARTAMENTO = parseInt(binds.id_departamento);
    if (binds.id_supervisor !== undefined) item.ID_SUPERVISOR = binds.id_supervisor ? parseInt(binds.id_supervisor) : null;
    if (binds.salario !== undefined) item.SALARIO = parseFloat(binds.salario);
    return { rowsAffected: 1 };
  }

  if (queryUpper.startsWith('DELETE FROM EMPLEADOS')) {
    const id = binds.id_empleado;
    const idx = db.EMPLEADOS.findIndex(e => e.ID_EMPLEADO == id);
    if (idx === -1) return { rowsAffected: 0 };
    db.EMPLEADOS.splice(idx, 1);
    return { rowsAffected: 1 };
  }

  // --- DEPARTAMENTOS ---
  if (queryUpper.startsWith('INSERT INTO DEPARTAMENTOS')) {
    const id = getNextVal('seq_departamentos');
    const record = {
      ID_DEPARTAMENTO: id,
      NOMBRE_DEPTO: binds.nombre_depto || '',
      ID_JEFE: binds.id_jefe ? parseInt(binds.id_jefe) : null
    };
    db.DEPARTAMENTOS.push(record);
    return { outBinds: { id_departamento: id }, rowsAffected: 1 };
  }

  if (queryUpper.startsWith('UPDATE DEPARTAMENTOS')) {
    const id = binds.id_departamento;
    const item = db.DEPARTAMENTOS.find(d => d.ID_DEPARTAMENTO == id);
    if (!item) return { rowsAffected: 0 };
    if (binds.nombre_depto !== undefined) item.NOMBRE_DEPTO = binds.nombre_depto;
    if (binds.id_jefe !== undefined) item.ID_JEFE = binds.id_jefe ? parseInt(binds.id_jefe) : null;
    return { rowsAffected: 1 };
  }

  if (queryUpper.startsWith('DELETE FROM DEPARTAMENTOS')) {
    const id = binds.id_departamento;
    const idx = db.DEPARTAMENTOS.findIndex(d => d.ID_DEPARTAMENTO == id);
    if (idx === -1) return { rowsAffected: 0 };
    db.DEPARTAMENTOS.splice(idx, 1);
    return { rowsAffected: 1 };
  }

  // --- PLANES CONFIG ---
  if (queryUpper.startsWith('INSERT INTO PLANES')) {
    const id = getNextVal('seq_planes');
    const record = {
      ID_PLAN: id,
      NOMBRE_PLAN: binds.nombre_plan,
      PRECIO_MENSUAL: parseFloat(binds.precio_mensual),
      CALIDAD_VIDEO: binds.calidad_video
    };
    db.PLANES.push(record);
    return { outBinds: { id_plan: id }, rowsAffected: 1 };
  }

  if (queryUpper.startsWith('UPDATE PLANES')) {
    const id = binds.id_plan;
    const item = db.PLANES.find(p => p.ID_PLAN == id);
    if (!item) return { rowsAffected: 0 };
    if (binds.nombre_plan !== undefined) item.NOMBRE_PLAN = binds.nombre_plan;
    if (binds.precio_mensual !== undefined) item.PRECIO_MENSUAL = parseFloat(binds.precio_mensual);
    if (binds.calidad_video !== undefined) item.CALIDAD_VIDEO = binds.calidad_video;
    return { rowsAffected: 1 };
  }

  // --- LLAMADO A FUNCIONES PL/SQL ---
  // fn_calc_monto

  if (queryUpper.includes('FN_CALC_MONTO')) {
    const idUsuario = binds.p_id_usuario || binds.id_usuario || binds.id || 1;
    const monto = fn_calc_monto(idUsuario);
    return { rows: [{ MONTO: monto }] };
  }

  // fn_cont_recomended
  if (queryUpper.includes('FN_CONT_RECOMENDADO')) {
    const idPerfil = binds.p_id_perfil || binds.id_perfil || binds.id || 1;
    const recom = fn_cont_recomended(idPerfil);
    return { rows: [{ TITULO: recom }] };
  }

  // --- EJECUCIÓN DE PROCEDIMIENTOS ALMACENADOS ---

  // sp_registrar_usuario_tx
  if (queryUpper.includes('SP_REGISTRAR_USUARIO_TX') || queryUpper.includes('SP_REG_USUARIO')) {
    try {
      const res = sp_registrar_usuario_tx(
        binds.p_nombre || binds.nombre,
        binds.p_apellido || binds.apellido,
        binds.p_email || binds.email,
        binds.p_telefono || binds.telefono,
        binds.p_fecha_nacimiento || binds.fecha_nacimiento,
        binds.p_ciudad || binds.ciudad,
        binds.p_nombre_plan || binds.nombre_plan,
        binds.p_metodo_pago || binds.metodo_pago
      );
      return { outBinds: { result: 'OK', id_usuario: res.ID_USUARIO } };
    } catch (err) {
      throw new Error(`[PL/SQL Exception] ${err.message}`);
    }
  }

  // sp_cambiar_plan_tx
  if (queryUpper.includes('SP_CAMBIAR_PLAN_TX') || queryUpper.includes('SP_CAMBIAR_PLAN')) {
    try {
      sp_cambiar_plan_tx(
        binds.p_id_usuario || binds.id_usuario,
        binds.p_nuevo_plan || binds.nuevo_plan || binds.p_id_plan
      );
      return { outBinds: { result: 'OK' } };
    } catch (err) {
      throw new Error(`[PL/SQL Exception] ${err.message}`);
    }
  }

  // sp_procesar_pagos_lote_tx
  if (queryUpper.includes('SP_PROCESAR_PAGOS_LOTE_TX')) {
    const procesados = sp_procesar_pagos_lote_tx();
    return { outBinds: { procesados: procesados } };
  }

  // sp_act_pop
  if (queryUpper.includes('SP_ACT_POP')) {
    sp_act_pop();
    return { outBinds: { result: 'OK' } };
  }

  // sp_rep_consumo
  if (queryUpper.includes('SP_REP_CONSUMO')) {
    const data = sp_rep_consumo(
      binds.p_id_usuario || binds.id_usuario,
      binds.p_fecha_ini || binds.fecha_ini,
      binds.p_fecha_fin || binds.fecha_fin
    );
    return { rows: data };
  }

  // sp_rep_sus_vencidas
  if (queryUpper.includes('SP_REP_SUS_VENCIDAS')) {
    const data = sp_rep_sus_vencidas();
    return { rows: data };
  }

  console.log(`[MockDB Query Executed] Sin parseador específico para: "${query.substring(0, 100)}..."`);
  return { rows: [] };
}

// ==========================================
// PROGRAMACIÓN PL/SQL MOCK EN JAVASCRIPT
// ==========================================

// --- FUNCIONES ---

// fn_calc_monto(p_id_usuario) RETURN NUMBER
// Aplica 5% de descuento por año de antigüedad (máximo 25%)
function fn_calc_monto(p_id_usuario) {
  const user = db.USUARIOS.find(u => u.ID_USUARIO == p_id_usuario);
  if (!user) return 0;
  
  const plan = db.PLANES.find(p => p.ID_PLAN === user.ID_PLAN);
  if (!plan) return 0;

  const hoy = new Date();
  const antiguedadAnios = Math.floor((hoy - user.FECHA_REGISTRO) / (1000 * 60 * 60 * 24 * 365.25));
  const descuentoPct = Math.min(antiguedadAnios * 5, 25);
  
  const montoDescontado = plan.PRECIO_MENSUAL * (1 - descuentoPct / 100);
  return Math.round(montoDescontado);
}

// fn_cont_recomendado(p_id_perfil) RETURN VARCHAR2
// Recomienda un contenido basado en las categorías favoritas del perfil
function fn_cont_recomended(p_id_perfil) {
  const favs = db.FAVORITOS.filter(f => f.ID_PERFIL == p_id_perfil);
  if (favs.length === 0) {
    // Si no tiene favoritos, recomendar el más popular
    const pop = db.CONTENIDO.sort((a, b) => b.POPULARIDAD - a.POPULARIDAD)[0];
    return pop ? pop.TITULO : 'No recomendado disponible';
  }

  // Encontrar categoría de los favoritos
  const catCounts = {};
  favs.forEach(f => {
    const c = db.CONTENIDO.find(con => con.ID_CONTENIDO === f.ID_CONTENIDO);
    if (c) {
      catCounts[c.ID_CATEGORIA] = (catCounts[c.ID_CATEGORIA] || 0) + 1;
    }
  });

  let favCat = Object.keys(catCounts).sort((a, b) => catCounts[b] - catCounts[a])[0];
  favCat = parseInt(favCat);

  // Recomendar contenido de esa categoría que no esté en sus favoritos
  const favContenidos = favs.map(f => f.ID_CONTENIDO);
  const recom = db.CONTENIDO.find(c => c.ID_CATEGORIA === favCat && !favContenidos.includes(c.ID_CONTENIDO));
  
  if (recom) return recom.TITULO;
  
  // Si ya vio todos, recomendar otro popular
  const pop = db.CONTENIDO.filter(c => !favContenidos.includes(c.ID_CONTENIDO)).sort((a, b) => b.POPULARIDAD - a.POPULARIDAD)[0];
  return pop ? pop.TITULO : 'Yipao Salvaje';
}

// --- PROCEDIMIENTOS ALMACENADOS (SPs) ---

// sp_registrar_usuario_tx(p_nombre, p_apellido, p_email, p_telefono, p_fecha_nacimiento, p_ciudad, p_nombre_plan, p_metodo_pago)
function sp_registrar_usuario_tx(p_nombre, p_apellido, p_email, p_telefono, p_fecha_nacimiento, p_ciudad, p_nombre_plan, p_metodo_pago) {
  // Triggers: trg_usuarios_bi (valida fecha nacimiento > 18 años)
  const nacimiento = new Date(p_fecha_nacimiento);
  const hoy = new Date();
  const edad = Math.floor((hoy - nacimiento) / (1000 * 60 * 60 * 24 * 365.25));
  if (edad < 18) {
    throw new Error('ORA-20101: El usuario debe ser mayor de 18 años de edad para registrarse.');
  }

  // Buscar plan por nombre
  const plan = db.PLANES.find(p => p.NOMBRE_PLAN.toLowerCase() === p.NOMBRE_PLAN.toLowerCase());
  if (!plan) {
    throw new Error(`ORA-20202: El plan especificado '${p_nombre_plan}' no existe.`);
  }

  // Insertar usuario
  const idUsuario = getNextVal('seq_usuarios');
  const nuevoUser = {
    ID_USUARIO: idUsuario,
    NOMBRE: p_nombre,
    APELLIDO: p_apellido,
    EMAIL: p_email,
    TELEFONO: p_telefono,
    FECHA_NACIMIENTO: nacimiento,
    CIUDAD_RESIDENCIA: p_ciudad,
    ID_PLAN: plan.ID_PLAN,
    ESTADO_CUENTA: 'ACTIVO',
    FECHA_REGISTRO: new Date(),
    ID_REFERIDOR: null
  };
  db.USUARIOS.push(nuevoUser);

  // Trigger: trg_perfiles_bi
  // Crear perfil default
  const idPerfil = getNextVal('seq_perfiles');
  db.PERFILES.push({
    ID_PERFIL: idPerfil,
    ID_USUARIO: idUsuario,
    NOMBRE_PERFIL: p_nombre,
    TIPO_PERFIL: 'Adulto',
    AVATAR: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=150&q=80',
    ES_DEFAULT: 'S'
  });

  // Generar primer pago (pago inicial)
  const idPago = getNextVal('seq_pagos');
  const precio = plan.PRECIO_MENSUAL;
  db.PAGOS.push({
    ID_PAGO: idPago,
    ID_USUARIO: idUsuario,
    ID_PLAN: plan.ID_PLAN,
    MONTO: precio,
    METODO_PAGO: p_metodo_pago,
    ESTADO_PAGO: 'EXITOSO',
    FECHA_PAGO: new Date(),
    PERIODO_INICIO: new Date(),
    PERIODO_FIN: new Date(new Date().setMonth(new Date().getMonth() + 1)),
    DESCUENTO_PCT: 0
  });

  // Agregar registro en historial de planes
  const idCambio = getNextVal('seq_cambios_plan');
  db.CAMBIOS_PLAN.push({
    ID_CAMBIO: idCambio,
    ID_USUARIO: idUsuario,
    ID_PLAN_ANTERIOR: null,
    ID_PLAN_NUEVO: plan.ID_PLAN,
    FECHA_CAMBIO: new Date(),
    OBSERVACION: 'Registro inicial de la cuenta'
  });

  return nuevoUser;
}

// sp_cambiar_plan_tx(p_id_usuario, p_nuevo_plan)
function sp_cambiar_plan_tx(p_id_usuario, p_nuevo_plan) {
  const user = db.USUARIOS.find(u => u.ID_USUARIO == p_id_usuario);
  if (!user) {
    throw new Error('ORA-20301: Usuario no encontrado.');
  }

  const planNuevo = db.PLANES.find(p => p.ID_PLAN == p_nuevo_plan);
  if (!planNuevo) {
    throw new Error('ORA-20302: El plan solicitado no existe.');
  }

  // Trigger: trg_perf_max_plan
  // Validar cantidad de perfiles creados contra los permitidos por el nuevo plan
  const calidad = db.NIVELES_CALIDAD.find(nc => nc.CALIDAD_VIDEO === planNuevo.CALIDAD_VIDEO);
  const maxPerfiles = calidad ? calidad.MAX_PERFILES : 1;
  const creados = db.PERFILES.filter(p => p.ID_USUARIO == p_id_usuario).length;

  if (creados > maxPerfiles) {
    throw new Error(`ORA-20501: No se puede bajar al plan '${planNuevo.NOMBRE_PLAN}' porque tiene ${creados} perfiles creados, y el plan admite un máximo de ${maxPerfiles}. Por favor elimine perfiles primero.`);
  }

  const planAnterior = user.ID_PLAN;
  user.ID_PLAN = planNuevo.ID_PLAN;

  // Registrar el cambio
  const idCambio = getNextVal('seq_cambios_plan');
  db.CAMBIOS_PLAN.push({
    ID_CAMBIO: idCambio,
    ID_USUARIO: user.ID_USUARIO,
    ID_PLAN_ANTERIOR: planAnterior,
    ID_PLAN_NUEVO: planNuevo.ID_PLAN,
    FECHA_CAMBIO: new Date(),
    OBSERVACION: `Cambio de plan solicitado por el panel administrativo.`
  });
}

// sp_procesar_pagos_lote_tx()
function sp_procesar_pagos_lote_tx() {
  let contador = 0;
  db.PAGOS.forEach(p => {
    if (p.ESTADO_PAGO === 'PENDIENTE') {
      // Simular que el banco aprueba el pago
      p.ESTADO_PAGO = 'EXITOSO';
      p.FECHA_PAGO = new Date();
      p.PERIODO_INICIO = new Date();
      p.PERIODO_FIN = new Date(new Date().setMonth(new Date().getMonth() + 1));
      
      // Trigger: trg_pagos_act_usuario (Activar cuenta tras pago exitoso)
      const u = db.USUARIOS.find(user => user.ID_USUARIO === p.ID_USUARIO);
      if (u) {
        u.ESTADO_CUENTA = 'ACTIVO';
      }
      contador++;
    }
  });
  return contador;
}

// sp_act_pop()
// Actualiza la popularidad de los contenidos basada en estrellas y reproducciones
function sp_act_pop() {
  db.CONTENIDO.forEach(c => {
    const repros = db.REPRODUCCIONES.filter(r => r.ID_CONTENIDO === c.ID_CONTENIDO).length;
    const califs = db.CALIFICACIONES.filter(cal => cal.ID_CONTENIDO === c.ID_CONTENIDO);
    const avgEstrellas = califs.length > 0 ? califs.reduce((sum, cal) => sum + cal.ESTRELLAS, 0) / califs.length : 3;
    
    // Fórmula de popularidad simulada: (reproducciones * 10) + (promedio estrellas * 10) + un factor original
    let pop = (repros * 10) + (avgEstrellas * 10) + (c.ES_ORIGINAL === 'S' ? 15 : 0);
    c.POPULARIDAD = Math.min(Math.round(pop), 100);
  });
}

// sp_rep_consumo(p_id_usuario, p_fecha_ini, p_fecha_fin)
function sp_rep_consumo(p_id_usuario, p_fecha_ini, p_fecha_fin) {
  const ini = p_fecha_ini ? new Date(p_fecha_ini) : new Date('2000-01-01');
  const fin = p_fecha_fin ? new Date(p_fecha_fin) : new Date();

  const perfilesUsuario = db.PERFILES.filter(p => p.ID_USUARIO == p_id_usuario).map(p => p.ID_PERFIL);
  
  const repros = db.REPRODUCCIONES.filter(r => 
    perfilesUsuario.includes(r.ID_PERFIL) &&
    r.FECHA_HORA_INICIO >= ini &&
    r.FECHA_HORA_INICIO <= fin
  );

  return repros.map(r => {
    const perf = db.PERFILES.find(p => p.ID_PERFIL === r.ID_PERFIL);
    const cont = db.CONTENIDO.find(c => c.ID_CONTENIDO === r.ID_CONTENIDO);
    const ep = r.ID_EPISODIO ? db.EPISODIOS.find(e => e.ID_EPISODIO === r.ID_EPISODIO) : null;
    const duracion = r.FECHA_HORA_FIN ? Math.round((r.FECHA_HORA_FIN.getTime() - r.FECHA_HORA_INICIO.getTime()) / 60000) : 0;

    return {
      ID_REPRODUCCION: r.ID_REPRODUCCION,
      PERFIL: perf ? perf.NOMBRE_PERFIL : '',
      CONTENIDO: cont ? cont.TITULO : '',
      TIPO: cont ? (cont.ID_CATEGORIA === 1 ? 'Serie' : cont.ID_CATEGORIA === 2 ? 'Película' : 'Documental') : '',
      EPISODIO: ep ? ep.TITULO_EP : 'N/A',
      FECHA: r.FECHA_HORA_INICIO,
      MINUTOS: duracion,
      DISPOSITIVO: r.DISPOSITIVO
    };
  });
}

// sp_rep_sus_vencidas()
function sp_rep_sus_vencidas() {
  const hoy = new Date();
  const vencidos = [];
  
  db.USUARIOS.forEach(u => {
    const pagosUser = db.PAGOS.filter(p => p.ID_USUARIO === u.ID_USUARIO && p.ESTADO_PAGO === 'EXITOSO');
    if (pagosUser.length === 0) {
      vencidos.push({
        ID_USUARIO: u.ID_USUARIO,
        NOMBRE_COMPLETO: `${u.NOMBRE} ${u.APELLIDO}`,
        EMAIL: u.EMAIL,
        TELEFONO: u.TELEFONO,
        FECHA_REGISTRO: u.FECHA_REGISTRO,
        DIAS_VENCIDO: Math.floor((hoy - u.FECHA_REGISTRO) / (1000 * 60 * 60 * 24))
      });
      return;
    }
    
    const ultimoPago = new Date(Math.max(...pagosUser.map(p => p.FECHA_PAGO.getTime())));
    const fechaVencimiento = new Date(ultimoPago);
    fechaVencimiento.setMonth(fechaVencimiento.getMonth() + 1);
    
    if (fechaVencimiento < hoy) {
      const diasVencido = Math.floor((hoy - fechaVencimiento) / (1000 * 60 * 60 * 24));
      if (diasVencido > 30) {
        vencidos.push({
          ID_USUARIO: u.ID_USUARIO,
          NOMBRE_COMPLETO: `${u.NOMBRE} ${u.APELLIDO}`,
          EMAIL: u.EMAIL,
          TELEFONO: u.TELEFONO,
          FECHA_VENCIMIENTO: fechaVencimiento,
          DIAS_VENCIDO: diasVencido
        });
      }
    }
  });

  return vencidos;
}

module.exports = {
  db,
  seqs,
  getNextVal,
  initializeMockData,
  executeSimulatedQuery
};
