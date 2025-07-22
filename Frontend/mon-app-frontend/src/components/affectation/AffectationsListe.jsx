import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import AffectationManager from './AffectationManager';
import { 
  Search, 
  Filter, 
  Eye, 
  Check, 
  X, 
  ChevronLeft, 
  ChevronRight, 
  Calendar,
  Users,
  Briefcase,
  DollarSign,
  Clock,
  FileText,
  ArrowLeft
} from 'lucide-react';

const AffectationListe = () => {
  const { axiosInstance } = useAuth();
  
  // États principaux
  const [affectations, setAffectations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedAffectationId, setSelectedAffectationId] = useState(null);
  const [showManager, setShowManager] = useState(false);
  
  // États pour les filtres et la pagination
  const [filters, setFilters] = useState({
    statut_validation: '',
    date_debut: '',
    date_fin: '',
    collaborateur_id: '',
    mission_id: ''
  });
  const [pagination, setPagination] = useState({
    page: 1,
    size: 20,
    total: 0,
    total_pages: 0
  });
  
  // États pour les données de référence
  const [collaborateurs, setCollaborateurs] = useState([]);
  const [missions, setMissions] = useState([]);
  const [statistics, setStatistics] = useState(null);

  // Charger les données de référence
  const loadReferenceData = useCallback(async () => {
    try {
      // Essayer de charger les collaborateurs et missions
      const requests = [];
      
      try {
        requests.push(axiosInstance.get('/api/affectations/list/collaborateurs'));
      } catch (err) {
        console.warn('Endpoint collaborateurs non disponible');
      }
      
      try {
        requests.push(axiosInstance.get('/api/affectations/list/missions'));
      } catch (err) {
        console.warn('Endpoint missions non disponible');
      }
      
      // Essayer de charger les statistiques (optionnel)
      try {
        requests.push(axiosInstance.get('/api/affectations/list/statistics'));
      } catch (err) {
        console.warn('Endpoint statistics non disponible, sera ignoré');
      }
      
      if (requests.length > 0) {
        const responses = await Promise.allSettled(requests);
        
        // Traiter les réponses selon leur ordre
        let responseIndex = 0;
        
        // Collaborateurs
        if (responses[responseIndex] && responses[responseIndex].status === 'fulfilled') {
          setCollaborateurs(responses[responseIndex].value.data || []);
        }
        responseIndex++;
        
        // Missions
        if (responses[responseIndex] && responses[responseIndex].status === 'fulfilled') {
          setMissions(responses[responseIndex].value.data || []);
        }
        responseIndex++;
        
        // Statistiques (optionnel)
        if (responses[responseIndex] && responses[responseIndex].status === 'fulfilled') {
          setStatistics(responses[responseIndex].value.data?.data || null);
        }
      }
    } catch (err) {
      console.error('Erreur lors du chargement des données de référence:', err);
    }
  }, [axiosInstance]);

  // Normaliser les données d'affectation pour correspondre au format attendu
  const normalizeAffectationData = (affectation) => {
    return {
      ...affectation,
      // Normaliser les noms des propriétés
      montant_calcule: affectation.montantCalcule || affectation.montant_calcule || 0,
      
      // Normaliser les objets liés
      collaborateur: affectation.collaborateur_rel || affectation.collaborateur || {},
      mission: affectation.mission_rel ? {
        ...affectation.mission_rel,
        date_debut: affectation.mission_rel.dateDebut || affectation.mission_rel.date_debut,
        date_fin: affectation.mission_rel.dateFin || affectation.mission_rel.date_fin
      } : (affectation.mission || {})
    };
  };

  // Charger les affectations
  const loadAffectations = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      
      const params = new URLSearchParams({
        page: pagination.page.toString(),
        size: pagination.size.toString()
      });
      
      // Ajouter les filtres s'ils sont définis
      Object.entries(filters).forEach(([key, value]) => {
        if (value) {
          params.append(key, value);
        }
      });
      
      const response = await axiosInstance.get(`/api/affectations/liste?${params}`);
      const data = response.data;
      
      // Normaliser les données d'affectation
      const normalizedAffectations = (data.affectations || []).map(normalizeAffectationData);
      
      setAffectations(normalizedAffectations);
      setPagination(prev => ({
        ...prev,
        total: data.total || 0,
        total_pages: data.total_pages || 0
      }));
    } catch (err) {
      console.error('Erreur lors du chargement des affectations:', err);
      setError('Erreur lors du chargement des affectations');
    } finally {
      setLoading(false);
    }
  }, [axiosInstance, pagination.page, pagination.size, filters]);

  // Gestionnaires d'événements
  const handleFilterChange = (key, value) => {
    setFilters(prev => ({ ...prev, [key]: value }));
    setPagination(prev => ({ ...prev, page: 1 })); // Reset à la page 1
  };

  const handlePageChange = (newPage) => {
    setPagination(prev => ({ ...prev, page: newPage }));
  };

  const handleViewAffectation = (affectationId) => {
    setSelectedAffectationId(affectationId);
    setShowManager(true);
  };

  const handleBackToList = () => {
    setShowManager(false);
    setSelectedAffectationId(null);
    // Recharger la liste pour refléter les modifications
    loadAffectations();
    loadReferenceData();
  };

  // Formatage des données
  const formatCurrency = (amount) => {
    const numAmount = parseFloat(amount) || 0;
    return new Intl.NumberFormat('fr-FR', {
      style: 'currency',
      currency: 'MAD'
    }).format(numAmount);
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleDateString('fr-FR');
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'VALIDEE': return 'bg-green-100 text-green-800';
      case 'REJETEE': return 'bg-red-100 text-red-800';
      case 'EN_ATTENTE': return 'bg-yellow-100 text-yellow-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusText = (status) => {
    switch (status) {
      case 'VALIDEE': return 'Validée';
      case 'REJETEE': return 'Rejetée';
      case 'EN_ATTENTE': return 'En attente';
      default: return status;
    }
  };

  // Calcul des statistiques à partir des données locales si l'API n'est pas disponible
  const calculateLocalStatistics = () => {
    if (!affectations.length) return null;
    
    const stats = {
      total: affectations.length,
      en_attente: affectations.filter(a => a.statut_validation === 'EN_ATTENTE').length,
      validees: affectations.filter(a => a.statut_validation === 'VALIDEE').length,
      rejetees: affectations.filter(a => a.statut_validation === 'REJETEE').length
    };
    
    return stats;
  };

  // Effets
  useEffect(() => {
    if (!showManager) {
      loadReferenceData();
    }
  }, [loadReferenceData, showManager]);

  useEffect(() => {
    if (!showManager) {
      loadAffectations();
    }
  }, [loadAffectations, showManager]);

  // Affichage du gestionnaire d'affectation
  if (showManager && selectedAffectationId) {
    return (
      <div>
        {/* Bouton de retour */}
        <div className="mb-4">
          <button
            onClick={handleBackToList}
            className="inline-flex items-center px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Retour à la liste
          </button>
        </div>
        
        {/* Composant AffectationManager */}
        <AffectationManager 
          affectationId={selectedAffectationId}
          onBack={handleBackToList}
        />
      </div>
    );
  }

  if (loading && affectations.length === 0) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  // Utiliser les statistiques de l'API ou calculées localement
  const displayStats = statistics || calculateLocalStatistics();

  return (
    <div className="max-w-7xl mx-auto p-6">
      {/* En-tête avec statistiques */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-6">Gestion des Affectations</h1>
        
        {displayStats && (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
            <div className="bg-white rounded-lg shadow p-6">
              <div className="flex items-center">
                <FileText className="h-8 w-8 text-blue-600" />
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">Total</p>
                  <p className="text-2xl font-semibold text-gray-900">{displayStats.total || 0}</p>
                </div>
              </div>
            </div>
            <div className="bg-white rounded-lg shadow p-6">
              <div className="flex items-center">
                <Clock className="h-8 w-8 text-yellow-600" />
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">En attente</p>
                  <p className="text-2xl font-semibold text-gray-900">{displayStats.en_attente || 0}</p>
                </div>
              </div>
            </div>
            <div className="bg-white rounded-lg shadow p-6">
              <div className="flex items-center">
                <Check className="h-8 w-8 text-green-600" />
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">Validées</p>
                  <p className="text-2xl font-semibold text-gray-900">{displayStats.validees || 0}</p>
                </div>
              </div>
            </div>
            <div className="bg-white rounded-lg shadow p-6">
              <div className="flex items-center">
                <X className="h-8 w-8 text-red-600" />
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">Rejetées</p>
                  <p className="text-2xl font-semibold text-gray-900">{displayStats.rejetees || 0}</p>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Filtres */}
      <div className="bg-white rounded-lg shadow mb-6 p-6">
        <div className="flex items-center mb-4">
          <Filter className="h-5 w-5 text-gray-400 mr-2" />
          <h3 className="text-lg font-medium text-gray-900">Filtres</h3>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Statut</label>
            <select
              value={filters.statut_validation}
              onChange={(e) => handleFilterChange('statut_validation', e.target.value)}
              className="w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
            >
              <option value="">Tous les statuts</option>
              <option value="EN_ATTENTE">En attente</option>
              <option value="VALIDEE">Validée</option>
              <option value="REJETEE">Rejetée</option>
            </select>
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Collaborateur</label>
            <select
              value={filters.collaborateur_id}
              onChange={(e) => handleFilterChange('collaborateur_id', e.target.value)}
              className="w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
            >
              <option value="">Tous les collaborateurs</option>
              {collaborateurs.map(collab => (
                <option key={collab.id} value={collab.id}>
                  {collab.nom || 'N/A'} ({collab.matricule || 'N/A'})
                </option>
              ))}
            </select>
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Mission</label>
            <select
              value={filters.mission_id}
              onChange={(e) => handleFilterChange('mission_id', e.target.value)}
              className="w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
            >
              <option value="">Toutes les missions</option>
              {missions.map(mission => (
                <option key={mission.id} value={mission.id}>
                  {mission.objet || 'N/A'}
                </option>
              ))}
            </select>
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Date début</label>
            <input
              type="date"
              value={filters.date_debut}
              onChange={(e) => handleFilterChange('date_debut', e.target.value)}
              className="w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Date fin</label>
            <input
              type="date"
              value={filters.date_fin}
              onChange={(e) => handleFilterChange('date_fin', e.target.value)}
              className="w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
            />
          </div>
        </div>
      </div>

      {/* Messages d'erreur */}
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-md p-4 mb-6">
          <div className="flex">
            <X className="h-5 w-5 text-red-400" />
            <div className="ml-3">
              <h3 className="text-sm font-medium text-red-800">Erreur</h3>
              <div className="mt-2 text-sm text-red-700">{error}</div>
            </div>
          </div>
        </div>
      )}

      {/* Table des affectations */}
      <div className="bg-white shadow rounded-lg">
        <div className="px-6 py-4 border-b border-gray-200">
          <h3 className="text-lg font-medium text-gray-900">
            Affectations ({pagination.total})
          </h3>
        </div>
        
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Collaborateur
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Mission
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Montant calculé
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Statut
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Date création
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {affectations.map((affectation) => (
                <tr key={affectation.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center">
                      <Users className="h-5 w-5 text-gray-400 mr-3" />
                      <div>
                        <div className="text-sm font-medium text-gray-900">
                          {affectation.collaborateur?.nom || 'N/A'}
                        </div>
                        <div className="text-sm text-gray-500">
                          {affectation.collaborateur?.matricule || 'N/A'}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center">
                      <Briefcase className="h-5 w-5 text-gray-400 mr-3" />
                      <div>
                        <div className="text-sm font-medium text-gray-900 max-w-xs truncate">
                          {affectation.mission?.objet || 'N/A'}
                        </div>
                        <div className="text-sm text-gray-500">
                          {formatDate(affectation.mission?.date_debut)} - {formatDate(affectation.mission?.date_fin)}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center">
                      <DollarSign className="h-5 w-5 text-gray-400 mr-2" />
                      <span className="text-sm font-medium text-gray-900">
                        {formatCurrency(affectation.montant_calcule)}
                      </span>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getStatusColor(affectation.statut_validation)}`}>
                      {getStatusText(affectation.statut_validation)}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {formatDate(affectation.created_at)}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                    <button
                      onClick={() => handleViewAffectation(affectation.id)}
                      className="text-blue-600 hover:text-blue-900 inline-flex items-center"
                    >
                      <Eye className="h-4 w-4 mr-1" />
                      Gérer
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {pagination.total_pages > 1 && (
          <div className="bg-white px-4 py-3 flex items-center justify-between border-t border-gray-200 sm:px-6">
            <div className="flex-1 flex justify-between sm:hidden">
              <button
                onClick={() => handlePageChange(pagination.page - 1)}
                disabled={pagination.page <= 1}
                className="relative inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50"
              >
                Précédent
              </button>
              <button
                onClick={() => handlePageChange(pagination.page + 1)}
                disabled={pagination.page >= pagination.total_pages}
                className="ml-3 relative inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50"
              >
                Suivant
              </button>
            </div>
            <div className="hidden sm:flex-1 sm:flex sm:items-center sm:justify-between">
              <div>
                <p className="text-sm text-gray-700">
                  Page <span className="font-medium">{pagination.page}</span> sur{' '}
                  <span className="font-medium">{pagination.total_pages}</span> ({pagination.total} résultats)
                </p>
              </div>
              <div>
                <nav className="relative z-0 inline-flex rounded-md shadow-sm -space-x-px">
                  <button
                    onClick={() => handlePageChange(pagination.page - 1)}
                    disabled={pagination.page <= 1}
                    className="relative inline-flex items-center px-2 py-2 rounded-l-md border border-gray-300 bg-white text-sm font-medium text-gray-500 hover:bg-gray-50 disabled:opacity-50"
                  >
                    <ChevronLeft className="h-5 w-5" />
                  </button>
                  <button
                    onClick={() => handlePageChange(pagination.page + 1)}
                    disabled={pagination.page >= pagination.total_pages}
                    className="relative inline-flex items-center px-2 py-2 rounded-r-md border border-gray-300 bg-white text-sm font-medium text-gray-500 hover:bg-gray-50 disabled:opacity-50"
                  >
                    <ChevronRight className="h-5 w-5" />
                  </button>
                </nav>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default AffectationListe;