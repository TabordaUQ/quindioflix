const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const dbConfig = require('../config/oracle');
const auth = require('../middleware/auth');

// Mapeo predefinido de usuarios a roles de Oracle DB
const ROLES_MAP = {
  usr_qf_admin: 'ROL_QF_ADMIN',
  usr_qf_finanzas: 'ROL_QF_FINANZAS',
  usr_qf_contenido: 'ROL_QF_CONTENIDO',
  usr_qf_soporte: 'ROL_QF_SOPORTE'
};

const PASSWORDS_MAP = {
  usr_qf_admin: 'AdminQFlix2025',
  usr_qf_finanzas: 'FinanzasQFlix2025',
  usr_qf_contenido: 'ContenidoQFlix2025',
  usr_qf_soporte: 'SoporteQFlix2025'
};

// @route   POST api/auth/login
// @desc    Iniciar sesión (Autenticar credenciales de Oracle DB)
// @access  Public
router.post('/login', async (req, res) => {
  const { username, password } = req.body;

  if (!username || !password) {
    return res.status(400).json({ error: 'Por favor, ingrese usuario y contraseña.' });
  }

  const cleanUser = username.toLowerCase().trim();

  // MODO SIMULADO
  if (dbConfig.isMock()) {
    if (PASSWORDS_MAP[cleanUser] && PASSWORDS_MAP[cleanUser] === password) {
      const role = ROLES_MAP[cleanUser];
      const token = jwt.sign(
        { username: cleanUser, role },
        process.env.JWT_SECRET || 'quindioflix_jwt_secret_key_2025_safe_and_secure',
        { expiresIn: '8h' }
      );
      return res.json({
        token,
        user: {
          username: cleanUser,
          role,
          name: cleanUser.replace('usr_qf_', '').toUpperCase()
        }
      });
    }
    return res.status(401).json({ error: 'Credenciales inválidas para el Panel QuindioFlix (Modo Simulado).' });
  }

  // MODO ORACLE REAL
  let connection;
  try {
    // Intentar conectar con las credenciales ingresadas directamente
    connection = await dbConfig.getConnection({ user: username, password });
    
    // Si la conexión tiene éxito, mapeamos el rol del usuario actual
    const role = ROLES_MAP[cleanUser] || 'ROL_QF_SOPORTE'; // Por defecto soporte si no es uno de los conocidos

    const token = jwt.sign(
      { username: cleanUser, role },
      process.env.JWT_SECRET || 'quindioflix_jwt_secret_key_2025_safe_and_secure',
      { expiresIn: '8h' }
    );

    res.json({
      token,
      user: {
        username: cleanUser,
        role,
        name: cleanUser.replace('usr_qf_', '').toUpperCase()
      }
    });
  } catch (err) {
    console.error('Error de login Oracle:', err.message);
    res.status(401).json({ error: `Fallo de autenticación Oracle DB: ${err.message}` });
  } finally {
    if (connection && typeof connection.close === 'function') {
      try {
        await connection.close();
      } catch (closeErr) {
        console.error('Error cerrando conexión temporal:', closeErr.message);
      }
    }
  }
});

// @route   GET api/auth/profile
// @desc    Obtener detalles del perfil del usuario logueado
// @access  Private
router.get('/profile', auth, (req, res) => {
  res.json({
    user: {
      username: req.user.username,
      role: req.user.role,
      name: req.user.username.replace('usr_qf_', '').toUpperCase()
    }
  });
});

module.exports = router;
