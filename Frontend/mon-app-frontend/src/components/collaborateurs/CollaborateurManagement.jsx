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
      mot_de_passe: '', // Password should not be pre-filled for security reasons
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
      <div className="p-6">
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <p className="text-red-700">Vous n'avez pas les permissions nécessaires pour gérer les collaborateurs.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900 mb-2">Gestion des Collaborateurs</h1>
        <p className="text-gray-600">Direction: {user?.direction_nom}</p>
      </div>

      {/* Statistiques */}
      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
          <div className="bg-blue-50 p-4 rounded-lg flex items-center">
            <Users className="h-8 w-8 text-blue-600 flex-shrink-0" />
            <div className="ml-3">
              <p className="text-sm font-medium text-blue-600">Total</p>
              <p className="text-2xl font-bold text-blue-900">{stats.total_collaborateurs}</p>
            </div>
          </div>
          <div className="bg-green-50 p-4 rounded-lg flex items-center">
            <UserCheck className="h-8 w-8 text-green-600 flex-shrink-0" />
            <div className="ml-3">
              <p className="text-sm font-medium text-green-600">Disponibles</p>
              <p className="text-2xl font-bold text-green-900">{stats.collaborateurs_disponibles}</p>
            </div>
          </div>
          <div className="bg-red-50 p-4 rounded-lg flex items-center">
            <UserX className="h-8 w-8 text-red-600 flex-shrink-0" />
            <div className="ml-3">
              <p className="text-sm font-medium text-red-600">Indisponibles</p>
              <p className="text-2xl font-bold text-red-900">{stats.collaborateurs_indisponibles}</p>
            </div>
          </div>
          <div className="bg-purple-50 p-4 rounded-lg flex items-center">
            <Filter className="h-8 w-8 text-purple-600 flex-shrink-0" />
            <div className="ml-3">
              <p className="text-sm font-medium text-purple-600">Types</p>
              <p className="text-2xl font-bold text-purple-900">{Object.keys(stats.repartition_par_type).length}</p>
            </div>
          </div>
        </div>
      )}

      {/* Barre d'actions */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
        <button
          onClick={() => { setShowCreateModal(true); resetForm(); }}
          className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg flex items-center gap-2 transition-colors duration-200 ease-in-out"
        >
          <Plus className="h-4 w-4" />
          Nouveau Collaborateur
        </button>
        
        {/* Filtres */}
        <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto">
          <div className="relative w-full sm:w-auto">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
            <input
              type="text"
              placeholder="Rechercher..."
              value={filters.search}
              onChange={(e) => handleFilterChange('search', e.target.value)}
              className="pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 w-full"
            />
          </div>
          
          <select
            value={filters.type_collaborateur_id}
            onChange={(e) => handleFilterChange('type_collaborateur_id', e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 w-full sm:w-auto"
          >
            <option value="">Tous les types</option>
            {typesCollaborateur.map(type => (
              <option key={type.id} value={type.id}>{type.nom}</option>
            ))}
          </select>
          
          <select
            value={filters.disponible}
            onChange={(e) => handleFilterChange('disponible', e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 w-full sm:w-auto"
          >
            <option value="">Tous</option>
            <option value="true">Disponibles</option>
            <option value="false">Indisponibles</option>
          </select>
        </div>
      </div>

      {error && (
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-lg mb-4" role="alert">
          {error}
        </div>
      )}

      {/* Tableau des collaborateurs */}
      <div className="bg-white rounded-lg shadow overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Collaborateur
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Matricule
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Type
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Login
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Statut
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {loading ? (
                <tr>
                  <td colSpan="6" className="px-6 py-4 text-center text-gray-500">
                    Chargement des collaborateurs...
                  </td>
                </tr>
              ) : collaborateurs.length === 0 ? (
                <tr>
                  <td colSpan="6" className="px-6 py-4 text-center text-gray-500">
                    Aucun collaborateur trouvé pour les filtres actuels.
                  </td>
                </tr>
              ) : (
                collaborateurs.map(collaborateur => (
                  <tr key={collaborateur.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-medium text-gray-900">
                        {collaborateur.nom}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {collaborateur.matricule}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {collaborateur.type_collaborateur_rel?.nom || 'N/A'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {collaborateur.utilisateur_rel?.login || '-'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
                        collaborateur.disponible 
                          ? 'bg-green-100 text-green-800' 
                          : 'bg-red-100 text-red-800'
                      }`}>
                        {collaborateur.disponible ? 'Disponible' : 'Indisponible'}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => openViewModal(collaborateur)}
                          className="text-blue-600 hover:text-blue-900 transition-colors duration-200 ease-in-out"
                          title="Voir les détails"
                        >
                          <Eye className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => openEditModal(collaborateur)}
                          className="text-indigo-600 hover:text-indigo-900 transition-colors duration-200 ease-in-out"
                          title="Modifier"
                        >
                          <Edit className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => handleToggleAvailability(collaborateur.id)}
                          className={`transition-colors duration-200 ease-in-out ${
                            collaborateur.disponible 
                              ? 'text-orange-600 hover:text-orange-900' 
                              : 'text-green-600 hover:text-green-900'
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
                          className="text-red-600 hover:text-red-900 transition-colors duration-200 ease-in-out"
                          title="Supprimer"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        
        {/* Pagination */}
        {totalPages > 1 && (
          <div className="bg-white px-4 py-3 border-t border-gray-200 sm:px-6">
            <div className="flex items-center justify-between flex-col sm:flex-row">
              <div className="flex-1 flex justify-between sm:hidden w-full">
                <button
                  onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                  disabled={currentPage === 1}
                  className="relative inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors duration-200 ease-in-out"
                >
                  Précédent
                </button>
                <button
                  onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                  disabled={currentPage === totalPages}
                  className="ml-3 relative inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors duration-200 ease-in-out"
                >
                  Suivant
                </button>
              </div>
              <div className="hidden sm:flex-1 sm:flex sm:items-center sm:justify-between w-full">
                <div>
                  <p className="text-sm text-gray-700">
                    Affichage de{' '}
                    <span className="font-medium">{(currentPage - 1) * pageSize + 1}</span>
                    {' '}à{' '}
                    <span className="font-medium">
                      {Math.min(currentPage * pageSize, totalItems)}
                    </span>
                    {' '}sur{' '}
                    <span className="font-medium">{totalItems}</span>
                    {' '}résultats
                  </p>
                </div>
                <div>
                  <nav className="relative z-0 inline-flex rounded-md shadow-sm -space-x-px" aria-label="Pagination">
                    <button
                      onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                      disabled={currentPage === 1}
                      className="relative inline-flex items-center px-2 py-2 rounded-l-md border border-gray-300 bg-white text-sm font-medium text-gray-500 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors duration-200 ease-in-out"
                    >
                      <span className="sr-only">Précédent</span>
                      <ChevronLeft className="h-5 w-5" aria-hidden="true" />
                    </button>
                    {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                      const pageNumber = Math.max(1, Math.min(currentPage - 2, totalPages - 4)) + i;
                      if (pageNumber > totalPages) return null;
                      
                      return (
                        <button
                          key={pageNumber}
                          onClick={() => setCurrentPage(pageNumber)}
                          aria-current={currentPage === pageNumber ? 'page' : undefined}
                          className={`relative inline-flex items-center px-4 py-2 border text-sm font-medium transition-colors duration-200 ease-in-out ${
                            currentPage === pageNumber
                              ? 'z-10 bg-blue-50 border-blue-500 text-blue-600'
                              : 'bg-white border-gray-300 text-gray-500 hover:bg-gray-50'
                          }`}
                        >
                          {pageNumber}
                        </button>
                      );
                    })}
                    <button
                      onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                      disabled={currentPage === totalPages}
                      className="relative inline-flex items-center px-2 py-2 rounded-r-md border border-gray-300 bg-white text-sm font-medium text-gray-500 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors duration-200 ease-in-out"
                    >
                      <span className="sr-only">Suivant</span>
                      <ChevronRight className="h-5 w-5" aria-hidden="true" />
                    </button>
                  </nav>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Modal de création */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50 flex justify-center items-center p-4">
          <div className="relative p-5 border w-full max-w-md shadow-lg rounded-md bg-white animate-scaleIn">
            <div className="mt-3">
              <h3 className="text-lg font-medium text-gray-900 mb-4">Nouveau Collaborateur</h3>
              <form onSubmit={handleCreate} className="space-y-4">
                <div>
                  <label htmlFor="create-nom" className="block text-sm font-medium text-gray-700 mb-1">Nom</label>
                  <input
                    id="create-nom"
                    type="text"
                    required
                    value={formData.nom}
                    onChange={(e) => handleFormChange('nom', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500 transition-shadow duration-150 ease-in-out"
                  />
                </div>
                
                <div>
                  <label htmlFor="create-matricule" className="block text-sm font-medium text-gray-700 mb-1">Matricule</label>
                  <input
                    id="create-matricule"
                    type="text"
                    required
                    value={formData.matricule}
                    onChange={(e) => handleFormChange('matricule', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500 transition-shadow duration-150 ease-in-out"
                  />
                </div>
                
                <div>
                  <label htmlFor="create-type" className="block text-sm font-medium text-gray-700 mb-1">Type</label>
                  <select
                    id="create-type"
                    required
                    value={formData.type_collaborateur_id}
                    onChange={(e) => handleFormChange('type_collaborateur_id', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500 transition-shadow duration-150 ease-in-out bg-white"
                  >
                    <option value="">Sélectionner un type</option>
                    {typesCollaborateur.map(type => (
                      <option key={type.id} value={type.id}>{type.nom}</option>
                    ))}
                  </select>
                </div>
                
                <div>
                  <label htmlFor="create-taux" className="block text-sm font-medium text-gray-700 mb-1">Taux d'indemnité</label>
                  <select
                    id="create-taux"
                    required
                    value={formData.taux_indemnite_id}
                    onChange={(e) => handleFormChange('taux_indemnite_id', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500 transition-shadow duration-150 ease-in-out bg-white"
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
                  <label htmlFor="create-login" className="block text-sm font-medium text-gray-700 mb-1">Login</label>
                  <input
                    id="create-login"
                    type="text"
                    required
                    value={formData.login}
                    onChange={(e) => handleFormChange('login', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500 transition-shadow duration-150 ease-in-out"
                  />
                </div>
                
                <div>
                  <label htmlFor="create-password" className="block text-sm font-medium text-gray-700 mb-1">Mot de passe</label>
                  <input
                    id="create-password"
                    type="password"
                    required
                    value={formData.mot_de_passe}
                    onChange={(e) => handleFormChange('mot_de_passe', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500 transition-shadow duration-150 ease-in-out"
                  />
                </div>
                
                <div className="flex items-center">
                  <input
                    id="create-disponible"
                    type="checkbox"
                    checked={formData.disponible}
                    onChange={(e) => handleFormChange('disponible', e.target.checked)}
                    className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded cursor-pointer"
                  />
                  <label htmlFor="create-disponible" className="ml-2 block text-sm text-gray-900 cursor-pointer">Disponible</label>
                </div>
                
                <div className="flex justify-end space-x-3 pt-4">
                  <button
                    type="button"
                    onClick={() => {
                      setShowCreateModal(false);
                      resetForm();
                    }}
                    className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-md transition-colors duration-200 ease-in-out"
                  >
                    Annuler
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-md transition-colors duration-200 ease-in-out"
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
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50 flex justify-center items-center p-4">
          <div className="relative p-5 border w-full max-w-md shadow-lg rounded-md bg-white animate-scaleIn">
            <div className="mt-3">
              <h3 className="text-lg font-medium text-gray-900 mb-4">Modifier le Collaborateur</h3>
              <form onSubmit={handleEdit} className="space-y-4">
                <div>
                  <label htmlFor="edit-nom" className="block text-sm font-medium text-gray-700 mb-1">Nom</label>
                  <input
                    id="edit-nom"
                    type="text"
                    value={formData.nom}
                    onChange={(e) => handleFormChange('nom', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500 transition-shadow duration-150 ease-in-out"
                  />
                </div>
                
                <div>
                  <label htmlFor="edit-matricule" className="block text-sm font-medium text-gray-700 mb-1">Matricule</label>
                  <input
                    id="edit-matricule"
                    type="text"
                    value={formData.matricule}
                    onChange={(e) => handleFormChange('matricule', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500 transition-shadow duration-150 ease-in-out"
                  />
                </div>
                
                <div>
                  <label htmlFor="edit-type" className="block text-sm font-medium text-gray-700 mb-1">Type</label>
                  <select
                    id="edit-type"
                    value={formData.type_collaborateur_id}
                    onChange={(e) => handleFormChange('type_collaborateur_id', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500 transition-shadow duration-150 ease-in-out bg-white"
                  >
                    <option value="">Sélectionner un type</option>
                    {typesCollaborateur.map(type => (
                      <option key={type.id} value={type.id}>{type.nom}</option>
                    ))}
                  </select>
                </div>
                
                <div>
                  <label htmlFor="edit-taux" className="block text-sm font-medium text-gray-700 mb-1">Taux d'indemnité</label>
                  <select
                    id="edit-taux"
                    value={formData.taux_indemnite_id}
                    onChange={(e) => handleFormChange('taux_indemnite_id', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500 transition-shadow duration-150 ease-in-out bg-white"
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
                  <label htmlFor="edit-login" className="block text-sm font-medium text-gray-700 mb-1">Login</label>
                  <input
                    id="edit-login"
                    type="text"
                    value={formData.login}
                    onChange={(e) => handleFormChange('login', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500 transition-shadow duration-150 ease-in-out"
                  />
                </div>
                
                <div>
                  <label htmlFor="edit-password" className="block text-sm font-medium text-gray-700 mb-1">Nouveau Mot de passe (laisser vide si inchangé)</label>
                  <input
                    id="edit-password"
                    type="password"
                    value={formData.mot_de_passe}
                    onChange={(e) => handleFormChange('mot_de_passe', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500 transition-shadow duration-150 ease-in-out"
                    placeholder="Saisir pour changer le mot de passe"
                  />
                </div>

                <div className="flex items-center">
                  <input
                    id="edit-disponible"
                    type="checkbox"
                    checked={formData.disponible}
                    onChange={(e) => handleFormChange('disponible', e.target.checked)}
                    className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded cursor-pointer"
                  />
                  <label htmlFor="edit-disponible" className="ml-2 block text-sm text-gray-900 cursor-pointer">Disponible</label>
                </div>
                
                <div className="flex justify-end space-x-3 pt-4">
                  <button
                    type="button"
                    onClick={() => {
                      setShowEditModal(false);
                      resetForm();
                      setSelectedCollaborateur(null);
                    }}
                    className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-md transition-colors duration-200 ease-in-out"
                  >
                    Annuler
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-md transition-colors duration-200 ease-in-out"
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
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50 flex justify-center items-center p-4">
          <div className="relative p-5 border w-full max-w-md shadow-lg rounded-md bg-white animate-scaleIn">
            <div className="mt-3">
              <h3 className="text-lg font-medium text-gray-900 mb-4">Détails du Collaborateur</h3>
              <div className="space-y-3 text-gray-700">
                <p><strong>Nom:</strong> {selectedCollaborateur.nom}</p>
                <p><strong>Matricule:</strong> {selectedCollaborateur.matricule}</p>
                <p><strong>Type:</strong> {selectedCollaborateur.type_collaborateur_rel?.nom || 'N/A'}</p>
                <p><strong>Taux d'indemnité:</strong> {selectedCollaborateur.taux_indemnite_rel ? `${selectedCollaborateur.taux_indemnite_rel.type_collaborateur_nom} - Déjeuner: ${selectedCollaborateur.taux_indemnite_rel.tauxDejeuner}€` : 'N/A'}</p>
                <p><strong>Login:</strong> {selectedCollaborateur.utilisateur_rel?.login || '-'}</p>
                <p><strong>Statut:</strong> <span className={`font-semibold ${selectedCollaborateur.disponible ? 'text-green-600' : 'text-red-600'}`}>{selectedCollaborateur.disponible ? 'Disponible' : 'Indisponible'}</span></p>
                <p><strong>Créé le:</strong> {new Date(selectedCollaborateur.created_at).toLocaleDateString()}</p>
                <p><strong>Mis à jour le:</strong> {new Date(selectedCollaborateur.updated_at).toLocaleDateString()}</p>
              </div>
              <div className="flex justify-end pt-4">
                <button
                  type="button"
                  onClick={() => setShowViewModal(false)}
                  className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-md transition-colors duration-200 ease-in-out"
                >
                  Fermer
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default CollaborateurManagement;