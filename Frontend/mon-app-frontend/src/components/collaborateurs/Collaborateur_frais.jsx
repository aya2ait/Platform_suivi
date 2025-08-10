import React, { useState, useEffect } from 'react';
import { Calendar, DollarSign, MapPin, Clock, Eye, CheckCircle, AlertCircle, User, Calculator, RefreshCw, Info } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';

// Hook personnalisé pour les appels API utilisant AuthContext
const useApi = () => {
  const { axiosInstance } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const call = async (endpoint, options = {}) => {
    setLoading(true);
    setError(null);
    
    try {
      const method = options.method || 'GET';
      let response;
      
      if (method === 'GET') {
        response = await axiosInstance.get(endpoint);
      } else if (method === 'POST') {
        response = await axiosInstance.post(endpoint, options.body ? JSON.parse(options.body) : {});
      } else if (method === 'PUT') {
        response = await axiosInstance.put(endpoint, options.body ? JSON.parse(options.body) : {});
      }

      return response.data;
    } catch (err) {
      const errorMessage = err.response?.data?.message || err.message || 'Erreur inconnue';
      setError(errorMessage);
      throw new Error(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  return { call, loading, error };
};

// Composant pour afficher les statistiques
const StatistiquesCard = ({ missions }) => {
  const totalMissions = missions.length;
  const missionsAvecFrais = missions.filter(m => m.frais_saisis).length;
  const montantTotal = missions.reduce((sum, m) => sum + parseFloat(m.montant_calcule || 0), 0);
  const totalDejeuners = missions.reduce((sum, m) => sum + (m.dejeuner || 0), 0);
  const totalDinners = missions.reduce((sum, m) => sum + (m.dinner || 0), 0);
  const totalAccouchements = missions.reduce((sum, m) => sum + (m.accouchement || 0), 0);

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-6">
      <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-slate-600 mb-1">Total Missions</p>
            <p className="text-2xl font-bold text-slate-800">{totalMissions}</p>
          </div>
          <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
            <MapPin className="h-6 w-6 text-blue-600" />
          </div>
        </div>
      </div>

      <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-slate-600 mb-1">Frais Calculés</p>
            <p className="text-2xl font-bold text-slate-800">{missionsAvecFrais}</p>
          </div>
          <div className="w-12 h-12 bg-emerald-100 rounded-lg flex items-center justify-center">
            <Calculator className="h-6 w-6 text-emerald-600" />
          </div>
        </div>
      </div>

      <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-slate-600 mb-1">Montant Total</p>
            <p className="text-2xl font-bold text-slate-800">{montantTotal.toFixed(2)} DH</p>
          </div>
          <div className="w-12 h-12 bg-yellow-100 rounded-lg flex items-center justify-center">
            <DollarSign className="h-6 w-6 text-yellow-600" />
          </div>
        </div>
      </div>

      <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-slate-600 mb-1">Total Repas</p>
            <p className="text-2xl font-bold text-slate-800">{totalDejeuners + totalDinners}</p>
          </div>
          <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center">
            <User className="h-6 w-6 text-purple-600" />
          </div>
        </div>
      </div>
    </div>
  );
};

// Composant pour afficher les taux d'indemnité
const TauxIndemniteCard = ({ taux }) => {
  if (!taux) return null;

  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 mb-6">
      <h3 className="text-lg font-semibold text-slate-800 mb-4 flex items-center">
        <Calculator className="h-5 w-5 mr-2 text-blue-600" />
        Vos Taux d'Indemnité - {taux.type_collaborateur}
      </h3>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="text-center p-4 bg-slate-50 rounded-lg">
          <p className="text-sm text-slate-600 mb-1">Déjeuner</p>
          <p className="text-xl font-bold text-slate-800">{parseFloat(taux.taux_dejeuner).toFixed(2)} DH</p>
        </div>
        <div className="text-center p-4 bg-slate-50 rounded-lg">
          <p className="text-sm text-slate-600 mb-1">Dîner</p>
          <p className="text-xl font-bold text-slate-800">{parseFloat(taux.taux_dinner).toFixed(2)} DH</p>
        </div>
        <div className="text-center p-4 bg-slate-50 rounded-lg">
          <p className="text-sm text-slate-600 mb-1">Hébergement</p>
          <p className="text-xl font-bold text-slate-800">{parseFloat(taux.taux_accouchement).toFixed(2)} DH</p>
        </div>
      </div>
    </div>
  );
};

// Composant pour afficher les règles de calcul automatique
const RegleCalculCard = () => {
  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 mb-6">
      <h3 className="text-lg font-semibold text-slate-800 mb-4 flex items-center">
        <Info className="h-5 w-5 mr-2 text-blue-600" />
        Calcul Automatique des Frais
      </h3>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
        <div className="bg-slate-50 p-4 rounded-lg">
          <h4 className="font-semibold text-blue-600 mb-2">Mission 1 jour</h4>
          <ul className="text-slate-700 space-y-1">
            <li>• 1 déjeuner</li>
            <li>• 0 dîner</li>
            <li>• 0 hébergement</li>
          </ul>
        </div>
        <div className="bg-slate-50 p-4 rounded-lg">
          <h4 className="font-semibold text-blue-600 mb-2">Mission 2 jours</h4>
          <ul className="text-slate-700 space-y-1">
            <li>• 2 déjeuners</li>
            <li>• 1 dîner</li>
            <li>• 1 hébergement</li>
          </ul>
        </div>
        <div className="bg-slate-50 p-4 rounded-lg">
          <h4 className="font-semibold text-blue-600 mb-2">Mission longue</h4>
          <ul className="text-slate-700 space-y-1">
            <li>• Déjeuners = durée</li>
            <li>• Dîners = durée - 1</li>
            <li>• Hébergements = durée - 1</li>
          </ul>
        </div>
      </div>
      <p className="text-xs text-slate-500 mt-4 italic">
        Les frais sont calculés automatiquement dès qu'une mission est terminée (statut ≠ "CREEE")
      </p>
    </div>
  );
};

