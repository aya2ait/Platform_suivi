import React, { useState, useEffect } from 'react';
import { Calendar, DollarSign, MapPin, Clock, Plus, Edit, Eye, CheckCircle, AlertCircle, User, Calculator } from 'lucide-react';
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
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
      <div className="bg-white p-6 rounded-lg shadow-md border-l-4 border-blue-500">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-gray-600">Total Missions</p>
            <p className="text-2xl font-bold text-gray-900">{totalMissions}</p>
          </div>
          <MapPin className="h-8 w-8 text-blue-500" />
        </div>
      </div>

      <div className="bg-white p-6 rounded-lg shadow-md border-l-4 border-green-500">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-gray-600">Avec Frais</p>
            <p className="text-2xl font-bold text-gray-900">{missionsAvecFrais}</p>
          </div>
          <CheckCircle className="h-8 w-8 text-green-500" />
        </div>
      </div>

      <div className="bg-white p-6 rounded-lg shadow-md border-l-4 border-yellow-500">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-gray-600">Montant Total</p>
            <p className="text-2xl font-bold text-gray-900">{montantTotal.toFixed(2)} DH</p>
          </div>
          <DollarSign className="h-8 w-8 text-yellow-500" />
        </div>
      </div>

      <div className="bg-white p-6 rounded-lg shadow-md border-l-4 border-purple-500">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-gray-600">Total Repas</p>
            <p className="text-2xl font-bold text-gray-900">{totalDejeuners + totalDinners}</p>
          </div>
          <User className="h-8 w-8 text-purple-500" />
        </div>
      </div>
    </div>
  );
};

// Composant pour afficher les taux d'indemnité
const TauxIndemniteCard = ({ taux }) => {
  if (!taux) return null;

  return (
    <div className="bg-white p-6 rounded-lg shadow-md mb-6">
      <h3 className="text-lg font-semibold mb-4 flex items-center">
        <Calculator className="h-5 w-5 mr-2 text-blue-500" />
        Vos Taux d'Indemnité - {taux.type_collaborateur}
      </h3>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="text-center p-4 bg-gray-50 rounded-lg">
          <p className="text-sm text-gray-600">Déjeuner</p>
          <p className="text-xl font-bold text-gray-900">{parseFloat(taux.taux_dejeuner).toFixed(2)} DH</p>
        </div>
        <div className="text-center p-4 bg-gray-50 rounded-lg">
          <p className="text-sm text-gray-600">Dîner</p>
          <p className="text-xl font-bold text-gray-900">{parseFloat(taux.taux_dinner).toFixed(2)} DH</p>
        </div>
        <div className="text-center p-4 bg-gray-50 rounded-lg">
          <p className="text-sm text-gray-600">Hébergement</p>
          <p className="text-xl font-bold text-gray-900">{parseFloat(taux.taux_accouchement).toFixed(2)} DH</p>
        </div>
      </div>
    </div>
  );
};

