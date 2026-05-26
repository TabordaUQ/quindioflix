const jwt = require('jsonwebtoken');

module.exports = (req, res, next) => {
  // Obtener token del header o query string (para descargas/exports)
  const authHeader = req.headers['authorization'] || req.query.Authorization || req.query.authorization || req.query.token;
  let token = null;
  
  if (authHeader) {
    if (authHeader.startsWith('Bearer ')) {
      token = authHeader.split(' ')[1];
    } else {
      token = authHeader;
    }
  }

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