// Composant pour calculer la durée d'une mission
const calculateDuration = (dateDebut, dateFin) => {
  const debut = new Date(dateDebut);
  const fin = new Date(dateFin);
  return Math.ceil((fin - debut) / (1000 * 60 * 60 * 24)) + 1;
};

// Composant pour la liste des missions
const MissionsList = ({ missions, onSelectMission, onRefresh }) => {
  const getStatusColor = (statut) => {
    switch (statut) {
      case 'CREEE': 
        return 'bg-slate-100 text-slate-800';
      case 'VALIDEE': 
        return 'bg-blue-100 text-blue-800';
      case 'TERMINEE': 
        return 'bg-emerald-100 text-emerald-800';
      default: 
        return 'bg-slate-100 text-slate-800';
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('fr-FR');
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
      <div className="p-6 border-b border-slate-200">
        <div className="flex justify-between items-center">
          <h2 className="text-lg font-semibold text-slate-800">Mes Missions</h2>
          <button
            onClick={onRefresh}
            className="px-4 py-2 text-sm text-blue-600 hover:text-blue-800 font-medium rounded-lg hover:bg-blue-50 transition-colors flex items-center gap-2"
            title="Actualiser les données"
          >
            <RefreshCw className="h-4 w-4" />
            Actualiser
          </button>
        </div>
      </div>
      
      {missions.length === 0 ? (
        <div className="text-center py-16">
          <div className="w-16 h-16 mx-auto mb-4 bg-slate-100 rounded-full flex items-center justify-center">
            <MapPin className="w-8 h-8 text-slate-400" />
          </div>
          <p className="text-slate-500">Aucune mission trouvée</p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200">
            <thead className="bg-dark-azure-900 text-white font-bold">
              <tr>
                <th className="px-6 py-3 text-left text-xs uppercase tracking-wider">Mission</th>
                <th className="px-6 py-3 text-left text-xs uppercase tracking-wider">Dates / Durée</th>
                <th className="px-6 py-3 text-left text-xs uppercase tracking-wider">Statut</th>
                <th className="px-6 py-3 text-left text-xs uppercase tracking-wider">Frais Calculés</th>
                <th className="px-6 py-3 text-left text-xs uppercase tracking-wider">Montant</th>
                <th className="px-6 py-3 text-left text-xs uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-slate-200">
              {missions.map((mission) => {
                const duree = calculateDuration(mission.date_debut, mission.date_fin);
                return (
                  <tr key={mission.mission_id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div>
                        <p className="text-sm font-medium text-slate-900">{mission.objet}</p>
                        <p className="text-sm text-slate-500">
                          {mission.moyen_transport && `Transport: ${mission.moyen_transport}`}
                        </p>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-900">
                      <div className="flex items-center">
                        <Calendar className="h-4 w-4 mr-1 text-slate-400" />
                        <div>
                          <div>{formatDate(mission.date_debut)} - {formatDate(mission.date_fin)}</div>
                          <div className="text-xs text-slate-500">{duree} jour{duree > 1 ? 's' : ''}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`inline-flex px-2 py-1 text-xs font-medium rounded-full ${getStatusColor(mission.statut)}`}>
                        {mission.statut}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-900">
                      <div className="flex items-center">
                        {mission.statut === 'CREEE' ? (
                          <>
                            <Clock className="h-4 w-4 mr-1 text-slate-400" />
                            <span className="text-slate-500">En attente</span>
                          </>
                        ) : mission.frais_saisis ? (
                          <>
                            <CheckCircle className="h-4 w-4 mr-1 text-emerald-500" />
                            <span className="text-emerald-600">Calculés</span>
                          </>
                        ) : (
                          <>
                            <AlertCircle className="h-4 w-4 mr-1 text-yellow-500" />
                            <span className="text-yellow-600">À calculer</span>
                          </>
                        )}
                      </div>
                      {mission.frais_saisis && (
                        <div className="text-xs text-slate-500 mt-1">
                          D: {mission.dejeuner} | DN: {mission.dinner} | H: {mission.accouchement}
                        </div>
                      )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-slate-900">
                      {parseFloat(mission.montant_calcule || 0).toFixed(2)} DH
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <button
                        onClick={() => onSelectMission(mission)}
                        className="p-2 text-blue-600 hover:text-blue-900 hover:bg-blue-50 rounded-lg transition-colors"
                        title="Voir détails"
                      >
                        <Eye className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

// Composant modal pour afficher les détails d'une mission
const MissionDetailsModal = ({ isOpen, onClose, mission, taux }) => {
  if (!isOpen || !mission) return null;

  const duree = calculateDuration(mission.date_debut, mission.date_fin);
  
  const calculerFraisAutomatiques = (duree) => {
    if (duree === 1) {
      return { dejeuner: 1, dinner: 0, accouchement: 0 };
    } else if (duree === 2) {
      return { dejeuner: 2, dinner: 1, accouchement: 1 };
    } else {
      return { dejeuner: duree, dinner: duree - 1, accouchement: duree - 1 };
    }
  };

  const fraisTheorique = calculerFraisAutomatiques(duree);
  
  const calculerMontantTheorique = () => {
    if (!taux) return 0;
    return (
      (fraisTheorique.dejeuner * parseFloat(taux.taux_dejeuner)) +
      (fraisTheorique.dinner * parseFloat(taux.taux_dinner)) +
      (fraisTheorique.accouchement * parseFloat(taux.taux_accouchement))
    );
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-xl shadow-xl p-6 w-full max-w-2xl mx-4 max-h-[90vh] overflow-y-auto">
        <div className="flex justify-between items-center mb-6">
          <h3 className="text-lg font-semibold text-slate-800">Détails de la Mission</h3>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 p-1 hover:bg-slate-100 rounded-lg transition-colors"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path>
            </svg>
          </button>
        </div>
        
        {/* Informations de la mission */}
        <div className="bg-slate-50 p-4 rounded-lg mb-6">
          <h4 className="font-medium text-slate-900 mb-2">{mission.objet}</h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
            <div>
              <p className="text-slate-600">Date de début:</p>
              <p className="font-medium text-slate-800">{new Date(mission.date_debut).toLocaleDateString('fr-FR')}</p>
            </div>
            <div>
              <p className="text-slate-600">Date de fin:</p>
              <p className="font-medium text-slate-800">{new Date(mission.date_fin).toLocaleDateString('fr-FR')}</p>
            </div>
            <div>
              <p className="text-slate-600">Durée:</p>
              <p className="font-medium text-slate-800">{duree} jour{duree > 1 ? 's' : ''}</p>
            </div>
            <div>
              <p className="text-slate-600">Statut:</p>
              <span className={`inline-flex px-2 py-1 text-xs font-medium rounded-full ${
                mission.statut === 'CREEE' ? 'bg-slate-100 text-slate-800' :
                mission.statut === 'VALIDEE' ? 'bg-blue-100 text-blue-800' :
                'bg-emerald-100 text-emerald-800'
              }`}>
                {mission.statut}
              </span>
            </div>
            {mission.moyen_transport && (
              <div className="col-span-2">
                <p className="text-slate-600">Moyen de transport:</p>
                <p className="font-medium text-slate-800">{mission.moyen_transport}</p>
              </div>
            )}
          </div>
        </div>

        {/* Calcul automatique */}
        {mission.statut !== 'CREEE' && (
          <div className="bg-blue-50 p-4 rounded-lg mb-6 border border-blue-200">
            <h4 className="font-medium text-blue-900 mb-3 flex items-center">
              <Calculator className="h-4 w-4 mr-2" />
              Calcul Automatique des Frais
            </h4>
            
            <div className="grid grid-cols-2 gap-4 mb-4">
              <div>
                <h5 className="text-sm font-medium text-slate-700 mb-2">Calcul Théorique (durée: {duree} jours)</h5>
                <div className="space-y-1 text-sm">
                  <div className="flex justify-between">
                    <span>Déjeuners:</span>
                    <span className="font-medium">{fraisTheorique.dejeuner}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Dîners:</span>
                    <span className="font-medium">{fraisTheorique.dinner}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Hébergements:</span>
                    <span className="font-medium">{fraisTheorique.accouchement}</span>
                  </div>
                  <div className="flex justify-between border-t pt-1">
                    <span className="font-medium">Montant théorique:</span>
                    <span className="font-bold text-blue-600">{calculerMontantTheorique().toFixed(2)} DH</span>
                  </div>
                </div>
              </div>
              
              <div>
                <h5 className="text-sm font-medium text-slate-700 mb-2">Frais Actuels {mission.frais_saisis ? '(Calculés)' : '(Non calculés)'}</h5>
                <div className="space-y-1 text-sm">
                  <div className="flex justify-between">
                    <span>Déjeuners:</span>
                    <span className="font-medium">{mission.dejeuner || 0}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Dîners:</span>
                    <span className="font-medium">{mission.dinner || 0}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Hébergements:</span>
                    <span className="font-medium">{mission.accouchement || 0}</span>
                  </div>
                  <div className="flex justify-between border-t pt-1">
                    <span className="font-medium">Montant calculé:</span>
                    <span className="font-bold text-emerald-600">{parseFloat(mission.montant_calcule || 0).toFixed(2)} DH</span>
                  </div>
                </div>
              </div>
            </div>

            {!mission.frais_saisis && (
              <div className="bg-yellow-100 p-3 rounded border-l-4 border-yellow-400">
                <p className="text-sm text-yellow-800">
                  <AlertCircle className="h-4 w-4 inline mr-1" />
                  Les frais seront calculés automatiquement lors de la prochaine consultation de la mission.
                </p>
              </div>
            )}
          </div>
        )}

        {/* Taux d'indemnité */}
        {taux && (
          <div className="bg-slate-50 p-4 rounded-lg">
            <h4 className="font-medium text-slate-900 mb-3">Taux d'Indemnité Appliqués</h4>
            <div className="grid grid-cols-3 gap-4 text-sm">
              <div className="text-center">
                <p className="text-slate-600">Déjeuner</p>
                <p className="font-bold text-slate-800">{parseFloat(taux.taux_dejeuner).toFixed(2)} DH</p>
              </div>
              <div className="text-center">
                <p className="text-slate-600">Dîner</p>
                <p className="font-bold text-slate-800">{parseFloat(taux.taux_dinner).toFixed(2)} DH</p>
              </div>
              <div className="text-center">
                <p className="text-slate-600">Hébergement</p>
                <p className="font-bold text-slate-800">{parseFloat(taux.taux_accouchement).toFixed(2)} DH</p>
              </div>
            </div>
          </div>
        )}

        <div className="flex justify-end pt-4">
          <button
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200 transition-colors"
          >
            Fermer
          </button>
        </div>
      </div>
    </div>
  );
};

// Composant pour afficher les informations utilisateur
const UserInfoCard = () => {
  const { user } = useAuth();

  if (!user) return null;

  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4 mb-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center">
          <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center mr-3">
            <User className="h-5 w-5 text-blue-600" />
          </div>
          <div>
            <p className="text-sm font-medium text-slate-900">
              {user.prenom} {user.nom}
            </p>
            <p className="text-xs text-slate-500">
              {user.username} - Consultation des frais
            </p>
          </div>
        </div>
        <div className="text-right">
          <p className="text-xs text-slate-500 bg-slate-100 px-2 py-1 rounded">
            Mode: Lecture seule
          </p>
        </div>
      </div>
    </div>
  );
};

// Composant principal
const CollaborateurFraisApp = () => {
  const { user, hasPermission, isAuthenticated, loading: authLoading } = useAuth();
  const [missions, setMissions] = useState([]);
  const [taux, setTaux] = useState(null);
  const [selectedMission, setSelectedMission] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [filter, setFilter] = useState('all');
  const [notification, setNotification] = useState(null);
  
  const { call, loading, error } = useApi();

  // Vérifier les permissions
  useEffect(() => {
    if (!authLoading && isAuthenticated && !hasPermission('collaborateur_frais_view')) {
      setNotification({
        type: 'error',
        message: 'Vous n\'avez pas les permissions nécessaires pour accéder à cette page'
      });
    }
  }, [authLoading, isAuthenticated, hasPermission]);

  // Charger les données initiales
  useEffect(() => {
    if (isAuthenticated && hasPermission('collaborateur_frais_view')) {
      loadMissions();
      loadTaux();
    }
  }, [isAuthenticated, hasPermission]);

  const loadMissions = async () => {
    try {
      const data = await call('/api/collaborateur/frais/mes-missions');
      setMissions(data.missions || []);
      
      // Afficher notification si des frais ont été calculés
      const missionsCalculees = data.missions?.filter(m => m.frais_saisis && m.statut !== 'CREEE').length || 0;
      if (missionsCalculees > 0) {
        setNotification({
          type: 'success',
          message: `${missionsCalculees} mission(s) avec frais calculés automatiquement`
        });
        setTimeout(() => setNotification(null), 5000);
      }
    } catch (err) {
      console.error('Erreur lors du chargement des missions:', err);
      setNotification({
        type: 'error',
        message: 'Erreur lors du chargement des missions'
      });
    }
  };

  const loadTaux = async () => {
    try {
      const data = await call('/api/collaborateur/frais/mes-taux-indemnite');
      setTaux(data);
    } catch (err) {
      console.error('Erreur lors du chargement des taux:', err);
      setNotification({
        type: 'error',
        message: 'Erreur lors du chargement des taux d\'indemnité'
      });
    }
  };

  const filteredMissions = missions.filter(mission => {
    if (filter === 'all') return true;
    if (filter === 'avec-frais') return mission.frais_saisis;
    if (filter === 'sans-frais') return !mission.frais_saisis && mission.statut !== 'CREEE';
    if (filter === 'terminees') return mission.statut !== 'CREEE';
    return true;
  });

  // Affichage de chargement pendant l'authentification
  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-slate-50">
        <div className="flex flex-col items-center p-8 rounded-2xl shadow-xl bg-white border border-slate-100">
          <div className="animate-spin rounded-full h-12 w-12 border-2 border-slate-200 border-t-blue-600 mb-4"></div>
          <p className="text-lg font-medium text-slate-700">Chargement...</p>
        </div>
      </div>
    );
  }

  // Redirection si non authentifié
  if (!isAuthenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-slate-50">
        <div className="text-center p-8 rounded-2xl shadow-xl bg-white border border-slate-100 max-w-md">
          <div className="w-16 h-16 mx-auto mb-4 bg-red-100 rounded-full flex items-center justify-center">
            <svg className="w-8 h-8 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z"></path>
            </svg>
          </div>
          <h3 className="text-xl font-semibold mb-2 text-slate-800">Accès Refusé</h3>
          <p className="text-slate-600">Veuillez vous connecter pour accéder à cette page.</p>
        </div>
      </div>
    );
  }

  // Affiche un message d'erreur spécifique si la permission de lecture est manquante
  if (error && error.includes("Vous n'avez pas la permission")) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-slate-50">
        <div className="text-center p-8 rounded-2xl shadow-xl bg-white border border-slate-100 max-w-md">
          <div className="w-16 h-16 mx-auto mb-4 bg-red-100 rounded-full flex items-center justify-center">
            <svg className="w-8 h-8 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z"></path>
            </svg>
          </div>
          <h3 className="text-xl font-semibold mb-2 text-slate-800">Accès Refusé</h3>
          <p className="text-slate-600">Vous n'êtes pas autorisé à consulter cette page.</p>
        </div>
      </div>
    );
  }

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-slate-50">
      <div className="flex flex-col items-center p-8 rounded-2xl shadow-xl bg-white border border-slate-100">
        <div className="animate-spin rounded-full h-12 w-12 border-2 border-slate-200 border-t-blue-600 mb-4"></div>
        <p className="text-lg font-medium text-slate-700">Chargement...</p>
      </div>
    </div>
  );

  if (error && !error.includes("Vous n'avez pas la permission")) return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-slate-50">
      <div className="text-center p-8 rounded-2xl shadow-xl bg-white border border-slate-100 max-w-md">
        <div className="w-16 h-16 mx-auto mb-4 bg-red-100 rounded-full flex items-center justify-center">
          <svg className="w-8 h-8 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path>
          </svg>
        </div>
        <h3 className="text-xl font-semibold mb-2 text-slate-800">Erreur</h3>
        <p className="text-slate-600">{error}</p>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-slate-800 mb-2">Consultation des Frais de Mission</h1>
          <p className="text-slate-600">Consultez vos missions et les frais calculés automatiquement</p>
        </div>

        {/* Informations utilisateur */}
        <UserInfoCard />

        {/* Notification */}
        {notification && (
          <div className={`p-4 rounded-xl border ${
            notification.type === 'success' 
              ? 'bg-emerald-50 text-emerald-800 border-emerald-200' 
              : 'bg-red-50 text-red-800 border-red-200'
          }`}>
            {notification.message}
          </div>
        )}

        {/* Vérification des permissions */}
        {!hasPermission('collaborateur_frais_view') ? (
          <div className="bg-red-50 border border-red-200 text-red-700 p-4 rounded-xl">
            <p className="font-bold">Accès refusé</p>
            <p>Vous n'avez pas les permissions nécessaires pour consulter les frais de mission.</p>
          </div>
        ) : (
          <>
            {/* Statistiques */}
            <StatistiquesCard missions={missions} />

            {/* Règles de calcul automatique */}
            <RegleCalculCard />

            {/* Taux d'indemnité */}
            <TauxIndemniteCard taux={taux} />

            {/* Filtres */}
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() => setFilter('all')}
                  className={`px-4 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                    filter === 'all' 
                      ? 'bg-blue-600 text-white' 
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  Toutes les missions
                </button>
                <button
                  onClick={() => setFilter('terminees')}
                  className={`px-4 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                    filter === 'terminees' 
                      ? 'bg-blue-600 text-white' 
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  Terminées
                </button>
                <button
                  onClick={() => setFilter('avec-frais')}
                  className={`px-4 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                    filter === 'avec-frais' 
                      ? 'bg-blue-600 text-white' 
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  Frais calculés
                </button>
                <button
                  onClick={() => setFilter('sans-frais')}
                  className={`px-4 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                    filter === 'sans-frais' 
                      ? 'bg-blue-600 text-white' 
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  Sans frais
                </button>
              </div>
            </div>

            {/* Liste des missions */}
            {filteredMissions.length === 0 ? (
              <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-8 text-center">
                <div className="w-16 h-16 mx-auto mb-4 bg-slate-100 rounded-full flex items-center justify-center">
                  <MapPin className="h-8 w-8 text-slate-400" />
                </div>
                <h3 className="text-lg font-medium text-slate-900 mb-2">Aucune mission trouvée</h3>
                <p className="text-slate-600">
                  {filter === 'all' 
                    ? 'Vous n\'avez pas encore de missions assignées.'
                    : 'Aucune mission ne correspond aux critères sélectionnés.'
                  }
                </p>
              </div>
            ) : (
              <MissionsList
                missions={filteredMissions}
                onSelectMission={(mission) => {
                  setSelectedMission(mission);
                  setIsModalOpen(true);
                }}
                onRefresh={loadMissions}
              />
            )}
          </>
        )}

        {/* Modal des détails de mission */}
        <MissionDetailsModal
          isOpen={isModalOpen}
          onClose={() => {
            setIsModalOpen(false);
            setSelectedMission(null);
          }}
          mission={selectedMission}
          taux={taux}
        />
      </div>
    </div>
  );
};

export default CollaborateurFraisApp;