// Composant pour la liste des missions
const MissionsList = ({ missions, onSelectMission, onSaisirFrais }) => {
  const getStatusColor = (statut) => {
    switch (statut) {
      case 'CREEE': return 'bg-gray-100 text-gray-800';
      case 'VALIDEE': return 'bg-blue-100 text-blue-800';
      case 'TERMINEE': return 'bg-green-100 text-green-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('fr-FR');
  };

  return (
    <div className="bg-white rounded-lg shadow-md">
      <div className="p-6 border-b border-gray-200">
        <h2 className="text-xl font-semibold">Mes Missions</h2>
      </div>
      
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Mission
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Dates
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Statut
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Frais
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Montant
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {missions.map((mission) => (
              <tr key={mission.mission_id} className="hover:bg-gray-50">
                <td className="px-6 py-4 whitespace-nowrap">
                  <div>
                    <p className="text-sm font-medium text-gray-900">{mission.objet}</p>
                    <p className="text-sm text-gray-500">
                      {mission.moyen_transport && `Transport: ${mission.moyen_transport}`}
                    </p>
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                  <div className="flex items-center">
                    <Calendar className="h-4 w-4 mr-1 text-gray-400" />
                    {formatDate(mission.date_debut)} - {formatDate(mission.date_fin)}
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getStatusColor(mission.statut)}`}>
                    {mission.statut}
                  </span>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                  <div className="flex items-center">
                    {mission.frais_saisis ? (
                      <>
                        <CheckCircle className="h-4 w-4 mr-1 text-green-500" />
                        <span className="text-green-600">Saisis</span>
                      </>
                    ) : (
                      <>
                        <AlertCircle className="h-4 w-4 mr-1 text-yellow-500" />
                        <span className="text-yellow-600">En attente</span>
                      </>
                    )}
                  </div>
                  {mission.frais_saisis && (
                    <div className="text-xs text-gray-500 mt-1">
                      D: {mission.dejeuner} | DN: {mission.dinner} | H: {mission.accouchement}
                    </div>
                  )}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                  <span className="font-medium">{parseFloat(mission.montant_calcule || 0).toFixed(2)} DH</span>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                  <div className="flex space-x-2">
                    <button
                      onClick={() => onSelectMission(mission)}
                      className="text-blue-600 hover:text-blue-900"
                      title="Voir détails"
                    >
                      <Eye className="h-4 w-4" />
                    </button>
                    {mission.statut !== 'CREEE' && (
                      <button
                        onClick={() => onSaisirFrais(mission)}
                        className="text-green-600 hover:text-green-900"
                        title={mission.frais_saisis ? "Modifier frais" : "Saisir frais"}
                      >
                        {mission.frais_saisis ? <Edit className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

// Composant modal pour la saisie des frais
const FraisSaisieModal = ({ isOpen, onClose, mission, taux, onSubmit }) => {
  const [formData, setFormData] = useState({
    dejeuner: 0,
    dinner: 0,
    accouchement: 0
  });
  const [calculatedAmount, setCalculatedAmount] = useState(0);

  useEffect(() => {
    if (mission) {
      setFormData({
        dejeuner: mission.dejeuner || 0,
        dinner: mission.dinner || 0,
        accouchement: mission.accouchement || 0
      });
    }
  }, [mission]);

  useEffect(() => {
    if (taux) {
      const amount = (
        (formData.dejeuner * parseFloat(taux.taux_dejeuner)) +
        (formData.dinner * parseFloat(taux.taux_dinner)) +
        (formData.accouchement * parseFloat(taux.taux_accouchement))
      );
      setCalculatedAmount(amount);
    }
  }, [formData, taux]);

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit(formData);
  };

  if (!isOpen || !mission) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-6 w-full max-w-md mx-4">
        <h3 className="text-lg font-semibold mb-4">
          {mission.frais_saisis ? 'Modifier les frais' : 'Saisir les frais'}
        </h3>
        
        <div className="mb-4 p-3 bg-gray-50 rounded-lg">
          <p className="text-sm font-medium text-gray-700">{mission.objet}</p>
          <p className="text-xs text-gray-500">
            {new Date(mission.date_debut).toLocaleDateString('fr-FR')} - {new Date(mission.date_fin).toLocaleDateString('fr-FR')}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Déjeuners ({taux?.taux_dejeuner || 0} DH/unité)
            </label>
            <input
              type="number"
              min="0"
              value={formData.dejeuner}
              onChange={(e) => setFormData({...formData, dejeuner: parseInt(e.target.value) || 0})}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Dîners ({taux?.taux_dinner || 0} DH/unité)
            </label>
            <input
              type="number"
              min="0"
              value={formData.dinner}
              onChange={(e) => setFormData({...formData, dinner: parseInt(e.target.value) || 0})}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Hébergements ({taux?.taux_accouchement || 0} DH/unité)
            </label>
            <input
              type="number"
              min="0"
              value={formData.accouchement}
              onChange={(e) => setFormData({...formData, accouchement: parseInt(e.target.value) || 0})}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="p-3 bg-blue-50 rounded-lg">
            <p className="text-sm font-medium text-gray-700">
              Montant calculé: <span className="text-blue-600 font-bold">{calculatedAmount.toFixed(2)} DH</span>
            </p>
          </div>

          <div className="flex justify-end space-x-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 rounded-md hover:bg-gray-200"
            >
              Annuler
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700"
            >
              {mission.frais_saisis ? 'Modifier' : 'Saisir'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// Composant pour afficher les informations utilisateur
const UserInfoCard = () => {
  const { user } = useAuth();

  if (!user) return null;

  return (
    <div className="bg-white p-4 rounded-lg shadow-md mb-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center">
          <User className="h-5 w-5 text-blue-500 mr-2" />
          <div>
            <p className="text-sm font-medium text-gray-900">
              {user.prenom} {user.nom}
            </p>
            <p className="text-xs text-gray-500">
              {user.username}
            </p>
          </div>
        </div>
        <div className="text-right">
          <p className="text-xs text-gray-500">
            Permissions: {user.permissions?.length || 0}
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

  const handleSaisirFrais = async (formData) => {
    if (!hasPermission('collaborateur_frais_create')) {
      setNotification({
        type: 'error',
        message: 'Vous n\'avez pas les permissions pour saisir des frais'
      });
      return;
    }

    try {
      const endpoint = selectedMission.frais_saisis 
        ? `/api/collaborateur/frais/mission/${selectedMission.mission_id}/modifier`
        : `/api/collaborateur/frais/mission/${selectedMission.mission_id}/saisir`;
      
      const response = await call(endpoint, {
        method: selectedMission.frais_saisis ? 'PUT' : 'POST',
        body: JSON.stringify(formData)
      });

      setNotification({
        type: 'success',
        message: response.message || 'Frais saisis avec succès'
      });
      
      setIsModalOpen(false);
      setSelectedMission(null);
      loadMissions(); // Recharger les missions
      
      // Masquer la notification après 3 secondes
      setTimeout(() => setNotification(null), 3000);
    } catch (err) {
      setNotification({
        type: 'error',
        message: 'Erreur lors de la sauvegarde des frais'
      });
      setTimeout(() => setNotification(null), 3000);
    }
  };

  const filteredMissions = missions.filter(mission => {
    if (filter === 'all') return true;
    if (filter === 'avec-frais') return mission.frais_saisis;
    if (filter === 'sans-frais') return !mission.frais_saisis;
    if (filter === 'terminees') return mission.statut !== 'CREEE';
    return true;
  });

  // Affichage de chargement pendant l'authentification
  if (authLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Chargement...</p>
        </div>
      </div>
    );
  }

  // Redirection si non authentifié
  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">Accès non autorisé</h2>
          <p className="text-gray-600">Veuillez vous connecter pour accéder à cette page.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 p-4">
      <div className="max-w-7xl mx-auto">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Gestion des Frais de Mission</h1>
          <p className="text-gray-600">Gérez vos frais de mission et consultez vos remboursements</p>
        </div>

        {/* Informations utilisateur */}
        <UserInfoCard />

        {/* Notification */}
        {notification && (
          <div className={`mb-4 p-4 rounded-lg ${
            notification.type === 'success' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
          }`}>
            {notification.message}
          </div>
        )}

        {/* Vérification des permissions */}
        {!hasPermission('collaborateur_frais_view') ? (
          <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
            <p className="font-bold">Accès refusé</p>
            <p>Vous n'avez pas les permissions nécessaires pour consulter les frais de mission.</p>
          </div>
        ) : (
          <>
            {/* Statistiques */}
            <StatistiquesCard missions={missions} />

            {/* Taux d'indemnité */}
            <TauxIndemniteCard taux={taux} />

            {/* Filtres */}
            <div className="bg-white p-4 rounded-lg shadow-md mb-6">
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() => setFilter('all')}
                  className={`px-4 py-2 rounded-md text-sm font-medium ${
                    filter === 'all' ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  Toutes les missions
                </button>
                <button
                  onClick={() => setFilter('terminees')}
                  className={`px-4 py-2 rounded-md text-sm font-medium ${
                    filter === 'terminees' ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  Terminées
                </button>
                <button
                  onClick={() => setFilter('avec-frais')}
                  className={`px-4 py-2 rounded-md text-sm font-medium ${
                    filter === 'avec-frais' ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  Avec frais
                </button>
                <button
                  onClick={() => setFilter('sans-frais')}
                  className={`px-4 py-2 rounded-md text-sm font-medium ${
                    filter === 'sans-frais' ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  Sans frais
                </button>
              </div>
            </div>

            {/* Liste des missions */}
            {loading && (
              <div className="text-center py-8">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
                <p className="mt-4 text-gray-600">Chargement...</p>
              </div>
            )}

            {error && (
              <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
                Erreur: {error}
              </div>
            )}

            {!loading && !error && (
              <MissionsList
                missions={filteredMissions}
                onSelectMission={setSelectedMission}
                onSaisirFrais={(mission) => {
                  setSelectedMission(mission);
                  setIsModalOpen(true);
                }}
              />
            )}
          </>
        )}

        {/* Modal de saisie des frais */}
        <FraisSaisieModal
          isOpen={isModalOpen}
          onClose={() => {
            setIsModalOpen(false);
            setSelectedMission(null);
          }}
          mission={selectedMission}
          taux={taux}
          onSubmit={handleSaisirFrais}
        />
      </div>
    </div>
  );
};

export default CollaborateurFraisApp;