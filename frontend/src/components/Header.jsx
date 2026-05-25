import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { Database, Server, User } from 'lucide-react';
import api from '../services/api';

const Header = () => {
  const location = useLocation();
  const [status, setStatus] = useState({ database: 'Cargando...', status: 'offline' });

  useEffect(() => {
    const fetchStatus = async () => {
      try {
        const response = await api.get('/status');
        setStatus(response.data);
      } catch (err) {
        setStatus({ database: 'Desconectado', status: 'offline' });
      }
    };
    fetchStatus();
  }, [location.pathname]); // Refrescar cuando navega

  const getPageTitle = () => {
    switch (location.pathname) {
      case '/': return 'Dashboard Principal';
      case '/contenido': return 'Gestión de Contenido';
      case '/usuarios': return 'Usuarios y Suscripciones';
      case '/pagos': return 'Reportes Financieros';
      case '/reproducciones': return 'Reporte de Consumo y Calificaciones';
      case '/reportes': return 'Moderación de Reportes';
      case '/empleados': return 'Gestión de Empleados';
      case '/configuracion': return 'Configuración de Seguridad y Planes';
      default: return 'Panel QuindioFlix';
    }
  };

  const isMock = status.database.includes('Mock');

  return (
    <header className="h-16 border-b border-zinc-800 bg-netflix-black/60 backdrop-blur-md px-8 flex items-center justify-between sticky top-0 z-30">
      <h1 className="text-xl font-bold tracking-tight text-white font-sans">
        {getPageTitle()}
      </h1>

      <div className="flex items-center gap-4">
        {/* Indicador de conexión a Base de Datos */}
        <div className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-semibold border ${
          status.status === 'offline' 
            ? 'bg-red-500/10 border-red-500/30 text-red-400' 
            : isMock 
              ? 'bg-amber-500/10 border-amber-500/30 text-amber-400' 
              : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
        }`}>
          <Database size={14} className={isMock ? 'animate-pulse' : ''} />
          <span>BD: {status.database}</span>
        </div>

        {/* Indicador de Servidor API */}
        <div className="flex items-center gap-1.5 text-zinc-400 text-xs bg-zinc-900 border border-zinc-800 rounded-full px-3 py-1.5">
          <Server size={14} />
          <span>API: Online</span>
        </div>
      </div>
    </header>
  );
};

export default Header;
