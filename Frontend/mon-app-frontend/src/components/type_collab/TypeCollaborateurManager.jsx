import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { Search, Plus, Edit, Trash2, Download, BarChart3, Eye, AlertTriangle, CheckCircle, X } from 'lucide-react';

const TypeCollaborateurManager = () => {
  const { axiosInstance, hasPermission, user } = useAuth();
  
  // États principaux
  const [types, setTypes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  
  // États de pagination
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  
  // États de recherche et filtres
  const [searchTerm, setSearchTerm] = useState('');
  const [includeStats, setIncludeStats] = useState(true);
  
  // États pour les modales
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showStatsModal, setShowStatsModal] = useState(false);
  const [selectedType, setSelectedType] = useState(null);
  
  // États pour les formulaires
  const [formData, setFormData] = useState({ nom: '' });
  const [stats, setStats] = useState(null);

  // Charger les types de collaborateurs
  const loadTypes = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      
      const params = new URLSearchParams({
        page: currentPage.toString(),
        size: pageSize.toString(),
        include_stats: includeStats.toString()
      });
      
      if (searchTerm.trim()) {
        params.append('search', searchTerm.trim());
      }
      
      const response = await axiosInstance.get(`/types-collaborateurs?${params}`);
      const data = response.data;
      
      setTypes(data.items);
      setTotal(data.total);
      setTotalPages(data.total_pages);
    } catch (err) {
      console.error('Erreur lors du chargement des types:', err);
      setError(err.response?.data?.detail || 'Erreur lors du chargement des types');
    } finally {
      setLoading(false);
    }
  }, [axiosInstance, currentPage, pageSize, searchTerm, includeStats]);

  // Charger les statistiques
  const loadStats = useCallback(async () => {
    try {
      const response = await axiosInstance.get('/types-collaborateurs/stats');
      setStats(response.data);
    } catch (err) {
      console.error('Erreur lors du chargement des statistiques:', err);
    }
  }, [axiosInstance]);

  // Effet pour charger les données
  useEffect(() => {
    loadTypes();
  }, [loadTypes]);

  // Fonctions utilitaires
  const showSuccessMessage = (message) => {
    setSuccess(message);
    setTimeout(() => setSuccess(null), 3000);
  };

  const showErrorMessage = (message) => {
    setError(message);
    setTimeout(() => setError(null), 5000);
  };

  // Créer un type de collaborateur
  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await axiosInstance.post('/types-collaborateurs/', formData);
      showSuccessMessage('Type de collaborateur créé avec succès');
      setShowCreateModal(false);
      setFormData({ nom: '' });
      loadTypes();
    } catch (err) {
      showErrorMessage(err.response?.data?.detail || 'Erreur lors de la création');
    }
  };

  // Modifier un type de collaborateur
  const handleEdit = async (e) => {
    e.preventDefault();
    try {
      await axiosInstance.put(`/types-collaborateurs/${selectedType.id}`, formData);
      showSuccessMessage('Type de collaborateur modifié avec succès');
      setShowEditModal(false);
      setSelectedType(null);
      setFormData({ nom: '' });
      loadTypes();
    } catch (err) {
      showErrorMessage(err.response?.data?.detail || 'Erreur lors de la modification');
    }
  };

  // Supprimer un type de collaborateur
  const handleDelete = async () => {
    try {
      await axiosInstance.delete(`/types-collaborateurs/${selectedType.id}`);
      showSuccessMessage('Type de collaborateur supprimé avec succès');
      setShowDeleteModal(false);
      setSelectedType(null);
      loadTypes();
    } catch (err) {
      showErrorMessage(err.response?.data?.detail || 'Erreur lors de la suppression');
    }
  };

  // Exporter en CSV
  const handleExport = async () => {
    try {
      const response = await axiosInstance.get('/types-collaborateurs/export/csv?include_stats=true', {
        responseType: 'blob'
      });
      
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', 'types_collaborateurs.csv');
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      
      showSuccessMessage('Export CSV réussi');
    } catch (err) {
      showErrorMessage('Erreur lors de l\'export');
    }
  };

  // Gestion de la recherche
  const handleSearch = (e) => {
    setSearchTerm(e.target.value);
    setCurrentPage(1);
  };

  // Ouvrir les modales
  const openCreateModal = () => {
    setFormData({ nom: '' });
    setShowCreateModal(true);
  };

  const openEditModal = (type) => {
    setSelectedType(type);
    setFormData({ nom: type.nom });
    setShowEditModal(true);
  };

  const openDeleteModal = (type) => {
    setSelectedType(type);
    setShowDeleteModal(true);
  };

  const openStatsModal = async () => {
    setShowStatsModal(true);
    await loadStats();
  };

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-slate-50">
      <div className="flex flex-col items-center p-8 rounded-2xl shadow-xl bg-white border border-slate-100">
        <div className="animate-spin rounded-full h-12 w-12 border-2 border-slate-200 border-t-blue-600 mb-4"></div>
        <p className="text-lg font-medium text-slate-700">Chargement...</p>
      </div>
    </div>
  );

  if (error && error.includes("permission")) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-slate-50">
        <div className="text-center p-8 rounded-2xl shadow-xl bg-white border border-slate-100 max-w-md">
          <div className="w-16 h-16 mx-auto mb-4 bg-red-100 rounded-full flex items-center justify-center">
            <AlertTriangle className="w-8 h-8 text-red-600" />
          </div>
          <h3 className="text-xl font-semibold mb-2 text-slate-800">Accès Refusé</h3>
          <p className="text-slate-600">Vous n'êtes pas autorisé à consulter cette page.</p>
        </div>
      </div>
    );
  }

  // Rendu du composant
  return (
    <div className="min-h-screen bg-slate-50 p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-slate-800 mb-2">Gestion des Types de Collaborateurs</h1>
          <p className="text-slate-600">
            Connecté en tant que: <span className="font-semibold text-blue-600">{user?.nom} {user?.prenom}</span>
          </p>
        </div>

        {/* Messages d'alerte */}
        {error && (
          <div className="text-center p-8 rounded-2xl shadow-xl bg-white border border-slate-100 max-w-md mx-auto">
            <div className="w-16 h-16 mx-auto mb-4 bg-red-100 rounded-full flex items-center justify-center">
              <AlertTriangle className="w-8 h-8 text-red-600" />
            </div>
            <h3 className="text-xl font-semibold mb-2 text-slate-800">Erreur</h3>
            <p className="text-slate-600">{error}</p>
            <button 
              onClick={() => setError(null)}
              className="mt-4 px-4 py-2 bg-slate-300 hover:bg-slate-400 text-slate-700 rounded-lg font-medium transition-colors"
            >
              Fermer
            </button>
          </div>
        )}

        {success && (
          <div className="text-center p-8 rounded-2xl shadow-xl bg-white border border-slate-100 max-w-md mx-auto">
            <div className="w-16 h-16 mx-auto mb-4 bg-green-100 rounded-full flex items-center justify-center">
              <CheckCircle className="w-8 h-8 text-green-600" />
            </div>
            <h3 className="text-xl font-semibold mb-2 text-slate-800">Succès</h3>
            <p className="text-slate-600">{success}</p>
            <button 
              onClick={() => setSuccess(null)}
              className="mt-4 px-4 py-2 bg-slate-300 hover:bg-slate-400 text-slate-700 rounded-lg font-medium transition-colors"
            >
              Fermer
            </button>
          </div>
        )}

        {/* Filtres et Actions */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
          <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between mb-4">
            {/* Recherche */}
            <div className="flex-1 max-w-md">
              <label htmlFor="search" className="block text-sm font-medium mb-2 text-slate-700">Recherche</label>
              <div className="relative">
                <Search className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  id="search"
                  placeholder="Rechercher un type..."
                  value={searchTerm}
                  onChange={handleSearch}
                  className="w-full pl-10 pr-4 py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors text-sm"
                />
              </div>
            </div>

            {/* Actions */}
            <div className="flex gap-2">
              <button
                onClick={openStatsModal}
                className="px-4 py-2.5 bg-purple-600 hover:bg-purple-700 text-white font-medium rounded-lg transition-colors flex items-center gap-2"
              >
                <BarChart3 className="h-4 w-4" />
                Statistiques
              </button>
              <button
                onClick={handleExport}
                className="px-4 py-2.5 bg-green-600 hover:bg-green-700 text-white font-medium rounded-lg transition-colors flex items-center gap-2"
              >
                <Download className="h-4 w-4" />
                Exporter
              </button>
              <button
                onClick={openCreateModal}
                className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-medium rounded-lg transition-colors flex items-center gap-2"
              >
                <Plus className="h-4 w-4" />
                Nouveau Type
              </button>
            </div>
          </div>

          {/* Options d'affichage */}
          <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center">
            <label className="flex items-center">
              <input
                type="checkbox"
                checked={includeStats}
                onChange={(e) => setIncludeStats(e.target.checked)}
                className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
              />
              <span className="ml-2 text-sm text-slate-700">Inclure les statistiques</span>
            </label>
            
            <select
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                setCurrentPage(1);
              }}
              className="text-sm border border-slate-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
            >
              <option value={10}>10 par page</option>
              <option value={25}>25 par page</option>
              <option value={50}>50 par page</option>
              <option value={100}>100 par page</option>
            </select>
          </div>
        </div>

        {/* Tableau */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
          {types.length === 0 ? (
            <div className="text-center py-16">
              <div className="w-16 h-16 mx-auto mb-4 bg-slate-100 rounded-full flex items-center justify-center">
                <svg className="w-8 h-8 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197m13.5-9a2.5 2.5 0 11-5 0 2.5 2.5 0 015 0z"></path>
                </svg>
              </div>
              <p className="text-slate-500">Aucun type de collaborateur trouvé</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200">
                <thead className="bg-dark-azure-900 text-white font-bold">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs uppercase tracking-wider">Nom</th>
                    {includeStats && (
                      <th className="px-6 py-3 text-left text-xs uppercase tracking-wider">Collaborateurs</th>
                    )}
                    <th className="px-6 py-3 text-left text-xs uppercase tracking-wider">Créé le</th>
                    <th className="px-6 py-3 text-left text-xs uppercase tracking-wider">Modifié le</th>
                    <th className="px-6 py-3 text-left text-xs uppercase tracking-wider">Actions</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-slate-200">
                  {types.map((type) => (
                    <tr key={type.id} className="hover:bg-slate-50 transition-colors">
                      <td className="px-6 py-4">
                        <div className="font-medium text-slate-900">{type.nom}</div>
                        <div className="text-sm text-slate-500">ID: {type.id}</div>
                      </td>
                      {includeStats && (
                        <td className="px-6 py-4">
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                            {type.nombre_collaborateurs || 0}
                          </span>
                        </td>
                      )}
                      <td className="px-6 py-4">
                        <span className="text-sm text-slate-600">
                          {new Date(type.created_at).toLocaleDateString('fr-FR')}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <span className="text-sm text-slate-600">
                          {new Date(type.updated_at).toLocaleDateString('fr-FR')}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => openEditModal(type)}
                            className="p-2 text-blue-600 hover:text-blue-900 hover:bg-blue-50 rounded-lg transition-colors"
                            title="Modifier"
                          >
                            <Edit className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => openDeleteModal(type)}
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
                  onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                  disabled={currentPage === 1}
                  className="px-4 py-2 border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center gap-2"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 19l-7-7 7-7"></path>
                  </svg>
                  Précédent
                </button>
                <span className="text-sm text-slate-600">
                  Page {currentPage} sur {totalPages} • {total} éléments
                </span>
                <button
                  onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
                  disabled={currentPage === totalPages}
                  className="px-4 py-2 border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center gap-2"
                >
                  Suivant
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7"></path>
                  </svg>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Modal de création */}
        {showCreateModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-xl shadow-xl border border-slate-200 max-w-md w-full mx-4">
              <div className="p-6">
                <div className="flex justify-between items-center mb-4">
                  <h3 className="text-xl font-semibold text-slate-800">Nouveau Type de Collaborateur</h3>
                  <button
                    onClick={() => setShowCreateModal(false)}
                    className="text-slate-400 hover:text-slate-600 transition-colors"
                  >
                    <X className="h-6 w-6" />
                  </button>
                </div>
                <form onSubmit={handleCreate} className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">
                      Nom du type *
                    </label>
                    <input
                      type="text"
                      value={formData.nom}
                      onChange={(e) => setFormData({ ...formData, nom: e.target.value })}
                      className="w-full px-3 py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                      placeholder="Ex: DÉVELOPPEUR, DESIGNER, etc."
                      required
                    />
                    <p className="mt-1 text-xs text-slate-500">Le nom sera automatiquement converti en majuscules</p>
                  </div>
                  <div className="flex gap-3 pt-4">
                    <button
                      type="submit"
                      className="flex-1 bg-blue-600 hover:bg-blue-700 text-white py-2.5 px-4 rounded-lg font-medium transition-colors"
                    >
                      Créer
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowCreateModal(false)}
                      className="flex-1 bg-slate-300 hover:bg-slate-400 text-slate-700 py-2.5 px-4 rounded-lg font-medium transition-colors"
                    >
                      Annuler
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        )}

        {/* Modal de modification */}
        {showEditModal && selectedType && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-xl shadow-xl border border-slate-200 max-w-md w-full mx-4">
              <div className="p-6">
                <div className="flex justify-between items-center mb-4">
                  <h3 className="text-xl font-semibold text-slate-800">Modifier le Type de Collaborateur</h3>
                  <button
                    onClick={() => setShowEditModal(false)}
                    className="text-slate-400 hover:text-slate-600 transition-colors"
                  >
                    <X className="h-6 w-6" />
                  </button>
                </div>
                <form onSubmit={handleEdit} className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">
                      Nom du type *
                    </label>
                    <input
                      type="text"
                      value={formData.nom}
                      onChange={(e) => setFormData({ ...formData, nom: e.target.value })}
                      className="w-full px-3 py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                      placeholder="Ex: DÉVELOPPEUR, DESIGNER, etc."
                      required
                    />
                    <p className="mt-1 text-xs text-slate-500">Le nom sera automatiquement converti en majuscules</p>
                  </div>
                  <div className="flex gap-3 pt-4">
                    <button
                      type="submit"
                      className="flex-1 bg-blue-600 hover:bg-blue-700 text-white py-2.5 px-4 rounded-lg font-medium transition-colors"
                    >
                      Modifier
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowEditModal(false)}
                      className="flex-1 bg-slate-300 hover:bg-slate-400 text-slate-700 py-2.5 px-4 rounded-lg font-medium transition-colors"
                    >
                      Annuler
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        )}

        {/* Modal de suppression */}
        {showDeleteModal && selectedType && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-xl shadow-xl border border-slate-200 max-w-md w-full mx-4">
              <div className="p-6">
                <div className="flex justify-between items-center mb-4">
                  <h3 className="text-xl font-semibold text-slate-800">Confirmer la suppression</h3>
                  <button
                    onClick={() => setShowDeleteModal(false)}
                    className="text-slate-400 hover:text-slate-600 transition-colors"
                  >
                    <X className="h-6 w-6" />
                  </button>
                </div>
                <div className="mb-6">
                  <p className="text-slate-600 mb-4">
                    Êtes-vous sûr de vouloir supprimer le type de collaborateur "{selectedType.nom}" ?
                  </p>
                  {selectedType.nombre_collaborateurs > 0 && (
                    <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg flex items-center">
                      <AlertTriangle className="h-5 w-5 mr-2" />
                      Ce type a {selectedType.nombre_collaborateurs} collaborateur(s) associé(s).
                    </div>
                  )}
                </div>
                <div className="flex gap-3">
                  <button
                    onClick={handleDelete}
                    className="flex-1 bg-red-600 hover:bg-red-700 text-white py-2.5 px-4 rounded-lg font-medium transition-colors"
                  >
                    Supprimer
                  </button>
                  <button
                    onClick={() => setShowDeleteModal(false)}
                    className="flex-1 bg-slate-300 hover:bg-slate-400 text-slate-700 py-2.5 px-4 rounded-lg font-medium transition-colors"
                  >
                    Annuler
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Modal des statistiques */}
        {showStatsModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-xl shadow-xl border border-slate-200 max-w-lg w-full mx-4">
              <div className="p-6">
                <div className="flex justify-between items-center mb-4">
                  <h3 className="text-xl font-semibold text-slate-800">Statistiques des Types de Collaborateurs</h3>
                  <button
                    onClick={() => setShowStatsModal(false)}
                    className="text-slate-400 hover:text-slate-600 transition-colors"
                  >
                    <X className="h-6 w-6" />
                  </button>
                </div>
                {stats ? (
                  <div className="grid grid-cols-2 gap-4 mb-6">
                    <div className="bg-blue-50 p-4 rounded-lg border border-blue-100">
                      <div className="text-2xl font-bold text-blue-600">{stats.total_types}</div>
                      <div className="text-sm text-blue-800">Total des types</div>
                    </div>
                    <div className="bg-green-50 p-4 rounded-lg border border-green-100">
                      <div className="text-2xl font-bold text-green-600">{stats.types_avec_collaborateurs}</div>
                      <div className="text-sm text-green-800">Avec collaborateurs</div>
                    </div>
                    <div className="bg-yellow-50 p-4 rounded-lg border border-yellow-100">
                      <div className="text-2xl font-bold text-yellow-600">{stats.types_sans_collaborateurs}</div>
                      <div className="text-sm text-yellow-800">Sans collaborateurs</div>
                    </div>
                    <div className="bg-purple-50 p-4 rounded-lg border border-purple-100">
                      <div className="text-2xl font-bold text-purple-600">{stats.nombre_max_collaborateurs || 0}</div>
                      <div className="text-sm text-purple-800">Max collaborateurs</div>
                    </div>
                    {stats.type_le_plus_utilise && (
                      <div className="col-span-2 bg-slate-50 p-4 rounded-lg border border-slate-200">
                        <div className="text-lg font-medium text-slate-900">{stats.type_le_plus_utilise}</div>
                        <div className="text-sm text-slate-600">Type le plus utilisé</div>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <div className="inline-block animate-spin rounded-full h-8 w-8 border-2 border-slate-200 border-t-blue-600 mb-4"></div>
                    <p className="text-slate-600">Chargement des statistiques...</p>
                  </div>
                )}
                <div className="flex justify-end">
                  <button
                    onClick={() => setShowStatsModal(false)}
                    className="px-4 py-2.5 bg-slate-300 hover:bg-slate-400 text-slate-700 rounded-lg font-medium transition-colors"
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

export default TypeCollaborateurManager;