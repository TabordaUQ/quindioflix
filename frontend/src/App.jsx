import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import Layout from './components/Layout';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Contenido from './pages/Contenido';
import Usuarios from './pages/Usuarios';
import Pagos from './pages/Pagos';
import Reproducciones from './pages/Reproducciones';
import Reportes from './pages/Reportes';
import Empleados from './pages/Empleados';
import Configuracion from './pages/Configuracion';

// Componente de ruta protegida con RBAC
const ProtectedRoute = ({ children, allowedRoles = [] }) => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-netflix-black">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-netflix-red"></div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  // Si hay roles permitidos, verificar acceso (ADMIN siempre pasa)
  if (allowedRoles.length > 0 && user.role !== 'ROL_QF_ADMIN' && !allowedRoles.includes(user.role)) {
    return <Navigate to="/" replace />;
  }

  return <Layout>{children}</Layout>;
};

// Ruta pública: si ya está logueado, redirigir al dashboard
const PublicRoute = ({ children }) => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-netflix-black">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-netflix-red"></div>
      </div>
    );
  }

  if (user) {
    return <Navigate to="/" replace />;
  }

  return children;
};

function App() {
  return (
    <AuthProvider>
      <Router>
        <Routes>
          {/* Login público */}
          <Route
            path="/login"
            element={
              <PublicRoute>
                <Login />
              </PublicRoute>
            }
          />

          {/* Dashboard - todos los roles */}
          <Route
            path="/"
            element={
              <ProtectedRoute>
                <Dashboard />
              </ProtectedRoute>
            }
          />

          {/* Contenido - ROL_QF_CONTENIDO y ADMIN */}
          <Route
            path="/contenido"
            element={
              <ProtectedRoute allowedRoles={['ROL_QF_CONTENIDO']}>
                <Contenido />
              </ProtectedRoute>
            }
          />

          {/* Usuarios - ROL_QF_SOPORTE y ADMIN */}
          <Route
            path="/usuarios"
            element={
              <ProtectedRoute allowedRoles={['ROL_QF_SOPORTE', 'ROL_QF_ADMIN']}>
                <Usuarios />
              </ProtectedRoute>
            }
          />

          {/* Pagos - ROL_QF_FINANZAS y ADMIN */}
          <Route
            path="/pagos"
            element={
              <ProtectedRoute allowedRoles={['ROL_QF_FINANZAS']}>
                <Pagos />
              </ProtectedRoute>
            }
          />

          {/* Reproducciones - ROL_QF_SOPORTE y ADMIN */}
          <Route
            path="/reproducciones"
            element={
              <ProtectedRoute allowedRoles={['ROL_QF_SOPORTE']}>
                <Reproducciones />
              </ProtectedRoute>
            }
          />

          {/* Reportes de Moderación - ROL_QF_SOPORTE, ROL_QF_CONTENIDO y ADMIN */}
          <Route
            path="/reportes"
            element={
              <ProtectedRoute allowedRoles={['ROL_QF_SOPORTE', 'ROL_QF_ADMIN']}>
                <Reportes />
              </ProtectedRoute>
            }
          />

          {/* Empleados - Solo ADMIN */}
          <Route
            path="/empleados"
            element={
              <ProtectedRoute allowedRoles={[]}>
                <Empleados />
              </ProtectedRoute>
            }
          />

          {/* Configuración - Solo ADMIN */}
          <Route
            path="/configuracion"
            element={
              <ProtectedRoute allowedRoles={[]}>
                <Configuracion />
              </ProtectedRoute>
            }
          />

          {/* Catch-all: redirigir al dashboard */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Router>
    </AuthProvider>
  );
}

export default App;
