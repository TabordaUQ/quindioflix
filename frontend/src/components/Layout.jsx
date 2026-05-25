import React from 'react';
import Sidebar from './Sidebar';
import Header from './Header';

const Layout = ({ children }) => {
  return (
    <div className="flex min-h-screen bg-netflix-black text-white">
      {/* Sidebar fijo a la izquierda */}
      <Sidebar />

      {/* Área de contenido flexible a la derecha */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Header principal arriba */}
        <Header />

        {/* Cuerpo de la página */}
        <main className="flex-grow p-8 overflow-y-auto">
          {children}
        </main>
      </div>
    </div>
  );
};

export default Layout;
