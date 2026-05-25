const jwt = require('jsonwebtoken');

module.exports = (req, res, next) => {
  // Obtener token del header
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'Acceso denegado. No se proporcionó token de autenticación.' });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'quindioflix_jwt_secret_key_2025_safe_and_secure');
    req.user = decoded;
    next();
  } catch (err) {
    return res.status(403).json({ error: 'Token inválido o expirado.' });
  }
};
