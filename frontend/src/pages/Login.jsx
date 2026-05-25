import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Lock, User, Zap } from 'lucide-react';

const Login = () => {
  const { login, error, loading, setError } = useAuth();
  const navigate = useNavigate();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    const success = await login(username, password);
    if (success) {
      navigate('/');
    }
  };

  // Credenciales de ejemplo para facilitar el acceso
  const quickLogins = [
    { user: 'usr_qf_admin', pass: 'AdminQFlix2025', label: 'Admin', color: 'text-netflix-red' },
    { user: 'usr_qf_finanzas', pass: 'FinanzasQFlix2025', label: 'Finanzas', color: 'text-emerald-400' },
    { user: 'usr_qf_contenido', pass: 'ContenidoQFlix2025', label: 'Contenido', color: 'text-blue-400' },
    { user: 'usr_qf_soporte', pass: 'SoporteQFlix2025', label: 'Soporte', color: 'text-amber-400' },
  ];

  return (
    <div className="min-h-screen flex items-center justify-center bg-netflix-black relative overflow-hidden">
      {/* Background Effects */}
      <div className="absolute inset-0 z-0">
        <div className="absolute top-0 left-0 w-96 h-96 bg-netflix-red/5 rounded-full blur-[120px] -translate-x-1/2 -translate-y-1/2"></div>
        <div className="absolute bottom-0 right-0 w-96 h-96 bg-blue-600/5 rounded-full blur-[120px] translate-x-1/2 translate-y-1/2"></div>
        <div className="absolute top-1/2 left-1/2 w-64 h-64 bg-amber-500/3 rounded-full blur-[100px] -translate-x-1/2 -translate-y-1/2"></div>
      </div>

      <div className="relative z-10 w-full max-w-md px-4">
        {/* Logo */}
        <div className="text-center mb-10">
          <h1 className="text-4xl font-extrabold tracking-wider">
            <span className="text-netflix-red glow-text-red">QUINDIO</span>
            <span className="text-white">FLIX</span>
          </h1>
          <div className="flex items-center justify-center gap-2 mt-3">
            <span className="bg-netflix-red/10 text-netflix-red border border-netflix-red/30 text-[10px] px-3 py-1 rounded-full font-bold uppercase tracking-[0.2em]">
              Panel Administrativo
            </span>
          </div>
          <p className="text-zinc-500 text-xs mt-4 max-w-xs mx-auto leading-relaxed">
            Sistema de gestión interna con RBAC conectado a Oracle Database
          </p>
        </div>

        {/* Login Card */}
        <div className="glass-panel-glow p-8 space-y-6">
          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Username */}
            <div>
              <label className="block text-[10px] font-bold text-zinc-400 uppercase tracking-widest mb-2">
                Usuario Oracle
              </label>
              <div className="relative">
                <User className="absolute left-4 top-3 text-zinc-500" size={16} />
                <input
                  id="login-username"
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="ej: admin_qf"
                  required
                  className="w-full pl-11 pr-4 py-3 bg-zinc-900/80 border border-zinc-800 rounded-xl text-sm text-white placeholder-zinc-600 outline-none focus:border-netflix-red/60 focus:ring-1 focus:ring-netflix-red/20 transition-all"
                />
              </div>
            </div>

            {/* Password */}
            <div>
              <label className="block text-[10px] font-bold text-zinc-400 uppercase tracking-widest mb-2">
                Contraseña
              </label>
              <div className="relative">
                <Lock className="absolute left-4 top-3 text-zinc-500" size={16} />
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                  className="w-full pl-11 pr-12 py-3 bg-zinc-900/80 border border-zinc-800 rounded-xl text-sm text-white placeholder-zinc-600 outline-none focus:border-netflix-red/60 focus:ring-1 focus:ring-netflix-red/20 transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-3 text-zinc-500 hover:text-zinc-300 transition-colors"
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            {/* Error Message */}
            {error && (
              <div className="p-3 bg-red-500/10 border border-red-500/20 rounded-xl text-xs text-red-400 font-semibold text-center animate-pulse">
                {error}
              </div>
            )}

            {/* Submit */}
            <button
              id="login-submit"
              type="submit"
              disabled={loading}
              className="w-full py-3.5 bg-netflix-red text-white font-bold rounded-xl text-sm glow-btn-red shadow-neon-red transition-all hover:bg-netflix-red/90 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-t-2 border-b-2 border-white"></div>
                  <span>Conectando a Oracle...</span>
                </>
              ) : (
                <>
                  <Zap size={16} />
                  <span>Ingresar al Panel</span>
                </>
              )}
            </button>
          </form>

          {/* Separador */}
          <div className="flex items-center gap-3">
            <div className="flex-1 h-px bg-zinc-800"></div>
            <span className="text-[10px] text-zinc-500 font-semibold uppercase tracking-widest">Acceso Rápido Demo</span>
            <div className="flex-1 h-px bg-zinc-800"></div>
          </div>

          {/* Quick Login Buttons */}
          <div className="grid grid-cols-2 gap-3">
            {quickLogins.map((ql) => (
              <button
                key={ql.user}
                type="button"
                onClick={() => {
                  setUsername(ql.user);
                  setPassword(ql.pass);
                }}
                className="p-3 bg-zinc-900/60 border border-zinc-800 hover:border-zinc-700 rounded-xl text-center transition-all hover:bg-zinc-900"
              >
                <span className={`text-xs font-extrabold block ${ql.color}`}>{ql.label}</span>
                <span className="text-[9px] text-zinc-500 block mt-1 font-mono">{ql.user}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Footer */}
        <p className="text-center text-[10px] text-zinc-600 mt-8 tracking-wide">
          QuindioFlix Admin v1.0 — Base de Datos Oracle 11g — Universidad del Quindío
        </p>
      </div>
    </div>
  );
};

export default Login;
