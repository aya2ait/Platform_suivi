import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { 
  Plus, 
  Search, 
  Filter, 
  Edit, 
  Trash2, 
  Users, 
  UserCheck, 
  UserX, 
  ChevronLeft, 
  ChevronRight,
  Eye,
  ToggleLeft,
  ToggleRight
} from 'lucide-react';

const CollaborateurManagement = () => {
  const { axiosInstance, hasPermission, user } = useAuth();
  
  // États principaux
  const [collaborateurs, setCollaborateurs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  
  // États de pagination
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize] = useState(10);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  
  // États de filtres
  const [filters, setFilters] = useState({
    nom: '',
    matricule: '',
    type_collaborateur_id: '',
    disponible: '',
    search: ''
  });
  
  // États pour les modales
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showViewModal, setShowViewModal] = useState(false);
  const [selectedCollaborateur, setSelectedCollaborateur] = useState(null);
  
  // États pour les données de référence
  const [typesCollaborateur, setTypesCollaborateur] = useState([]);
  const [tauxIndemnites, setTauxIndemnites] = useState([]);
  const [stats, setStats] = useState(null);
  
  // Formulaire
  const [formData, setFormData] = useState({
    nom: '',
    matricule: '',
    type_collaborateur_id: '',
    taux_indemnite_id: '',
    disponible: true,
    login: '',
    mot_de_passe: '',
    role: 'COLLABORATEUR'
  });

  // Charger les données de référence
  const loadReferenceData = useCallback(async () => {
    try {
      const [typesRes, tauxRes] = await Promise.all([
        axiosInstance.get('/collaborateurs/gestion/reference/types-collaborateur'),
        axiosInstance.get('/collaborateurs/gestion/reference/taux-indemnites')
      ]);
      
      setTypesCollaborateur(typesRes.data);
      setTauxIndemnites(tauxRes.data);
    } catch (err) {
      console.error('Erreur lors du chargement des données de référence:', err);
      setError('Impossible de charger les données de référence.');
    }
  }, [axiosInstance]);

  // Charger les collaborateurs
  const loadCollaborateurs = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const params = new URLSearchParams({
        page: currentPage.toString(),
        size: pageSize.toString(),
        ...(filters.nom && { nom: filters.nom }),
        ...(filters.matricule && { matricule: filters.matricule }),
        ...(filters.type_collaborateur_id && { type_collaborateur_id: filters.type_collaborateur_id }),
        ...(filters.disponible !== '' && { disponible: filters.disponible }),
        ...(filters.search && { search: filters.search })
      });

      const response = await axiosInstance.get(`/collaborateurs/gestion/?${params}`);
      
      setCollaborateurs(response.data.collaborateurs);
      setTotalPages(response.data.pages);
      setTotalItems(response.data.total);
    } catch (err) {
      setError('Erreur lors du chargement des collaborateurs');
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [axiosInstance, currentPage, pageSize, filters]);

  // Charger les statistiques
  const loadStats = useCallback(async () => {
    try {
      const response = await axiosInstance.get('/collaborateurs/gestion/analytics/stats');
      setStats(response.data);
    } catch (err) {
      console.error('Erreur lors du chargement des statistiques:', err);
    }
  }, [axiosInstance]);

  // Effets
  useEffect(() => {
    loadReferenceData();
    loadStats();
  }, [loadReferenceData, loadStats]);

  useEffect(() => {
    loadCollaborateurs();
  }, [loadCollaborateurs]);

  // Gestionnaires d'événements
  const handleFilterChange = (field, value) => {
    setFilters(prev => ({ ...prev, [field]: value }));
    setCurrentPage(1);
  };

  const handleFormChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const resetForm = () => {
    setFormData({
      nom: '',
      matricule: '',
      type_collaborateur_id: '',
      taux_indemnite_id: '',
      disponible: true,
      login: '',
      mot_de_passe: '',
      role: 'COLLABORATEUR'
    });
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    setError(null);
    try {
      await axiosInstance.post('/collaborateurs/gestion/', formData);
      setShowCreateModal(false);
      resetForm();
      loadCollaborateurs();
      loadStats();
    } catch (err) {
      setError('Erreur lors de la création du collaborateur. Vérifiez les données saisies.');
      console.error(err);
    }
  };

  const handleEdit = async (e) => {
    e.preventDefault();
    setError(null);
    try {
      await axiosInstance.put(`/collaborateurs/gestion/${selectedCollaborateur.id}`, formData);
      setShowEditModal(false);
      resetForm();
      setSelectedCollaborateur(null);
      loadCollaborateurs();
      loadStats();
    } catch (err) {
      setError('Erreur lors de la modification du collaborateur. Vérifiez les données saisies.');
      console.error(err);
    }
  };

  const handleDelete = async (id) => {
    if (window.confirm('Êtes-vous sûr de vouloir supprimer ce collaborateur ? Cette action est irréversible.')) {
      setError(null);
      try {
        await axiosInstance.delete(`/collaborateurs/gestion/${id}`);
        loadCollaborateurs();
        loadStats();
      } catch (err) {
        setError('Erreur lors de la suppression du collaborateur. Il peut être lié à d\'autres enregistrements.');
        console.error(err);
      }
    }
  };

  const handleToggleAvailability = async (id) => {
    setError(null);
    try {
      await axiosInstance.patch(`/collaborateurs/gestion/${id}/toggle-availability`);
      loadCollaborateurs();
      loadStats();
    } catch (err) {
      setError('Erreur lors du changement de disponibilité.');
      console.error(err);
    }
  };

  const openEditModal = (collaborateur) => {
    setSelectedCollaborateur(collaborateur);
    setFormData({
      nom: collaborateur.nom,
      matricule: collaborateur.matricule,
      type_collaborateur_id: collaborateur.type_collaborateur_id,
      taux_indemnite_id: collaborateur.taux_indemnite_id,
      disponible: collaborateur.disponible,
      login: collaborateur.utilisateur_rel?.login || '',
      mot_de_passe: '',
      role: collaborateur.utilisateur_rel?.role || 'COLLABORATEUR'
    });
    setShowEditModal(true);
  };

  const openViewModal = (collaborateur) => {
    setSelectedCollaborateur(collaborateur);
    setShowViewModal(true);
  };

  if (!hasPermission('MANAGE_COLLABORATEURS')) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-slate-50">
        <div className="text-center p-8 rounded-2xl shadow-xl bg-white border border-slate-100 max-w-md">
          <div className="w-16 h-16 mx-auto mb-4 bg-red-100 rounded-full flex items-center justify-center">
            <svg className="w-8 h-8 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z"></path>
            </svg>
          </div>
          <h3 className="text-xl font-semibold mb-2 text-slate-800">Accès Refusé</h3>
          <p className="text-slate-600">Vous n'avez pas les permissions nécessaires pour gérer les collaborateurs.</p>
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

  if (error) return (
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
          <h1 className="text-3xl font-bold text-slate-800 mb-2">Gestion des Collaborateurs</h1>
          <p className="text-slate-600">Direction: {user?.direction_nom}</p>
        </div>

        {/* Statistiques */}
        {stats && (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-6">
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 flex items-center">
              <div className="p-3 rounded-full bg-blue-50 mr-4">
                <Users className="h-6 w-6 text-blue-600" />
              </div>
              <div>
                <p className="text-sm font-medium text-slate-600">Total</p>
                <p className="text-2xl font-bold text-slate-900">{stats.total_collaborateurs}</p>
              </div>
            </div>
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 flex items-center">
              <div className="p-3 rounded-full bg-emerald-50 mr-4">
                <UserCheck className="h-6 w-6 text-emerald-600" />
              </div>
              <div>
                <p className="text-sm font-medium text-slate-600">Disponibles</p>
                <p className="text-2xl font-bold text-slate-900">{stats.collaborateurs_disponibles}</p>
              </div>
            </div>
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 flex items-center">
              <div className="p-3 rounded-full bg-red-50 mr-4">
                <UserX className="h-6 w-6 text-red-600" />
              </div>
              <div>
                <p className="text-sm font-medium text-slate-600">Indisponibles</p>
                <p className="text-2xl font-bold text-slate-900">{stats.collaborateurs_indisponibles}</p>
              </div>
            </div>
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 flex items-center">
              <div className="p-3 rounded-full bg-purple-50 mr-4">
                <Filter className="h-6 w-6 text-purple-600" />
              </div>
              <div>
                <p className="text-sm font-medium text-slate-600">Types</p>
                <p className="text-2xl font-bold text-slate-900">{Object.keys(stats.repartition_par_type).length}</p>
              </div>
            </div>
          </div>
        )}

        {/* Filtres et Actions */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
          <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4 mb-6">
            <button
              onClick={() => { setShowCreateModal(true); resetForm(); }}
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-medium rounded-lg transition-colors flex items-center gap-2"
            >
              <Plus className="h-4 w-4" />
              Nouveau Collaborateur
            </button>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 h-4 w-4" />
              <input
                type="text"
                placeholder="Rechercher..."
                value={filters.search}
                onChange={(e) => handleFilterChange('search', e.target.value)}
                className="w-full pl-10 px-4 py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors text-sm"
              />
            </div>
            
            <select
              value={filters.type_collaborateur_id}
              onChange={(e) => handleFilterChange('type_collaborateur_id', e.target.value)}
              className="px-4 py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors text-sm"
            >
              <option value="">Tous les types</option>
              {typesCollaborateur.map(type => (
                <option key={type.id} value={type.id}>{type.nom}</option>
              ))}
            </select>
            
            <select
              value={filters.disponible}
              onChange={(e) => handleFilterChange('disponible', e.target.value)}
              className="px-4 py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors text-sm"
            >
              <option value="">Tous</option>
              <option value="true">Disponibles</option>
              <option value="false">Indisponibles</option>
            </select>
          </div>
        </div>

        {/* Message d'erreur */}
        {error && (
          <div className="bg-red-50 border border-red-200 rounded-xl p-4 text-red-700">
            {error}
          </div>
        )}

        {/* Tableau des collaborateurs */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
          {collaborateurs.length === 0 ? (
            <div className="text-center py-16">
              <div className="w-16 h-16 mx-auto mb-4 bg-slate-100 rounded-full flex items-center justify-center">
                <Users className="w-8 h-8 text-slate-400" />
              </div>
              <p className="text-slate-500">Aucun collaborateur trouvé</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200">
                <thead className="bg-slate-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">
                      Collaborateur
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">
                      Matricule
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">
                      Type
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">
                      Login
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">
                      Statut
                    </th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-slate-500 uppercase tracking-wider">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-slate-200">
                  {collaborateurs.map(collaborateur => (
                    <tr key={collaborateur.id} className="hover:bg-slate-50 transition-colors">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm font-medium text-slate-900">
                          {collaborateur.nom}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-500">
                        {collaborateur.matricule}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-500">
                        {collaborateur.type_collaborateur_rel?.nom || 'N/A'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-500">
                        {collaborateur.utilisateur_rel?.login || '-'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`inline-flex px-2 py-1 text-xs font-medium rounded-full ${
                          collaborateur.disponible 
                            ? 'bg-emerald-100 text-emerald-800' 
                            : 'bg-red-100 text-red-800'
                        }`}>
                          {collaborateur.disponible ? 'Disponible' : 'Indisponible'}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => openViewModal(collaborateur)}
                            className="p-2 text-blue-600 hover:text-blue-900 hover:bg-blue-50 rounded-lg transition-colors"
                            title="Voir les détails"
                          >
                            <Eye className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => openEditModal(collaborateur)}
                            className="p-2 text-indigo-600 hover:text-indigo-900 hover:bg-indigo-50 rounded-lg transition-colors"
                            title="Modifier"
                          >
                            <Edit className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => handleToggleAvailability(collaborateur.id)}
                            className={`p-2 rounded-lg transition-colors ${
                              collaborateur.disponible 
                                ? 'text-orange-600 hover:text-orange-900 hover:bg-orange-50' 
                                : 'text-green-600 hover:text-green-900 hover:bg-green-50'
                            }`}
                            title={collaborateur.disponible ? 'Rendre indisponible' : 'Rendre disponible'}
                          >
                            {collaborateur.disponible ? (
                              <ToggleRight className="h-4 w-4" />
                            ) : (
                              <ToggleLeft className="h-4 w-4" />
                            )}
                          </button>
                          <button
                            onClick={() => handleDelete(collaborateur.id)}
                            className="p-2 text-red-600 hover:text-red-900 hover:bg-red-50 rounded-lg transition-colors"
                            title="Supprimer"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <button
                  onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                  disabled={currentPage === 1}
                  className="px-4 py-2 border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center gap-2"
                >
                  <ChevronLeft className="w-4 h-4" />
                  Précédent
                </button>
                <span className="text-sm text-slate-600">
                  Page {currentPage} sur {totalPages} • {totalItems} éléments
                </span>
                <button
                  onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                  disabled={currentPage === totalPages}
                  className="px-4 py-2 border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center gap-2"
                >
                  Suivant
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Modal de création */}
        {showCreateModal && (
          <div className="fixed inset-0 bg-slate-600 bg-opacity-50 overflow-y-auto h-full w-full z-50 flex justify-center items-center p-4">
            <div className="relative p-6 border w-full max-w-md shadow-xl rounded-2xl bg-white">
              <div className="mt-3">
                <h3 className="text-xl font-semibold text-slate-800 mb-6">Nouveau Collaborateur</h3>
                <form onSubmit={handleCreate} className="space-y-4">
                  <div>
                    <label htmlFor="create-nom" className="block text-sm font-medium text-slate-700 mb-2">Nom</label>
                    <input
                      id="create-nom"
                      type="text"
                      required
                      value={formData.nom}
                      onChange={(e) => handleFormChange('nom', e.target.value)}
                      className="w-full px-4 py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                    />
                  </div>
                  
                  <div>
                    <label htmlFor="create-matricule" className="block text-sm font-medium text-slate-700 mb-2">Matricule</label>
                    <input
                      id="create-matricule"
                      type="text"
                      required
                      value={formData.matricule}
                      onChange={(e) => handleFormChange('matricule', e.target.value)}
                      className="w-full px-4 py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                    />
                  </div>
                  
                  <div>
                    <label htmlFor="create-type" className="block text-sm font-medium text-slate-700 mb-2">Type</label>
                    <select
                      id="create-type"
                      required
                      value={formData.type_collaborateur_id}
                      onChange={(e) => handleFormChange('type_collaborateur_id', e.target.value)}
                      className="w-full px-4 py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                    >
                      <option value="">Sélectionner un type</option>
                      {typesCollaborateur.map(type => (
                        <option key={type.id} value={type.id}>{type.nom}</option>
                      ))}
                    </select>
                  </div>
                  
                  <div>
                    <label htmlFor="create-taux" className="block text-sm font-medium text-slate-700 mb-2">Taux d'indemnité</label>
                    <select
                      id="create-taux"
                      required
                      value={formData.taux_indemnite_id}
                      onChange={(e) => handleFormChange('taux_indemnite_id', e.target.value)}
                      className="w-full px-4 py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                    >
                      <option value="">Sélectionner un taux</option>
                      {tauxIndemnites.map(taux => (
                        <option key={taux.id} value={taux.id}>
                          {taux.type_collaborateur_nom} - Déjeuner: {taux.tauxDejeuner}€
                        </option>
                      ))}
                    </select>
                  </div>
                  
                  <div>
                    <label htmlFor="create-login" className="block text-sm font-medium text-slate-700 mb-2">Login</label>
                    <input
                      id="create-login"
                      type="text"
                      required
                      value={formData.login}
                      onChange={(e) => handleFormChange('login', e.target.value)}
                      className="w-full px-4 py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                    />
                  </div>
                  
                  <div>
                    <label htmlFor="create-password" className="block text-sm font-medium text-slate-700 mb-2">Mot de passe</label>
                    <input
                      id="create-password"
                      type="password"
                      required
                      value={formData.mot_de_passe}
                      onChange={(e) => handleFormChange('mot_de_passe', e.target.value)}
                      className="w-full px-4 py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                    />
                  </div>
                  
                  <div className="flex items-center">
                    <input
                      id="create-disponible"
                      type="checkbox"
                      checked={formData.disponible}
                      onChange={(e) => handleFormChange('disponible', e.target.checked)}
                      className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-slate-300 rounded"
                    />
                    <label htmlFor="create-disponible" className="ml-2 block text-sm text-slate-900">Disponible</label>
                  </div>
                  
                  <div className="flex justify-end space-x-3 pt-6">
                    <button
                      type="button"
                      onClick={() => {
                        setShowCreateModal(false);
                        resetForm();
                      }}
                      className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
                    >
                      Annuler
                    </button>
                    <button
                      type="submit"
                      className="px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors"
                    >
                      Créer
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        )}

        {/* Modal d'édition */}
        {showEditModal && selectedCollaborateur && (
          <div className="fixed inset-0 bg-slate-600 bg-opacity-50 overflow-y-auto h-full w-full z-50 flex justify-center items-center p-4">
            <div className="relative p-6 border w-full max-w-md shadow-xl rounded-2xl bg-white">
              <div className="mt-3">
                <h3 className="text-xl font-semibold text-slate-800 mb-6">Modifier le Collaborateur</h3>
                <form onSubmit={handleEdit} className="space-y-4">
                  <div>
                    <label htmlFor="edit-nom" className="block text-sm font-medium text-slate-700 mb-2">Nom</label>
                    <input
                      id="edit-nom"
                      type="text"
                      value={formData.nom}
                      onChange={(e) => handleFormChange('nom', e.target.value)}
                      className="w-full px-4 py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                    />
                  </div>
                  
                  <div>
                    <label htmlFor="edit-matricule" className="block text-sm font-medium text-slate-700 mb-2">Matricule</label>
                    <input
                      id="edit-matricule"
                      type="text"
                      value={formData.matricule}
                      onChange={(e) => handleFormChange('matricule', e.target.value)}
                      className="w-full px-4 py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                    />
                  </div>
                  
                  <div>
                    <label htmlFor="edit-type" className="block text-sm font-medium text-slate-700 mb-2">Type</label>
                    <select
                      id="edit-type"
                      value={formData.type_collaborateur_id}
                      onChange={(e) => handleFormChange('type_collaborateur_id', e.target.value)}
                      className="w-full px-4 py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                    >
                      <option value="">Sélectionner un type</option>
                      {typesCollaborateur.map(type => (
                        <option key={type.id} value={type.id}>{type.nom}</option>
                      ))}
                    </select>
                  </div>
                  
                  <div>
                    <label htmlFor="edit-taux" className="block text-sm font-medium text-slate-700 mb-2">Taux d'indemnité</label>
                    <select
                      id="edit-taux"
                      value={formData.taux_indemnite_id}
                      onChange={(e) => handleFormChange('taux_indemnite_id', e.target.value)}
                      className="w-full px-4 py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                    >
                      <option value="">Sélectionner un taux</option>
                      {tauxIndemnites.map(taux => (
                        <option key={taux.id} value={taux.id}>
                          {taux.type_collaborateur_nom} - Déjeuner: {taux.tauxDejeuner}€
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label htmlFor="edit-login" className="block text-sm font-medium text-slate-700 mb-2">Login</label>
                    <input
                      id="edit-login"
                      type="text"
                      value={formData.login}
                      onChange={(e) => handleFormChange('login', e.target.value)}
                      className="w-full px-4 py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                    />
                  </div>
                  
                  <div>
                    <label htmlFor="edit-password" className="block text-sm font-medium text-slate-700 mb-2">Nouveau Mot de passe</label>
                    <input
                      id="edit-password"
                      type="password"
                      value={formData.mot_de_passe}
                      onChange={(e) => handleFormChange('mot_de_passe', e.target.value)}
                      className="w-full px-4 py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                      placeholder="Laisser vide si inchangé"
                    />
                    <p className="text-xs text-slate-500 mt-1">Laissez vide pour ne pas changer le mot de passe</p>
                  </div>

                  <div className="flex items-center">
                    <input
                      id="edit-disponible"
                      type="checkbox"
                      checked={formData.disponible}
                      onChange={(e) => handleFormChange('disponible', e.target.checked)}
                      className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-slate-300 rounded"
                    />
                    <label htmlFor="edit-disponible" className="ml-2 block text-sm text-slate-900">Disponible</label>
                  </div>
                  
                  <div className="flex justify-end space-x-3 pt-6">
                    <button
                      type="button"
                      onClick={() => {
                        setShowEditModal(false);
                        resetForm();
                        setSelectedCollaborateur(null);
                      }}
                      className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
                    >
                      Annuler
                    </button>
                    <button
                      type="submit"
                      className="px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors"
                    >
                      Mettre à jour
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        )}

        {/* Modal de visualisation */}
        {showViewModal && selectedCollaborateur && (
          <div className="fixed inset-0 bg-slate-600 bg-opacity-50 overflow-y-auto h-full w-full z-50 flex justify-center items-center p-4">
            <div className="relative p-6 border w-full max-w-md shadow-xl rounded-2xl bg-white">
              <div className="mt-3">
                <h3 className="text-xl font-semibold text-slate-800 mb-6">Détails du Collaborateur</h3>
                <div className="space-y-4 text-slate-700">
                  <div className="flex justify-between">
                    <span className="font-medium text-slate-600">Nom:</span>
                    <span className="text-slate-900">{selectedCollaborateur.nom}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="font-medium text-slate-600">Matricule:</span>
                    <span className="text-slate-900">{selectedCollaborateur.matricule}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="font-medium text-slate-600">Type:</span>
                    <span className="text-slate-900">{selectedCollaborateur.type_collaborateur_rel?.nom || 'N/A'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="font-medium text-slate-600">Taux d'indemnité:</span>
                    <span className="text-slate-900">{selectedCollaborateur.taux_indemnite_rel ? `${selectedCollaborateur.taux_indemnite_rel.type_collaborateur_nom} - Déjeuner: ${selectedCollaborateur.taux_indemnite_rel.tauxDejeuner}€` : 'N/A'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="font-medium text-slate-600">Login:</span>
                    <span className="text-slate-900">{selectedCollaborateur.utilisateur_rel?.login || '-'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="font-medium text-slate-600">Statut:</span>
                    <span className={`font-semibold ${selectedCollaborateur.disponible ? 'text-emerald-600' : 'text-red-600'}`}>
                      {selectedCollaborateur.disponible ? 'Disponible' : 'Indisponible'}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="font-medium text-slate-600">Créé le:</span>
                    <span className="text-slate-900">{new Date(selectedCollaborateur.created_at).toLocaleDateString()}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="font-medium text-slate-600">Mis à jour le:</span>
                    <span className="text-slate-900">{new Date(selectedCollaborateur.updated_at).toLocaleDateString()}</span>
                  </div>
                </div>
                <div className="flex justify-end pt-6">
                  <button
                    type="button"
                    onClick={() => setShowViewModal(false)}
                    className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
                  >
                    Fermer
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default CollaborateurManagement;