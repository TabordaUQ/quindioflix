const dotenv = require('dotenv');
dotenv.config();

let oracledb;
let pool = null;
let useMock = process.env.USE_MOCK_DB === 'true';

console.log('--- QUINDIOFLIX BD INITIALIZATION ---');

try {
  oracledb = require('oracledb');
  // Inicializar Thick Mode para soportar base de datos Oracle 11g
  oracledb.initOracleClient({ libDir: 'C:\\oracle\\instantclient_11_2_64' });
  oracledb.outFormat = oracledb.OUT_FORMAT_OBJECT;
  oracledb.autoCommit = true; // Se puede sobreescribir por consulta
  console.log('[Oracle] Módulo oracledb cargado correctamente en Thick Mode (Oracle 11g).');
} catch (err) {
  console.warn('[Oracle WARNING] No se pudo cargar oracledb en Thick Mode. Usando Mock DB.');
  console.warn('[Oracle WARNING] Error:', err.message);
  useMock = true;
}

// Inicializar la conexión / pool
async function initialize() {
  if (useMock) {
    console.log('[DB] Inicializado en MODO SIMULADO (Mock DB).');
    const mockDB = require('../models/mockData');
    await mockDB.initializeMockData();
    return;
  }

  try {
    console.log(`[Oracle] Intentando conectar a ${process.env.ORACLE_CONNECT_STRING} como ${process.env.ORACLE_USER}...`);
    pool = await oracledb.createPool({
      user: process.env.ORACLE_USER,
      password: process.env.ORACLE_PASSWORD,
      connectString: process.env.ORACLE_CONNECT_STRING,
      poolMin: 2,
      poolMax: 10,
      poolIncrement: 1,
      poolTimeout: 60
    });
    console.log('[Oracle] Pool de conexiones a Oracle DB creado exitosamente.');
  } catch (err) {
    console.error('[Oracle ERROR] Falló la creación del pool de conexiones:', err.message);
    console.warn('[DB] Fallando hacia MODO SIMULADO (Mock DB) debido a error de conexión.');
    useMock = true;
    const mockDB = require('../models/mockData');
    await mockDB.initializeMockData();
  }
}

// Helper para obtener conexión
async function getConnection(customCredentials = null) {
  if (useMock) {
    return {
      execute: async (sql, binds = {}, options = {}) => {
        const mockDB = require('../models/mockData');
        return mockDB.executeSimulatedQuery(sql, binds, options);
      },
      commit: async () => {},
      rollback: async () => {},
      close: async () => {}
    };
  }

  // Si se pasan credenciales personalizadas, creamos una conexión directa (para control de roles a nivel BD)
  if (customCredentials) {
    try {
      const conn = await oracledb.getConnection({
        user: customCredentials.user,
        password: customCredentials.password,
        connectString: process.env.ORACLE_CONNECT_STRING
      });
      return conn;
    } catch (err) {
      throw new Error(`Error de autenticación en base de datos Oracle: ${err.message}`);
    }
  }

  if (!pool) {
    throw new Error('El pool de conexiones Oracle no está inicializado.');
  }
  return await pool.getConnection();
}

// Helper genérico de consulta rápida
async function execute(sql, binds = {}, options = {}) {
  let conn;
  try {
    conn = await getConnection();
    const result = await conn.execute(sql, binds, options);
    return result;
  } catch (err) {
    console.error(`[DB Query Error] SQL: ${sql} | Error:`, err.message);
    throw err;
  } finally {
    if (conn && typeof conn.close === 'function') {
      try {
        await conn.close();
      } catch (closeErr) {
        console.error('Error cerrando conexión:', closeErr.message);
      }
    }
  }
}

module.exports = {
  initialize,
  getConnection,
  execute,
  isMock: () => useMock,
  getOracledbRef: () => oracledb
};
