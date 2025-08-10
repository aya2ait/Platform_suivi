import React, { useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';

const Login = () => {
  const { login } = useAuth();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      // Appel de la fonction de connexion depuis le contexte d'authentification
      const success = await login(username, password);
      
      if (success) {
        // Redirection ou autre action après une connexion réussie
        console.log("Connexion réussie ! Redirection en cours...");
      } else {
        // Gérer les échecs de connexion
        setError("Nom d'utilisateur ou mot de passe incorrect.");
      }
    } catch (err) {
      console.error('Login error:', err);
      setError('Une erreur est survenue lors de la connexion. Veuillez réessayer.');
    } finally {
      setLoading(false);
    }
  };

  return (
    // Le conteneur principal avec un arrière-plan dégradé et les animations de blobs
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 via-blue-100 to-blue-200 relative overflow-hidden">
      
      {/* Éléments décoratifs en arrière-plan (blobs animés) */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-blue-200 rounded-full mix-blend-multiply filter blur-xl opacity-70 animate-blob"></div>
        <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-green-200 rounded-full mix-blend-multiply filter blur-xl opacity-70 animate-blob animation-delay-2000"></div>
        <div className="absolute top-40 left-40 w-80 h-80 bg-indigo-200 rounded-full mix-blend-multiply filter blur-xl opacity-70 animate-blob animation-delay-4000"></div>
      </div>
      
      {/* Container principal */}
      <div className="relative z-10 w-full max-w-7xl mx-auto p-4 lg:p-8">
        <div className="grid lg:grid-cols-2 gap-24 items-center">
          
          {/* Section de connexion */}
          <div className="lg:order-1 order-2">
            <div className="backdrop-blur-lg bg-white/90 p-8 rounded-3xl border border-blue-200">
              <div className="animate-fade-in text-center">
                <h2 className="text-3xl font-bold text-blue-900 mb-2">Se Connecter</h2>
                <p className="text-blue-600 mb-8">Accédez à votre espace professionnel OTrack</p>

                {/* Message d'erreur */}
                {error && (
                  <div className="mb-6 p-4 border-l-4 border-red-500 bg-red-50 rounded-lg animate-shake">
                    <div className="flex items-start">
                      <svg className="w-5 h-5 text-red-500 mt-0.5 mr-3" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                      </svg>
                      <span className="text-red-700 font-medium">{error}</span>
                    </div>
                  </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-6 text-left">
                  {/* Champ nom d'utilisateur */}
                  <div>
                    <label htmlFor="username" className="block text-sm font-semibold text-blue-800 mb-2">
                      Nom d'utilisateur
                    </label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                        <svg className="h-5 w-5 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                        </svg>
                      </div>
                      <input
                        type="text"
                        id="username"
                        className="w-full pl-12 pr-4 py-4 rounded-xl border border-blue-200 focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white transition-all duration-300 placeholder-blue-400"
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        required
                        disabled={loading}
                        placeholder="Votre identifiant ONEE"
                        autoComplete="username"
                      />
                    </div>
                  </div>

                  {/* Champ mot de passe */}
                  <div>
                    <label htmlFor="password" className="block text-sm font-semibold text-blue-800 mb-2">
                      Mot de passe
                    </label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                        <svg className="h-5 w-5 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                        </svg>
                      </div>
                      <input
                        type="password"
                        id="password"
                        className="w-full pl-12 pr-4 py-4 rounded-xl border border-blue-200 focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white transition-all duration-300 placeholder-blue-400"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required
                        disabled={loading}
                        placeholder="Votre mot de passe confidentiel"
                        autoComplete="current-password"
                      />
                    </div>
                  </div>

                  {/* Bouton de connexion */}
                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white py-4 px-6 rounded-xl font-bold shadow-lg focus:outline-none focus:ring-3 focus:ring-blue-500 focus:ring-offset-2 transition-all duration-300 transform hover:-translate-y-1 disabled:opacity-60 disabled:cursor-not-allowed disabled:transform-none flex items-center justify-center text-lg"
                  >
                    {loading ? (
                      <span className="flex items-center">
                        <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                        </svg>
                        Connexion en cours...
                      </span>
                    ) : (
                      <span className="flex items-center">
                        Se connecter
                        <svg className="ml-2 h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 16l-4-4m0 0l4-4m-4 4h14m-5 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h7a3 3 0 013 3v1" />
                        </svg>
                      </span>
                    )}
                  </button>
                </form>
              </div>
            </div>
          </div>

          {/* Section logo et branding */}
          <div className="lg:order-2 order-1 text-center lg:text-left lg:pl-4">
            <div className="animate-slide-in">
              {/* Le logo est placé au-dessus du titre avec une taille plus grande */}
              <img
                src="logo2.png"
                alt="ONEE - Office National de l'Électricité et de l'Eau Potable"
                className="mx-auto lg:mx-0 w-96 h-auto mb-8"
              />

              {/* Description avec style moderne - suppression du bouton gestion de l'eau */}
              <div className="backdrop-blur-sm bg-white/40 p-6 rounded-2xl border border-white/30">
                <p className="text-lg text-blue-800 font-medium leading-relaxed">
                  <span className="block text-2xl font-bold text-blue-900 mb-2">ONEE Tracking - Plateforme Intelligente</span>
                  Suivi en temps réel des missions en eau potable du Royaume du Maroc
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Footer modernisé */}
        <div className="mt-16 text-center">
          <div className="backdrop-blur-sm bg-white/30 p-6 rounded-2xl border border-white/20">
            <p className="text-blue-800 font-medium mb-2">
              &copy; {new Date().getFullYear()} ONEE - Office National de l'Électricité et de l'Eau Potable
            </p>
            <div className="flex justify-center space-x-6 text-sm">
              <a href="#" className="text-blue-600 hover:text-blue-800 transition-colors font-medium">
                Politique de confidentialité
              </a>
              <span className="text-blue-400">•</span>
              <a href="#" className="text-blue-600 hover:text-blue-800 transition-colors font-medium">
                Conditions d'utilisation
              </a>
              <span className="text-blue-400">•</span>
              <a href="#" className="text-blue-600 hover:text-blue-800 transition-colors font-medium">
                Contact
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* Styles personnalisés */}
      <style jsx>{`
        @keyframes fade-in {
          from {
            opacity: 0;
            transform: translateY(20px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @keyframes slide-in {
          from {
            opacity: 0;
            transform: translateX(-30px);
          }
          to {
            opacity: 1;
            transform: translateX(0);
          }
        }

        @keyframes shake {
          0%, 100% { transform: translateX(0); }
          25% { transform: translateX(-5px); }
          75% { transform: translateX(5px); }
        }

        @keyframes blob {
          0% {
            transform: translate(0px, 0px) scale(1);
          }
          33% {
            transform: translate(30px, -50px) scale(1.1);
          }
          66% {
            transform: translate(-20px, 20px) scale(0.9);
          }
          100% {
            transform: translate(0px, 0px) scale(1);
          }
        }

        .animate-fade-in {
          animation: fade-in 0.6s ease-out forwards;
        }

        .animate-slide-in {
          animation: slide-in 0.8s ease-out forwards;
        }

        .animate-shake {
          animation: shake 0.5s ease-in-out;
        }

        .animate-blob {
          animation: blob 7s infinite;
        }

        .animation-delay-2000 {
          animation-delay: 2s;
        }

        .animation-delay-4000 {
          animation-delay: 4s;
        }
      `}</style>
    </div>
  );
};

export default Login;