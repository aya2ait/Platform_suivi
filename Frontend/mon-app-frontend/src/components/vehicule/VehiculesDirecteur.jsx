import React, { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { 
  Car, 
  Search, 
  Eye, 
  Filter,
  RefreshCw,
  Calendar,
  MapPin,
  CheckCircle,
  Clock,
  XCircle,
  AlertTriangle,
  Plus,
  Save
} from 'lucide-react';

const VehiculesDirecteur = () => {
  const { axiosInstance, hasPermission } = useAuth();
  const [vehicules, setVehicules] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedVehicule, setSelectedVehicule] = useState(null);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [vehiculeMissions, setVehiculeMissions] = useState([]);
  const [addLoading, setAddLoading] = useState(false);
  const [pagination, setPagination] = useState({
    page: 1,
    per_page: 20,
    total: 0,
    total_pages: 0
  });

  // État pour le formulaire d'ajout
  const [newVehicule, setNewVehicule] = useState({
    immatriculation: '',
    marque: '',
    modele: ''
  });
  const [formErrors, setFormErrors] = useState({});

  // Charger les véhicules
  const loadVehicules = async (page = 1) => {
    if (!hasPermission('vehicule:read')) return;
    
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: page.toString(),
        per_page: pagination.per_page.toString()
      });
      
      if (searchTerm) {
        params.append('search', searchTerm);
      }

      const response = await axiosInstance.get(`/vehicules?${params}`);
      setVehicules(response.data.vehicules || []);
      setPagination({
        page: response.data.page,
        per_page: response.data.per_page,
        total: response.data.total,
        total_pages: response.data.total_pages
      });
    } catch (error) {
      console.error('Erreur chargement véhicules:', error);
    } finally {
      setLoading(false);
    }
  };

  // Charger les missions d'un véhicule
  const loadVehiculeMissions = async (vehiculeId) => {
    try {
      const response = await axiosInstance.get(`/vehicules/${vehiculeId}/missions`);
      setVehiculeMissions(response.data.missions || []);
    } catch (error) {
      console.error('Erreur chargement missions véhicule:', error);
      setVehiculeMissions([]);
    }
  };

  // Valider le formulaire d'ajout
  const validateForm = () => {
    const errors = {};
    
    if (!newVehicule.immatriculation.trim()) {
      errors.immatriculation = 'L\'immatriculation est obligatoire';
    } else if (newVehicule.immatriculation.length > 20) {
      errors.immatriculation = 'L\'immatriculation ne peut pas dépasser 20 caractères';
    }
    
    if (!newVehicule.marque.trim()) {
      errors.marque = 'La marque est obligatoire';
    } else if (newVehicule.marque.length > 50) {
      errors.marque = 'La marque ne peut pas dépasser 50 caractères';
    }
    
    if (newVehicule.modele && newVehicule.modele.length > 50) {
      errors.modele = 'Le modèle ne peut pas dépasser 50 caractères';
    }
    
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  // Ajouter un nouveau véhicule
  const handleAddVehicule = async () => {
    if (!validateForm()) return;
    
    setAddLoading(true);
    try {
      const response = await axiosInstance.post('/vehicules/', newVehicule);
      
      // Réinitialiser le formulaire
      setNewVehicule({
        immatriculation: '',
        marque: '',
        modele: ''
      });
      setFormErrors({});
      setShowAddModal(false);
      
      // Recharger la liste
      await loadVehicules(pagination.page);
      
      // Afficher un message de succès (vous pouvez ajouter un système de notifications)
      console.log('Véhicule créé avec succès:', response.data);
      
    } catch (error) {
      console.error('Erreur création véhicule:', error);
      
      // Gérer les erreurs spécifiques
      if (error.response?.status === 400) {
        setFormErrors({ 
          immatriculation: error.response.data.detail || 'Erreur de validation' 
        });
      }
    } finally {
      setAddLoading(false);
    }
  };

  // Gérer les changements dans le formulaire
  const handleFormChange = (field, value) => {
    setNewVehicule(prev => ({
      ...prev,
      [field]: value
    }));
    
    // Effacer l'erreur pour ce champ
    if (formErrors[field]) {
      setFormErrors(prev => ({
        ...prev,
        [field]: undefined
      }));
    }
  };

  // Fermer le modal d'ajout
  const closeAddModal = () => {
    setShowAddModal(false);
    setNewVehicule({
      immatriculation: '',
      marque: '',
      modele: ''
    });
    setFormErrors({});
  };

  // Charger les données au montage et lors des changements
  useEffect(() => {
    loadVehicules();
  }, [searchTerm]);

  // Gérer la recherche avec debounce
  const handleSearchChange = (e) => {
    setSearchTerm(e.target.value);
  };

  // Afficher les détails d'un véhicule
  const showVehiculeDetails = async (vehicule) => {
    setSelectedVehicule(vehicule);
    await loadVehiculeMissions(vehicule.id);
    setShowDetailModal(true);
  };

  // Obtenir le statut d'un véhicule
  const getVehiculeStatus = (vehicule) => {
    if (vehicule.missions_actives_count > 0) {
      return { status: 'EN_MISSION', label: 'En mission', color: 'text-orange-600 bg-orange-100' };
    }
    return { status: 'DISPONIBLE', label: 'Disponible', color: 'text-green-600 bg-green-100' };
  };

  // Obtenir l'icône de statut
  const getStatusIcon = (status) => {
    switch (status) {
      case 'EN_MISSION':
        return <Clock className="h-4 w-4" />;
      case 'DISPONIBLE':
        return <CheckCircle className="h-4 w-4" />;
      default:
        return <XCircle className="h-4 w-4" />;
    }
  };

  // Formater la date
  const formatDate = (date) => {
    if (!date) return 'Aucune';
    return new Date(date).toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    });
  };

  if (!hasPermission('vehicule:read')) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <AlertTriangle className="h-12 w-12 text-red-500 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">Accès non autorisé</h3>
          <p className="text-gray-600">Vous n'avez pas les permissions pour consulter les véhicules.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* En-tête */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <Car className="h-6 w-6" />
            Gestion des Véhicules
          </h1>
          <p className="text-gray-600">Consultation et suivi du parc automobile</p>
        </div>

        <div className="flex gap-2">
          {hasPermission('vehicule:create') && (
            <button
              onClick={() => setShowAddModal(true)}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center gap-2"
            >
              <Plus className="h-4 w-4" />
              Ajouter un véhicule
            </button>
          )}
          <button
            onClick={() => loadVehicules(pagination.page)}
            disabled={loading}
            className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 disabled:opacity-50 flex items-center gap-2"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            Actualiser
          </button>
        </div>
      </div>

      {/* Barre de recherche et filtres */}
      <div className="bg-white p-4 rounded-lg shadow-sm border">
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="flex-1">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
              <input
                type="text"
                placeholder="Rechercher par immatriculation, marque ou modèle..."
                value={searchTerm}
                onChange={handleSearchChange}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Liste des véhicules */}
      <div className="bg-white rounded-lg shadow-sm border overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center h-32">
            <RefreshCw className="h-6 w-6 animate-spin text-blue-500" />
            <span className="ml-2 text-gray-600">Chargement...</span>
          </div>
        ) : vehicules.length === 0 ? (
          <div className="text-center py-12">
            <Car className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">Aucun véhicule trouvé</h3>
            <p className="text-gray-600">
              {searchTerm ? 'Aucun véhicule ne correspond à votre recherche.' : 'Aucun véhicule enregistré.'}
            </p>
            {!searchTerm && hasPermission('vehicule:create') && (
              <button
                onClick={() => setShowAddModal(true)}
                className="mt-4 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center gap-2 mx-auto"
              >
                <Plus className="h-4 w-4" />
                Ajouter le premier véhicule
              </button>
            )}
          </div>
        ) : (
          <>
            {/* Table des véhicules */}
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Véhicule
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Statut
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Missions
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Dernière mission
                    </th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {vehicules.map((vehicule) => {
                    const vehiculeStatus = getVehiculeStatus(vehicule);
                    return (
                      <tr key={vehicule.id} className="hover:bg-gray-50">
                        <td className="px-6 py-4">
                          <div>
                            <div className="font-semibold text-gray-900">
                              {vehicule.immatriculation}
                            </div>
                            <div className="text-sm text-gray-600">
                              {vehicule.marque} {vehicule.modele}
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium ${vehiculeStatus.color}`}>
                            {getStatusIcon(vehiculeStatus.status)}
                            {vehiculeStatus.label}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <div className="text-sm">
                            <div className="text-gray-900">
                              Total: {vehicule.missions_count || 0}
                            </div>
                            <div className="text-gray-600">
                              Actives: {vehicule.missions_actives_count || 0}
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4 text-sm text-gray-600">
                          {formatDate(vehicule.derniere_mission)}
                        </td>
                        <td className="px-6 py-4 text-right">
                          <button
                            onClick={() => showVehiculeDetails(vehicule)}
                            className="text-blue-600 hover:text-blue-800 inline-flex items-center gap-1"
                          >
                            <Eye className="h-4 w-4" />
                            Détails
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {pagination.total_pages > 1 && (
              <div className="bg-gray-50 px-4 py-3 border-t border-gray-200 flex items-center justify-between">
                <div className="text-sm text-gray-700">
                  Affichage de {Math.min((pagination.page - 1) * pagination.per_page + 1, pagination.total)} à{' '}
                  {Math.min(pagination.page * pagination.per_page, pagination.total)} sur {pagination.total} résultats
                </div>
                <div className="flex items-center space-x-2">
                  <button
                    onClick={() => loadVehicules(pagination.page - 1)}
                    disabled={pagination.page <= 1}
                    className="px-3 py-1 border border-gray-300 rounded text-sm disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Précédent
                  </button>
                  <span className="px-3 py-1 text-sm">
                    Page {pagination.page} sur {pagination.total_pages}
                  </span>
                  <button
                    onClick={() => loadVehicules(pagination.page + 1)}
                    disabled={pagination.page >= pagination.total_pages}
                    className="px-3 py-1 border border-gray-300 rounded text-sm disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Suivant
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Modal d'ajout de véhicule */}
      {showAddModal && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-xl max-w-md w-full mx-4">
            <div className="px-6 py-4 border-b border-gray-200">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold text-gray-900">
                  Ajouter un nouveau véhicule
                </h3>
                <button
                  onClick={closeAddModal}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <XCircle className="h-6 w-6" />
                </button>
              </div>
            </div>

            <div className="p-6 space-y-4">
              {/* Immatriculation */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Immatriculation *
                </label>
                <input
                  type="text"
                  value={newVehicule.immatriculation}
                  onChange={(e) => handleFormChange('immatriculation', e.target.value)}
                  placeholder="Ex: 123-ABC-45"
                  className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                    formErrors.immatriculation ? 'border-red-300' : 'border-gray-300'
                  }`}
                  maxLength={20}
                />
                {formErrors.immatriculation && (
                  <p className="mt-1 text-sm text-red-600">{formErrors.immatriculation}</p>
                )}
              </div>

              {/* Marque */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Marque *
                </label>
                <input
                  type="text"
                  value={newVehicule.marque}
                  onChange={(e) => handleFormChange('marque', e.target.value)}
                  placeholder="Ex: Toyota, Renault, etc."
                  className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                    formErrors.marque ? 'border-red-300' : 'border-gray-300'
                  }`}
                  maxLength={50}
                />
                {formErrors.marque && (
                  <p className="mt-1 text-sm text-red-600">{formErrors.marque}</p>
                )}
              </div>

              {/* Modèle */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Modèle
                </label>
                <input
                  type="text"
                  value={newVehicule.modele}
                  onChange={(e) => handleFormChange('modele', e.target.value)}
                  placeholder="Ex: Corolla, Clio, etc. (optionnel)"
                  className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                    formErrors.modele ? 'border-red-300' : 'border-gray-300'
                  }`}
                  maxLength={50}
                />
                {formErrors.modele && (
                  <p className="mt-1 text-sm text-red-600">{formErrors.modele}</p>
                )}
              </div>

              <div className="text-sm text-gray-600">
                * Champs obligatoires
              </div>
            </div>

            <div className="px-6 py-4 border-t border-gray-200 flex justify-end gap-3">
              <button
                onClick={closeAddModal}
                disabled={addLoading}
                className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 disabled:opacity-50"
              >
                Annuler
              </button>
              <button
                onClick={handleAddVehicule}
                disabled={addLoading || !newVehicule.immatriculation.trim() || !newVehicule.marque.trim()}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 flex items-center gap-2"
              >
                {addLoading ? (
                  <>
                    <RefreshCw className="h-4 w-4 animate-spin" />
                    Création...
                  </>
                ) : (
                  <>
                    <Save className="h-4 w-4" />
                    Créer le véhicule
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal de détails */}
      {showDetailModal && selectedVehicule && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-xl max-w-4xl w-full mx-4 max-h-[90vh] overflow-y-auto">
            <div className="px-6 py-4 border-b border-gray-200">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold text-gray-900">
                  Détails du véhicule - {selectedVehicule.immatriculation}
                </h3>
                <button
                  onClick={() => setShowDetailModal(false)}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <XCircle className="h-6 w-6" />
                </button>
              </div>
            </div>

            <div className="p-6 space-y-6">
              {/* Informations du véhicule */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="bg-gray-50 p-4 rounded-lg">
                  <h4 className="font-semibold text-gray-900 mb-3">Informations générales</h4>
                  <div className="space-y-2">
                    <div>
                      <span className="text-sm text-gray-600">Immatriculation:</span>
                      <span className="ml-2 font-medium">{selectedVehicule.immatriculation}</span>
                    </div>
                    <div>
                      <span className="text-sm text-gray-600">Marque:</span>
                      <span className="ml-2 font-medium">{selectedVehicule.marque}</span>
                    </div>
                    <div>
                      <span className="text-sm text-gray-600">Modèle:</span>
                      <span className="ml-2 font-medium">{selectedVehicule.modele || 'Non spécifié'}</span>
                    </div>
                  </div>
                </div>

                <div className="bg-gray-50 p-4 rounded-lg">
                  <h4 className="font-semibold text-gray-900 mb-3">Statistiques</h4>
                  <div className="space-y-2">
                    <div>
                      <span className="text-sm text-gray-600">Total des missions:</span>
                      <span className="ml-2 font-medium">{selectedVehicule.missions_count || 0}</span>
                    </div>
                    <div>
                      <span className="text-sm text-gray-600">Missions actives:</span>
                      <span className="ml-2 font-medium">{selectedVehicule.missions_actives_count || 0}</span>
                    </div>
                    <div>
                      <span className="text-sm text-gray-600">Dernière mission:</span>
                      <span className="ml-2 font-medium">{formatDate(selectedVehicule.derniere_mission)}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Historique des missions */}
              <div>
                <h4 className="font-semibold text-gray-900 mb-3">Historique des missions</h4>
                {vehiculeMissions.length === 0 ? (
                  <div className="text-center py-8 bg-gray-50 rounded-lg">
                    <MapPin className="h-8 w-8 text-gray-400 mx-auto mb-2" />
                    <p className="text-gray-600">Aucune mission enregistrée pour ce véhicule</p>
                  </div>
                ) : (
                  <div className="bg-gray-50 rounded-lg overflow-hidden">
                    <table className="w-full">
                      <thead className="bg-gray-100">
                        <tr>
                          <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Objet
                          </th>
                          <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Période
                          </th>
                          <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Statut
                          </th>
                          <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Transport
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-200">
                        {vehiculeMissions.map((mission) => (
                          <tr key={mission.id}>
                            <td className="px-4 py-3 text-sm font-medium text-gray-900">
                              {mission.objet}
                            </td>
                            <td className="px-4 py-3 text-sm text-gray-600">
                              {formatDate(mission.dateDebut)} - {formatDate(mission.dateFin)}
                            </td>
                            <td className="px-4 py-3">
                              <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                                mission.statut === 'TERMINEE' ? 'bg-green-100 text-green-800' :
                                mission.statut === 'EN_COURS' ? 'bg-blue-100 text-blue-800' :
                                mission.statut === 'CREEE' ? 'bg-yellow-100 text-yellow-800' :
                                'bg-gray-100 text-gray-800'
                              }`}>
                                {mission.statut}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-sm text-gray-600">
                              {mission.moyenTransport}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>

            <div className="px-6 py-4 border-t border-gray-200 flex justify-end">
              <button
                onClick={() => setShowDetailModal(false)}
                className="px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700"
              >
                Fermer
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default VehiculesDirecteur;