import React, { useState, useEffect } from 'react';

const Footer = () => {
  const [currentYear] = useState(new Date().getFullYear());
  const [isVisible, setIsVisible] = useState(false);
  const [showMap, setShowMap] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      const scrollPosition = window.scrollY;
      const windowHeight = window.innerHeight;
      const documentHeight = document.documentElement.scrollHeight;
      
      // Afficher le footer quand on approche du bas de la page
      setIsVisible(scrollPosition + windowHeight > documentHeight - 200);
    };
    
    window.addEventListener('scroll', handleScroll);
    // Vérifier initialement
    handleScroll();
    
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const footerClass = `relative w-full z-40 transition-all duration-700 ${
    isVisible
      ? 'bg-gradient-to-r from-slate-100 via-slate-200 to-gray-100 backdrop-blur-xl border-t border-gray-300/50 shadow-lg'
      : 'bg-gradient-to-r from-slate-50 via-white to-gray-50 backdrop-blur-lg border-t border-gray-200/30'
  }`;

  const quickLinks = [
    { name: 'Missions', icon: '🎯' },
    { name: 'Véhicules', icon: '🚗' },
    { name: 'Statistiques', icon: '📊' },
    { name: 'Budget', icon: '💰' }
  ];

  const socialLinks = [
    { 
      name: 'LinkedIn', 
      url: 'https://ma.linkedin.com/company/onee-be',
      logo: (
        <svg viewBox="0 0 24 24" className="w-5 h-5" fill="currentColor">
          <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/>
        </svg>
      )
    },
    { 
      name: 'Facebook', 
      url: 'https://www.facebook.com/ONEE.MAROC.AFRIQUE/',
      logo: (
        <svg viewBox="0 0 24 24" className="w-5 h-5" fill="currentColor">
          <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
        </svg>
      )
    },
    { 
      name: 'Site Web', 
      url: 'https://www.one.ma/',
      logo: (
        <svg viewBox="0 0 24 24" className="w-5 h-5" fill="currentColor">
          <path d="M12 0C5.374 0 0 5.374 0 12s5.374 12 12 12 12-5.374 12-12S18.626 0 12 0zm5.568 13.8H15.32c-.198 2.352-.927 4.446-2.051 6.058 2.826-.77 5.081-2.956 6.299-5.658zm-9.637 0H5.681c1.218 2.702 3.473 4.888 6.299 5.658-1.124-1.612-1.853-3.706-2.051-6.058h1.002zm-.384-1.2c-.094-1.298-.094-2.702 0-4h7.05c.094 1.298.094 2.702 0 4H7.547zm9.4-5.4H15.32c.198-2.352.927-4.446 2.051-6.058-2.826.77-5.081 2.956-6.299 5.658h2.249zm1.717 0c-1.124-2.153-2.8-3.957-4.764-5.154C15.124 3.557 16.328 5.317 16.664 7.2zm-9.435 0c.336-1.883 1.54-3.643 2.784-4.954-1.964 1.197-3.64 3.001-4.764 5.154h1.98zm-2.249 0H5.681c1.218-2.702 3.473-4.888 6.299-5.658C10.856 3.154 10.127 5.248 9.929 7.2z"/>
        </svg>
      )
    }
  ];

  return (
    <footer className={footerClass}>
      {/* Ligne décorative supérieure */}
      <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-blue-400/30 to-transparent" />
      
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Section principale */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          
          {/* Section Logo et Description */}
          <div className="md:col-span-2">
            <div className="flex items-center space-x-4 group mb-6">
              <div className="relative transform transition-all duration-500 group-hover:scale-110">
                <div className="w-16 h-16 flex items-center justify-center relative overflow-hidden">
                  <img 
                    src="logo.png" 
                    alt="Logo ONEE" 
                    className="w-16 h-16 object-contain filter drop-shadow-lg relative z-10" 
                  />
                  <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent transform -skew-x-12 -translate-x-full group-hover:translate-x-full transition-transform duration-700" />
                </div>
              </div>
              
              <div className="transform transition-all duration-300 group-hover:translate-x-1">
                <h3 className={`font-bold text-lg tracking-wide transition-colors duration-500 ${
                  isVisible ? 'text-gray-800' : 'text-gray-900 drop-shadow-lg'
                }`}>
                  OTrack - ONEE Tracking
                </h3>
                <p className={`text-sm font-medium transition-colors duration-500 ${
                  isVisible ? 'text-gray-600' : 'text-gray-700'
                }`}>
                  Office National de l'Électricité et de l'Eau Potable
                </p>
              </div>
            </div>
            
            <p className={`text-sm leading-relaxed max-w-md transition-colors duration-500 ${
              isVisible ? 'text-gray-600' : 'text-gray-700'
            }`}>
              Solution intelligente de tracking et suivi des missions ONEE. 
              Optimisation des déplacements professionnels et gestion avancée des véhicules de service.
            </p>
          </div>

          {/* Section Liens Rapides */}
          <div>
            <h4 className={`font-semibold text-base mb-4 transition-colors duration-500 ${
              isVisible ? 'text-gray-800' : 'text-gray-900'
            }`}>
              Accès Rapide
            </h4>
            <nav className="space-y-2">
              {quickLinks.map((link, index) => (
                <a
                  key={index}
                  href="#"
                  className={`flex items-center space-x-2 text-sm transition-all duration-300 hover:translate-x-1 group ${
                    isVisible ? 'text-gray-600 hover:text-blue-600' : 'text-gray-700 hover:text-blue-600'
                  }`}
                >
                  <span className="text-base group-hover:scale-110 transition-transform duration-300">
                    {link.icon}
                  </span>
                  <span className="group-hover:font-medium transition-all duration-300">
                    {link.name}
                  </span>
                </a>
              ))}
            </nav>
          </div>

          {/* Section Contact et Réseaux */}
          <div>
            <h4 className={`font-semibold text-base mb-4 transition-colors duration-500 ${
              isVisible ? 'text-gray-800' : 'text-gray-900'
            }`}>
              Contact & Support
            </h4>
            
            <div className="space-y-3 mb-4">
              <div className={`flex items-center space-x-2 text-sm ${
                isVisible ? 'text-gray-600' : 'text-gray-700'
              }`}>
                <span className="text-base">📞</span>
                <span>+212 5 37 75 96 00</span>
              </div>
              
              {/* Adresse avec carte interactive */}
              <div className="relative">
                <button
                  onClick={() => setShowMap(!showMap)}
                  className={`flex items-center space-x-2 text-sm transition-all duration-300 hover:text-blue-600 group ${
                    isVisible ? 'text-gray-600' : 'text-gray-700'
                  }`}
                >
                  <span className="text-base group-hover:scale-110 transition-transform duration-300">📍</span>
                  <span className="group-hover:underline">Avenue Mohamed Belhassan El Ouazzani, Rabat</span>
                </button>
                
                {/* Mini carte interactive */}
                {showMap && (
                  <div className="absolute top-8 left-0 right-0 bg-white rounded-lg shadow-xl border border-gray-200 p-4 z-50 transform transition-all duration-300">
                    <div className="relative w-full h-48 bg-gray-100 rounded-lg overflow-hidden">
                      <iframe
                        src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3307.1066836944873!2d-6.839685884791893!3d34.01325668061234!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0xda76b87f7eb90f1%3A0xc8ebe5b5fbb4b5c4!2sONEE%20-%20Office%20National%20de%20l%27Electricit%C3%A9%20et%20de%20l%27Eau%20Potable!5e0!3m2!1sen!2sma!4v1648373274582!5m2!1sen!2sma"
                        width="100%"
                        height="100%"
                        style={{ border: 0 }}
                        allowFullScreen=""
                        loading="lazy"
                        referrerPolicy="no-referrer-when-downgrade"
                        className="rounded-lg"
                      ></iframe>
                      
                      {/* Overlay avec info */}
                      <div className="absolute top-2 right-2 bg-white/90 backdrop-blur-sm rounded-lg px-2 py-1">
                        <span className="text-xs font-medium text-gray-700">ONEE Siège</span>
                      </div>
                    </div>
                    
                    <div className="mt-3 flex justify-between items-center">
                      <span className="text-xs text-gray-600">Cliquez pour ouvrir dans Google Maps</span>
                      <button
                        onClick={() => setShowMap(false)}
                        className="text-xs text-gray-500 hover:text-gray-700 transition-colors duration-200"
                      >
                        Fermer ✕
                      </button>
                    </div>
                  </div>
                )}
              </div>
              
              <div className={`flex items-center space-x-2 text-sm ${
                isVisible ? 'text-gray-600' : 'text-gray-700'
              }`}>
                <span className="text-base">📧</span>
                <span>contact@onee.ma</span>
              </div>
            </div>

            {/* Réseaux sociaux avec vrais logos */}
            <div className="flex space-x-3">
              {socialLinks.map((social, index) => (
                <a
                  key={index}
                  href={social.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`w-10 h-10 rounded-xl flex items-center justify-center transition-all duration-300 transform hover:scale-110 hover:shadow-lg group ${
                    isVisible
                      ? 'bg-gray-200/50 hover:bg-blue-100/50 text-gray-600 hover:text-blue-600'
                      : 'bg-gray-100/50 hover:bg-blue-100/50 text-gray-700 hover:text-blue-600'
                  } backdrop-blur-sm border border-gray-200/50 hover:border-blue-300/50`}
                  title={social.name}
                >
                  <div className="transition-transform duration-300 group-hover:scale-110">
                    {social.logo}
                  </div>
                </a>
              ))}
            </div>
          </div>
        </div>

        {/* Séparateur */}
        <div className="my-8">
          <div className="h-px bg-gradient-to-r from-transparent via-gray-300/50 to-transparent" />
        </div>

        {/* Section Bottom */}
        <div className="flex flex-col sm:flex-row justify-between items-center space-y-4 sm:space-y-0">
          
          {/* Copyright */}
          <div className={`text-sm transition-colors duration-500 ${
            isVisible ? 'text-gray-600' : 'text-gray-700'
          }`}>
            <span>© {currentYear} OTrack - ONEE Tracking. Tous droits réservés.</span>
          </div>

          

         
        </div>

        {/* Indicateur de scroll vers le haut */}
        <div className="flex justify-center mt-6">
          <button
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className={`w-10 h-10 rounded-full flex items-center justify-center transition-all duration-300 transform hover:scale-110 hover:shadow-lg group ${
              isVisible
                ? 'bg-blue-500 hover:bg-blue-600 text-white'
                : 'bg-blue-400 hover:bg-blue-500 text-white'
            }`}
            title="Retour en haut"
          >
            <svg 
              className="w-5 h-5 transition-transform duration-300 group-hover:-translate-y-0.5" 
              fill="none" 
              stroke="currentColor" 
              viewBox="0 0 24 24"
            >
              <path 
                strokeLinecap="round" 
                strokeLinejoin="round" 
                strokeWidth={2} 
                d="M5 10l7-7m0 0l7 7m-7-7v18" 
              />
            </svg>
          </button>
        </div>
      </div>

      {/* Ligne décorative inférieure */}
      <div className="absolute bottom-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-blue-400/30 to-transparent" />
    </footer>
  );
};

export default Footer;