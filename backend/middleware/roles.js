// Middleware para autorizar rutas basadas en roles de base de datos Oracle
// Roles válidos: ROL_QF_ADMIN, ROL_QF_FINANZAS, ROL_QF_CONTENIDO, ROL_QF_SOPORTE

module.exports = (allowedRoles = []) => {
  return (req, res, next) => {
    if (!req.user || !req.user.role) {
      return res.status(403).json({ error: 'Permisos insuficientes. Rol de usuario no definido.' });
    }

    const userRole = req.user.role.toUpperCase();

    // ROL_QF_ADMIN tiene acceso absoluto a todo
    if (userRole === 'ROL_QF_ADMIN') {
      return next();
    }

    // Convertir roles autorizados a mayúsculas
    const roles = allowedRoles.map(r => r.toUpperCase());

    if (roles.includes(userRole)) {
      return next();
    }

    return res.status(403).json({ 
      error: `Permisos insuficientes. El rol '${userRole}' no está autorizado para realizar esta acción.` 
    });
  };
};
