const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const dbConfig = require('./config/oracle');

// Cargar variables de entorno
dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Middlewares
app.use(cors());
app.use(express.json());

// Inicializar Conexión Base de Datos (Oracle o Fallback Mock DB)
async function startServer() {
  try {
    await dbConfig.initialize();
    
    // Importar Rutas
    const authRoutes = require('./routes/auth');
    const dashboardRoutes = require('./routes/dashboard');
    const contenidoRoutes = require('./routes/contenido');
    const usuariosRoutes = require('./routes/usuarios');
    const pagosRoutes = require('./routes/pagos');
    const reproduccionesRoutes = require('./routes/reproducciones');
    const reportesRoutes = require('./routes/reportes');
    const empleadosRoutes = require('./routes/empleados');

    // Asociar Rutas
    app.use('/api/auth', authRoutes);
    app.use('/api/dashboard', dashboardRoutes);
    app.use('/api/contenido', contenidoRoutes);
    app.use('/api/usuarios', usuariosRoutes);
    app.use('/api/pagos', pagosRoutes);
    app.use('/api/reproducciones', reproduccionesRoutes);
    app.use('/api/reportes', reportesRoutes);
    app.use('/api/empleados', empleadosRoutes);

    // Ruta de estado general de la aplicación
    app.get('/api/status', (req, res) => {
      res.json({
        status: 'online',
        database: dbConfig.isMock() ? 'Mock DB (Demo Mode)' : 'Oracle Database (Connected)',
        timestamp: new Date()
      });
    });

    // Iniciar el listener
    app.listen(PORT, () => {
      console.log(`[Server] Servidor Express corriendo en puerto ${PORT}`);
      console.log(`[Server] Estado de BD: ${dbConfig.isMock() ? 'SIMULADO (Mock)' : 'REAL (Oracle DB)'}`);
    });
  } catch (err) {
    console.error('[Server ERROR] Error catastrófico iniciando servidor:', err.message);
    process.exit(1);
  }
}

startServer();
