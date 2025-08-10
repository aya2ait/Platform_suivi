// src/components/common/Header.jsx
import React, { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';

const Header = ({ activeTab, setActiveTab, availableTabs }) => {
  const { user, logout } = useAuth();
  const [isScrolled, setIsScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 50);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const handleTabClick = (tabId) => {
    if (typeof setActiveTab === 'function') {
      setActiveTab(tabId);
    }
  };

  const handleLogout = () => {
    logout();
  };

  const headerClass = `w-full z-50 transition-all duration-700 ${
    isScrolled
      ? 'bg-gradient-to-r from-slate-100 via-slate-200 to-gray-100 backdrop-blur-xl border-b border-gray-300/50 shadow-lg'
      : 'bg-gradient-to-r from-slate-50 via-white to-gray-50 backdrop-blur-lg'
  }`;

  return (
    <header className={headerClass}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-20">
          {/* Logo et titre */}
          <div className="flex items-center space-x-4 group">
            <div className="relative transform transition-all duration-500 group-hover:scale-110">
              <div className="w-36 h-36 flex items-center justify-center relative overflow-hidden">
                <img src="logo.png" alt="Logo" className="w-36 h-36 object-contain filter drop-shadow-lg relative z-10" />
                <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent transform -skew-x-12 -translate-x-full group-hover:translate-x-full transition-transform duration-700" />
              </div>
            </div>

            <div className="transform transition-all duration-300 group-hover:translate-x-1">
              <h1 className={`font-extrabold text-2xl sm:text-3xl tracking-wide transition-colors duration-500 ${
                isScrolled ? 'text-gray-800' : 'text-gray-900 drop-shadow-lg'
              }`}>
                Gestion des Missions
              </h1>
              <p className={`text-xs sm:text-sm font-medium transition-colors duration-500 ${
                isScrolled ? 'text-gray-600' : 'text-gray-700 drop-shadow'
              }`}>
                Plateforme professionnelle
              </p>
            </div>
          </div>

          {/* Utilisateur + déconnexion */}
          <div className="flex items-center space-x-3 sm:space-x-6">
            {/* Profil utilisateur */}
            <div className={`flex items-center space-x-3 rounded-xl px-4 py-2 transition-all duration-300 min-w-[140px] h-12 ${
              isScrolled
                ? 'bg-gray-200/50 backdrop-blur-md border border-gray-300/50'
                : 'bg-gray-100/50 backdrop-blur-sm border border-gray-200/50'
            } hover:bg-blue-100/50 hover:scale-105`}>
              <div className="relative">
                <div className="w-10 h-10 bg-gradient-to-br from-blue-400 via-blue-500 to-blue-600 rounded-full flex items-center justify-center shadow-lg">
                  <span className="text-white text-sm font-bold">
                    {user?.nom?.charAt(0)?.toUpperCase() || 'U'}
                  </span>
                </div>
                <div className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-green-400 rounded-full border-2 border-white shadow-sm" />
              </div>

              <div className="text-left hidden sm:block">
                <div className={`text-sm font-semibold ${
                  isScrolled ? 'text-gray-800' : 'text-gray-900 drop-shadow'
                }`}>
                  {user?.nom}
                </div>
                <div className={`text-xs capitalize font-medium ${
                  isScrolled ? 'text-gray-600' : 'text-gray-700'
                }`}>
                  {user?.role}
                </div>
              </div>
            </div>

            {/* Bouton Déconnexion */}
            <button
              onClick={handleLogout}
              className="relative px-4 sm:px-6 py-2.5 min-w-[140px] h-12 bg-gradient-to-r from-red-500 to-red-600 text-white font-medium text-sm tracking-wide rounded-xl hover:from-red-600 hover:to-red-700 transition-all duration-300 transform hover:scale-105 hover:shadow-lg flex items-center justify-center space-x-2 group overflow-hidden"
            >
              <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent transform -skew-x-12 -translate-x-full group-hover:translate-x-full transition-transform duration-700" />
              <svg className="w-4 h-4 relative z-10 transition-transform duration-300 group-hover:rotate-12" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
              </svg>
              <span className="relative z-10 hidden sm:inline">Déconnexion</span>
            </button>
          </div>
        </div>

        {/* Onglets */}
        <div className="border-t border-gray-300/30">
          <div className="flex justify-center pt-3 pb-2 flex-wrap gap-2">
            <nav className="flex flex-wrap justify-center gap-2">
              {availableTabs.map((tab) => {
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    onClick={() => handleTabClick(tab.id)}
                    className={`relative px-4 sm:px-6 py-2 text-sm sm:text-base font-medium tracking-wide transition-all duration-300 group cursor-pointer rounded-lg ${
                      isActive
                        ? 'text-blue-600 bg-blue-100/50'
                        : isScrolled
                          ? 'text-gray-700 hover:text-blue-600 hover:bg-blue-50/50'
                          : 'text-gray-800 drop-shadow-lg hover:text-blue-600 hover:bg-blue-50/30'
                    }`}
                    style={{ minWidth: '110px' }}
                  >
                    <span className={`absolute bottom-0 left-0 h-0.5 bg-gradient-to-r from-blue-500 to-blue-600 transition-all duration-300 ${
                      isActive ? 'w-full' : 'w-0 group-hover:w-full'
                    }`} />
                    <span className="absolute inset-0 rounded-lg bg-gradient-to-r from-blue-500/0 to-blue-600/0 group-hover:from-blue-500/10 group-hover:to-blue-600/10 transition-all duration-300 -z-10" />
                    <span className="relative z-10">{tab.name}</span>
                  </button>
                );
              })}
            </nav>
          </div>
        </div>
      </div>

      <div className="absolute bottom-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-blue-400/30 to-transparent" />
    </header>
  );
};

export default Header;