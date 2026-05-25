import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { 
  LayoutDashboard, 
  Film, 
  Users, 
  CreditCard, 
  Play, 
  AlertTriangle, 
  Briefcase, 
  Settings, 
  LogOut 
} from 'lucide-react';

const Sidebar = () => {
  const location = useLocation();
  const { user, logout, hasRole } = useAuth();

  const menuItems = [
    {
      path: '/',
      name: 'Dashboard',
      icon: LayoutDashboard,
      roles: ['ROL_QF_ADMIN', 'ROL_QF_FINANZAS', 'ROL_QF_CONTENIDO', 'ROL_QF_SOPORTE']
    },
    {
      path: '/contenido',
      name: 'Contenido',
      icon: Film,
      roles: ['ROL_QF_CONTENIDO']
    },
    {
      path: '/usuarios',
      name: 'Usuarios y Suscripciones',
      icon: Users,
      roles: ['ROL_QF_SOPORTE']
    },
    {
      path: '/pagos',
      name: 'Reportes Financieros',
      icon: CreditCard,
      roles: ['ROL_QF_FINANZAS']
    },
    {
      path: '/reproducciones',
      name: 'Consumo y Calificaciones',
      icon: Play,
      roles: ['ROL_QF_SOPORTE']
    },
    {
      path: '/reportes',
      name: 'Moderación de Reportes',
      icon: AlertTriangle,
      roles: ['ROL_QF_SOPORTE', 'ROL_QF_CONTENIDO']
    },
    {
      path: '/empleados',
      name: 'Gestión de Empleados',
      icon: Briefcase,
      roles: [] // Solo admin (la función hasRole lo autoriza automáticamente por defecto si es ADMIN)
    },
    {
      path: '/configuracion',
      name: 'Configuración y Roles',
      icon: Settings,
      roles: [] // Solo admin
    }
  ];

  const filteredItems = menuItems.filter(item => hasRole(item.roles));

  return (
    <aside className="w-64 bg-netflix-black border-r border-zinc-800 flex flex-col justify-between h-screen sticky top-0">
      <div className="flex flex-col">
        {/* Logo de QuindioFlix */}
        <div className="p-6 flex items-center gap-3">
          <span className="text-2xl font-extrabold tracking-wider text-netflix-red glow-text-red">
            QUINDIO<span className="text-white">FLIX</span>
          </span>
          <span className="bg-netflix-red/10 text-netflix-red border border-netflix-red/30 text-[10px] px-2 py-0.5 rounded font-medium uppercase tracking-widest">
            Admin
          </span>
        </div>

        {/* Info del usuario logueado */}
        <div className="px-6 py-4 border-b border-zinc-800 flex items-center gap-3 bg-zinc-900/30">
          <div className="w-10 h-10 rounded-full bg-netflix-red flex items-center justify-center font-bold text-white text-lg">
            {user?.name?.[0] || 'U'}
          </div>
          <div className="flex flex-col overflow-hidden">
            <span className="text-sm font-semibold truncate text-zinc-100">{user?.name}</span>
            <span className="text-xs text-zinc-400 truncate">{user?.role?.replace('ROL_QF_', '')}</span>
          </div>
        </div>

        {/* Links del Menú */}
        <nav className="p-4 space-y-1">
          {filteredItems.map((item) => {
            const Icon = item.icon;
            const isActive = location.pathname === item.path;
            return (
              <Link
                key={item.path}
                to={item.path}
                className={`flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-all ${
                  isActive
                    ? 'bg-netflix-red text-white glow-btn-red shadow-neon-red font-semibold'
                    : 'text-zinc-400 hover:text-white hover:bg-zinc-900'
                }`}
              >
                <Icon size={18} className={isActive ? 'text-white' : 'text-zinc-400 group-hover:text-white'} />
                <span>{item.name}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      {/* Botón de Salida */}
      <div className="p-4 border-t border-zinc-800">
        <button
          onClick={logout}
          className="w-full flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium text-zinc-400 hover:text-white hover:bg-netflix-red/10 hover:border-netflix-red/20 border border-transparent transition-all"
        >
          <LogOut size={18} />
          <span>Cerrar Sesión</span>
        </button>
      </div>
    </aside>
  );
};

export default Sidebar;
