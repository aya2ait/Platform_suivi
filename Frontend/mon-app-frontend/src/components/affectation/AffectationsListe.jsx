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

  const applyFilters = () => {
    setPagination(prev => ({ ...prev, page: 1 }));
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
      default: return 'bg-slate-100 text-slate-800';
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
      <div className="min-h-screen bg-slate-50 p-6">
        <div className="max-w-7xl mx-auto">
          {/* Bouton de retour */}
          <div className="mb-6">
            <button
              onClick={handleBackToList}
              className="inline-flex items-center px-4 py-2.5 border border-slate-300 rounded-lg shadow-sm text-sm font-medium text-slate-700 bg-white hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-colors"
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
      </div>
    );
  }

  if (loading && affectations.length === 0) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-slate-50">
        <div className="flex flex-col items-center p-8 rounded-2xl shadow-xl bg-white border border-slate-100">
          <div className="animate-spin rounded-full h-12 w-12 border-2 border-slate-200 border-t-blue-600 mb-4"></div>
          <p className="text-lg font-medium text-slate-700">Chargement...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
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
  }

  // Utiliser les statistiques de l'API ou calculées localement
  const displayStats = statistics || calculateLocalStatistics();

  return (
    <div className="min-h-screen bg-slate-50 p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-slate-800 mb-2">Gestion des Affectations</h1>
          <p className="text-slate-600">Gérez les affectations et leur validation</p>
        </div>

        {/* Statistiques */}
        {displayStats && (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
              <div className="flex items-center">
                <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                  <FileText className="h-6 w-6 text-blue-600" />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-slate-600">Total</p>
                  <p className="text-2xl font-bold text-slate-800">{displayStats.total || 0}</p>
                </div>
              </div>
            </div>
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
              <div className="flex items-center">
                <div className="w-12 h-12 bg-yellow-100 rounded-lg flex items-center justify-center">
                  <Clock className="h-6 w-6 text-yellow-600" />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-slate-600">En attente</p>
                  <p className="text-2xl font-bold text-slate-800">{displayStats.en_attente || 0}</p>
                </div>
              </div>
            </div>
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
              <div className="flex items-center">
                <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
                  <Check className="h-6 w-6 text-green-600" />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-slate-600">Validées</p>
                  <p className="text-2xl font-bold text-slate-800">{displayStats.validees || 0}</p>
                </div>
              </div>
            </div>
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
              <div className="flex items-center">
                <div className="w-12 h-12 bg-red-100 rounded-lg flex items-center justify-center">
                  <X className="h-6 w-6 text-red-600" />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-slate-600">Rejetées</p>
                  <p className="text-2xl font-bold text-slate-800">{displayStats.rejetees || 0}</p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Filtres */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
          <div className="flex items-center mb-4">
            <Filter className="h-5 w-5 text-slate-400 mr-2" />
            <h3 className="text-lg font-semibold text-slate-800">Filtres</h3>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-4 items-end">
            <div>
              <label className="block text-sm font-medium mb-2 text-slate-700">Statut</label>
              <select
                value={filters.statut_validation}
                onChange={(e) => handleFilterChange('statut_validation', e.target.value)}
                className="w-full px-4 py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors text-sm"
              >
                <option value="">Tous les statuts</option>
                <option value="EN_ATTENTE">En attente</option>
                <option value="VALIDEE">Validée</option>
                <option value="REJETEE">Rejetée</option>
              </select>
            </div>
            
            <div>
              <label className="block text-sm font-medium mb-2 text-slate-700">Collaborateur</label>
              <select
                value={filters.collaborateur_id}
                onChange={(e) => handleFilterChange('collaborateur_id', e.target.value)}
                className="w-full px-4 py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors text-sm"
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
              <label className="block text-sm font-medium mb-2 text-slate-700">Mission</label>
              <select
                value={filters.mission_id}
                onChange={(e) => handleFilterChange('mission_id', e.target.value)}
                className="w-full px-4 py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors text-sm"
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
              <label className="block text-sm font-medium mb-2 text-slate-700">Date début</label>
              <input
                type="date"
                value={filters.date_debut}
                onChange={(e) => handleFilterChange('date_debut', e.target.value)}
                className="w-full px-4 py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors text-sm"
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium mb-2 text-slate-700">Date fin</label>
              <input
                type="date"
                value={filters.date_fin}
                onChange={(e) => handleFilterChange('date_fin', e.target.value)}
                className="w-full px-4 py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors text-sm"
              />
            </div>

            <div>
              <button 
                onClick={applyFilters} 
                className="w-full px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg transition-colors flex items-center justify-center gap-2"
              >
                <Search className="w-4 h-4" />
                Rechercher
              </button>
            </div>
          </div>
        </div>

        {/* Table des affectations */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200">
            <h3 className="text-lg font-semibold text-slate-800">
              Affectations ({pagination.total})
            </h3>
          </div>
          
          {affectations.length === 0 ? (
            <div className="text-center py-16">
              <div className="w-16 h-16 mx-auto mb-4 bg-slate-100 rounded-full flex items-center justify-center">
                <FileText className="w-8 h-8 text-slate-400" />
              </div>
              <p className="text-slate-500">Aucune affectation trouvée</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200">
                <thead className="bg-slate-800">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-white uppercase tracking-wider">
                      Collaborateur
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-white uppercase tracking-wider">
                      Mission
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-white uppercase tracking-wider">
                      Montant calculé
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-white uppercase tracking-wider">
                      Statut
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-white uppercase tracking-wider">
                      Date création
                    </th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-white uppercase tracking-wider">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-slate-200">
                  {affectations.map((affectation) => (
                    <tr key={affectation.id} className="hover:bg-slate-50 transition-colors">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center">
                          <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center mr-3">
                            <Users className="h-5 w-5 text-blue-600" />
                          </div>
                          <div>
                            <div className="text-sm font-medium text-slate-900">
                              {affectation.collaborateur?.nom || 'N/A'}
                            </div>
                            <div className="text-sm text-slate-500">
                              {affectation.collaborateur?.matricule || 'N/A'}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center">
                          <div className="w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center mr-3">
                            <Briefcase className="h-5 w-5 text-purple-600" />
                          </div>
                          <div>
                            <div className="text-sm font-medium text-slate-900 max-w-xs truncate">
                              {affectation.mission?.objet || 'N/A'}
                            </div>
                            <div className="text-sm text-slate-500">
                              {formatDate(affectation.mission?.date_debut)} - {formatDate(affectation.mission?.date_fin)}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center">
                          <DollarSign className="h-5 w-5 text-slate-400 mr-2" />
                          <span className="text-sm font-medium text-slate-900">
                            {formatCurrency(affectation.montant_calcule)}
                          </span>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`inline-flex px-2 py-1 text-xs font-medium rounded-full ${getStatusColor(affectation.statut_validation)}`}>
                          {getStatusText(affectation.statut_validation)}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-500">
                        {formatDate(affectation.created_at)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                        <button
                          onClick={() => handleViewAffectation(affectation.id)}
                          className="p-2 text-blue-600 hover:text-blue-900 hover:bg-blue-50 rounded-lg transition-colors inline-flex items-center"
                          title="Gérer"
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
          )}
        </div>

        {/* Pagination */}
        {pagination.total_pages > 1 && (
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <button
                  onClick={() => handlePageChange(pagination.page - 1)}
                  disabled={pagination.page <= 1 || loading}
                  className="px-4 py-2 border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center gap-2"
                >
                  <ChevronLeft className="w-4 h-4" />
                  Précédent
                </button>
                <span className="text-sm text-slate-600">
                  Page {pagination.page} sur {pagination.total_pages} • {pagination.total} éléments
                </span>
                <button
                  onClick={() => handlePageChange(pagination.page + 1)}
                  disabled={pagination.page >= pagination.total_pages || loading}
                  className="px-4 py-2 border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center gap-2"
                >
                  Suivant
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default AffectationListe;