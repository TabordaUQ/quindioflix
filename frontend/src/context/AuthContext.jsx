import React, { createContext, useState, useEffect, useContext } from 'react';
import api from '../services/api';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const initializeAuth = () => {
      const token = localStorage.getItem('qf_token');
      const savedUser = localStorage.getItem('qf_user');
      
      if (token && savedUser) {
        setUser(JSON.parse(savedUser));
      }
      setLoading(false);
    };
    initializeAuth();
  }, []);

  const login = async (username, password) => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.post('/auth/login', { username, password });
      const { token, user: loggedUser } = response.data;
      
      localStorage.setItem('qf_token', token);
      localStorage.setItem('qf_user', JSON.stringify(loggedUser));
      setUser(loggedUser);
      setLoading(false);
      return true;
    } catch (err) {
      console.error('Login error:', err);
      const errMsg = err.response?.data?.error || 'Error de conexión con el servidor.';
      setError(errMsg);
      setLoading(false);
      return false;
    }
  };

  const logout = () => {
    localStorage.removeItem('qf_token');
    localStorage.removeItem('qf_user');
    setUser(null);
  };

  // Función utilitaria para verificar si el usuario tiene permiso (RBAC)
  const hasRole = (allowedRoles = []) => {
    if (!user) return false;
    // ROL_QF_ADMIN tiene acceso total siempre
    if (user.role === 'ROL_QF_ADMIN') return true;
    return allowedRoles.includes(user.role);
  };

  return (
    <AuthContext.Provider value={{ user, loading, error, login, logout, hasRole, setError }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth debe usarse dentro de un AuthProvider');
  }
  return context;
};
