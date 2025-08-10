import React, { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { Search, Plus, Edit, Trash2, Eye, Save, X, AlertCircle, Check } from 'lucide-react';

const TauxIndemniteManager = () => {
  const { axiosInstance, hasPermission, user } = useAuth();
  
  // États
  const [tauxIndemnites, setTauxIndemnites] = useState([]);
  const [typesCollaborateurs, setTypesCollaborateurs] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  
  // États pour les modales et formulaires
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [selectedTaux, setSelectedTaux] = useState(null);
  
  // États pour les filtres
  const [searchTerm, setSearchTerm] = useState('');
  const [filterTypeCollaborateur, setFilterTypeCollaborateur] = useState('');
  
  // État pour le formulaire
  const [formData, setFormData] = useState({
    type_collaborateur_id: '',
    tauxDejeuner: '',
    tauxDinner: '',
    tauxAccouchement: ''
  });

  // Charger les données au montage du composant
  useEffect(() => {
    loadTauxIndemnites();
    loadTypesCollaborateurs();
  }, [currentPage, filterTypeCollaborateur]);

  // Fonction pour charger les taux d'indemnité
  const loadTauxIndemnites = async () => {
    try {
      setLoading(true);
      setError('');
      
      const params = {
        skip: (currentPage - 1) * 10,
        limit: 10
      };
      
      if (filterTypeCollaborateur) {
        params.type_collaborateur_id = filterTypeCollaborateur;
      }
      
      const response = await axiosInstance.get('/taux-indemnites', { params });
      
      setTauxIndemnites(response.data.items);
      setTotalPages(response.data.pages);
      setTotalItems(response.data.total);
    } catch (err) {
      setError('Erreur lors du chargement des taux d\'indemnité');
      console.error('Erreur:', err);
    } finally {
      setLoading(false);
    }
  };

  // Fonction pour charger les types de collaborateurs
  const loadTypesCollaborateurs = async () => {
    try {
      const response = await axiosInstance.get('/taux-indemnites/types-collaborateurs/options');
      setTypesCollaborateurs(response.data);
    } catch (err) {
      console.error('Erreur lors du chargement des types de collaborateurs:', err);
    }
  };

  // Fonction pour créer un taux d'indemnité
  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      setLoading(true);
      setError('');
      
      const dataToSend = {
        type_collaborateur_id: parseInt(formData.type_collaborateur_id),
        tauxDejeuner: parseFloat(formData.tauxDejeuner) || 0,
        tauxDinner: parseFloat(formData.tauxDinner) || 0,
        tauxAccouchement: parseFloat(formData.tauxAccouchement) || 0
      };
      
      await axiosInstance.post('/taux-indemnites', dataToSend);
      
      setSuccess('Taux d\'indemnité créé avec succès');
      setShowCreateModal(false);
      resetForm();
      loadTauxIndemnites();
    } catch (err) {
      setError(err.response?.data?.detail || 'Erreur lors de la création');
    } finally {
      setLoading(false);
    }
  };

  // Fonction pour modifier un taux d'indemnité
  const handleUpdate = async (e) => {
    e.preventDefault();
    try {
      setLoading(true);
      setError('');
      
      const dataToSend = {};
      if (formData.type_collaborateur_id) {
        dataToSend.type_collaborateur_id = parseInt(formData.type_collaborateur_id);
      }
      if (formData.tauxDejeuner !== '') {
        dataToSend.tauxDejeuner = parseFloat(formData.tauxDejeuner);
      }
      if (formData.tauxDinner !== '') {
        dataToSend.tauxDinner = parseFloat(formData.tauxDinner);
      }
      if (formData.tauxAccouchement !== '') {
        dataToSend.tauxAccouchement = parseFloat(formData.tauxAccouchement);
      }
      
      await axiosInstance.put(`/taux-indemnites/${selectedTaux.id}`, dataToSend);
      
      setSuccess('Taux d\'indemnité modifié avec succès');
      setShowEditModal(false);
      setSelectedTaux(null);
      resetForm();
      loadTauxIndemnites();
    } catch (err) {
      setError(err.response?.data?.detail || 'Erreur lors de la modification');
    } finally {
      setLoading(false);
    }
  };

  // Fonction pour supprimer un taux d'indemnité
  const handleDelete = async (tauxId) => {
    if (!window.confirm('Êtes-vous sûr de vouloir supprimer ce taux d\'indemnité ?')) {
      return;
    }
    
    try {
      setLoading(true);
      setError('');
      
      await axiosInstance.delete(`/taux-indemnites/${tauxId}`);
      
      setSuccess('Taux d\'indemnité supprimé avec succès');
      loadTauxIndemnites();
    } catch (err) {
      setError(err.response?.data?.detail || 'Erreur lors de la suppression');
    } finally {
      setLoading(false);
    }
  };

  // Fonction pour voir les détails
  const handleViewDetails = async (taux) => {
    try {
      const response = await axiosInstance.get(`/taux-indemnites/${taux.id}`);
      setSelectedTaux(response.data);
      setShowDetailsModal(true);
    } catch (err) {
      setError('Erreur lors du chargement des détails');
    }
  };

  // Fonction pour ouvrir la modale d'édition
  const handleEdit = (taux) => {
    setSelectedTaux(taux);
    setFormData({
      type_collaborateur_id: taux.type_collaborateur_id.toString(),
      tauxDejeuner: taux.tauxDejeuner.toString(),
      tauxDinner: taux.tauxDinner.toString(),
      tauxAccouchement: taux.tauxAccouchement.toString()
    });
    setShowEditModal(true);
  };

  // Réinitialiser le formulaire
  const resetForm = () => {
    setFormData({
      type_collaborateur_id: '',
      tauxDejeuner: '',
      tauxDinner: '',
      tauxAccouchement: ''
    });
  };

  // Gestion des changements dans le formulaire
  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  // Filtrer les taux d'indemnité selon le terme de recherche
  const filteredTaux = tauxIndemnites.filter(taux =>
    taux.type_collaborateur_nom?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    taux.tauxDejeuner.toString().includes(searchTerm) ||
    taux.tauxDinner.toString().includes(searchTerm) ||
    taux.tauxAccouchement.toString().includes(searchTerm)
  );

  // Fermer les messages après 5 secondes
  useEffect(() => {
    if (success || error) {
      const timer = setTimeout(() => {
        setSuccess('');
        setError('');
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, [success, error]);

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-slate-50">
      <div className="flex flex-col items-center p-8 rounded-2xl shadow-xl bg-white border border-slate-100">
        <div className="animate-spin rounded-full h-12 w-12 border-2 border-slate-200 border-t-blue-600 mb-4"></div>
        <p className="text-lg font-medium text-slate-700">Chargement...</p>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-slate-800 mb-2">Gestion des Taux d'Indemnité</h1>
          <p className="text-slate-600">Gérez les taux d'indemnité pour les différents types de collaborateurs</p>
        </div>

        {/* Messages d'alerte */}
        {error && (
          <div className="text-center p-8 rounded-2xl shadow-xl bg-white border border-slate-100 max-w-md mx-auto">
            <div className="w-16 h-16 mx-auto mb-4 bg-red-100 rounded-full flex items-center justify-center">
              <AlertCircle className="w-8 h-8 text-red-600" />
            </div>
            <h3 className="text-xl font-semibold mb-2 text-slate-800">Erreur</h3>
            <p className="text-slate-600">{error}</p>
          </div>
        )}

        {success && (
          <div className="text-center p-8 rounded-2xl shadow-xl bg-white border border-slate-100 max-w-md mx-auto">
            <div className="w-16 h-16 mx-auto mb-4 bg-green-100 rounded-full flex items-center justify-center">
              <Check className="w-8 h-8 text-green-600" />
            </div>
            <h3 className="text-xl font-semibold mb-2 text-slate-800">Succès</h3>
            <p className="text-slate-600">{success}</p>
          </div>
        )}

        {/* Filtres */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
            <div>
              <label htmlFor="searchTerm" className="block text-sm font-medium mb-2 text-slate-700">Recherche</label>
              <div className="relative">
                <Search className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  id="searchTerm"
                  placeholder="Rechercher..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors text-sm"
                />
              </div>
            </div>
            
            <div>
              <label htmlFor="filterType" className="block text-sm font-medium mb-2 text-slate-700">Type de Collaborateur</label>
              <select
                id="filterType"
                value={filterTypeCollaborateur}
                onChange={(e) => {
                  setFilterTypeCollaborateur(e.target.value);
                  setCurrentPage(1);
                }}
                className="w-full px-4 py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors text-sm"
              >
                <option value="">Tous les types</option>
                {typesCollaborateurs.map(type => (
                  <option key={type.id} value={type.id}>
                    {type.nom}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <button
                onClick={() => setShowCreateModal(true)}
                className="w-full px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-medium rounded-lg transition-colors flex items-center justify-center gap-2"
              >
                <Plus className="h-4 w-4" />
                Nouveau Taux
              </button>
            </div>
          </div>
        </div>

        {/* Tableau */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
          {filteredTaux.length === 0 ? (
            <div className="text-center py-16">
              <div className="w-16 h-16 mx-auto mb-4 bg-slate-100 rounded-full flex items-center justify-center">
                <svg className="w-8 h-8 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 7h6m0 10v-3m-3 3h.01M9 17h.01M9 14h.01M12 14h.01M15 11h.01M12 11h.01M9 11h.01M7 21h10a2 2 0 002-2V5a2 2 0 00-2-2H7a2 2 0 00-2 2v14a2 2 0 002 2z"></path>
                </svg>
              </div>
              <p className="text-slate-500">Aucun taux d'indemnité trouvé</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200">
                <thead className="bg-dark-azure-900 text-white font-bold">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs uppercase tracking-wider">Type de Collaborateur</th>
                    <th className="px-6 py-3 text-left text-xs uppercase tracking-wider">Taux Déjeuner (MAD)</th>
                    <th className="px-6 py-3 text-left text-xs uppercase tracking-wider">Taux Dîner (MAD)</th>
                    <th className="px-6 py-3 text-left text-xs uppercase tracking-wider">Taux Hébergement (MAD)</th>
                    <th className="px-6 py-3 text-left text-xs uppercase tracking-wider">Date de Création</th>
                    <th className="px-6 py-3 text-left text-xs uppercase tracking-wider">Actions</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-slate-200">
                  {filteredTaux.map((taux) => (
                    <tr key={taux.id} className="hover:bg-slate-50 transition-colors">
                      <td className="px-6 py-4">
                        <div className="text-sm font-medium text-slate-900">
                          {taux.type_collaborateur_nom || 'Non défini'}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <span className="text-sm text-slate-900">
                          {parseFloat(taux.tauxDejeuner).toFixed(2)}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <span className="text-sm text-slate-900">
                          {parseFloat(taux.tauxDinner).toFixed(2)}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <span className="text-sm text-slate-900">
                          {parseFloat(taux.tauxAccouchement).toFixed(2)}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <span className="text-sm text-slate-500">
                          {new Date(taux.created_at).toLocaleDateString('fr-FR')}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => handleViewDetails(taux)}
                            className="p-2 text-blue-600 hover:text-blue-900 hover:bg-blue-50 rounded-lg transition-colors"
                            title="Voir les détails"
                          >
                            <Eye className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => handleEdit(taux)}
                            className="p-2 text-blue-600 hover:text-blue-900 hover:bg-blue-50 rounded-lg transition-colors"
                            title="Modifier"
                          >
                            <Edit className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => handleDelete(taux.id)}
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
                  onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                  disabled={currentPage === 1}
                  className="px-4 py-2 border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center gap-2"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 19l-7-7 7-7"></path>
                  </svg>
                  Précédent
                </button>
                <span className="text-sm text-slate-600">
                  Page {currentPage} sur {totalPages} • {totalItems} éléments
                </span>
                <button
                  onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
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
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-xl shadow-xl border border-slate-200 max-w-md w-full">
              <div className="p-6">
                <div className="flex justify-between items-center mb-4">
                  <h2 className="text-xl font-semibold text-slate-800">Créer un Taux d'Indemnité</h2>
                  <button
                    onClick={() => {
                      setShowCreateModal(false);
                      resetForm();
                    }}
                    className="text-slate-400 hover:text-slate-600 transition-colors"
                  >
                    <X className="h-6 w-6" />
                  </button>
                </div>

                <form onSubmit={handleCreate} className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">
                      Type de Collaborateur *
                    </label>
                    <select
                      name="type_collaborateur_id"
                      value={formData.type_collaborateur_id}
                      onChange={handleInputChange}
                      required
                      className="w-full px-3 py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                    >
                      <option value="">Sélectionner un type</option>
                      {typesCollaborateurs.map(type => (
                        <option key={type.id} value={type.id}>
                          {type.nom}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">
                      Taux Déjeuner (MAD)
                    </label>
                    <input
                      type="number"
                      name="tauxDejeuner"
                      value={formData.tauxDejeuner}
                      onChange={handleInputChange}
                      step="0.01"
                      min="0"
                      className="w-full px-3 py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">
                      Taux Dîner (MAD)
                    </label>
                    <input
                      type="number"
                      name="tauxDinner"
                      value={formData.tauxDinner}
                      onChange={handleInputChange}
                      step="0.01"
                      min="0"
                      className="w-full px-3 py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">
                      Taux Hébergement (MAD)
                    </label>
                    <input
                      type="number"
                      name="tauxAccouchement"
                      value={formData.tauxAccouchement}
                      onChange={handleInputChange}
                      step="0.01"
                      min="0"
                      className="w-full px-3 py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                    />
                  </div>

                  <div className="flex gap-3 pt-4">
                    <button
                      type="submit"
                      disabled={loading}
                      className="flex-1 bg-blue-600 hover:bg-blue-700 text-white py-2.5 px-4 rounded-lg flex items-center justify-center gap-2 disabled:opacity-50 font-medium transition-colors"
                    >
                      <Save className="h-4 w-4" />
                      Créer
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setShowCreateModal(false);
                        resetForm();
                      }}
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
        {showEditModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-xl shadow-xl border border-slate-200 max-w-md w-full">
              <div className="p-6">
                <div className="flex justify-between items-center mb-4">
                  <h2 className="text-xl font-semibold text-slate-800">Modifier le Taux d'Indemnité</h2>
                  <button
                    onClick={() => {
                      setShowEditModal(false);
                      setSelectedTaux(null);
                      resetForm();
                    }}
                    className="text-slate-400 hover:text-slate-600 transition-colors"
                  >
                    <X className="h-6 w-6" />
                  </button>
                </div>

                <form onSubmit={handleUpdate} className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">
                      Type de Collaborateur
                    </label>
                    <select
                      name="type_collaborateur_id"
                      value={formData.type_collaborateur_id}
                      onChange={handleInputChange}
                      className="w-full px-3 py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                    >
                      <option value="">Sélectionner un type</option>
                      {typesCollaborateurs.map(type => (
                        <option key={type.id} value={type.id}>
                          {type.nom}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">
                      Taux Déjeuner (MAD)
                    </label>
                    <input
                      type="number"
                      name="tauxDejeuner"
                      value={formData.tauxDejeuner}
                      onChange={handleInputChange}
                      step="0.01"
                      min="0"
                      className="w-full px-3 py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">
                      Taux Dîner (MAD)
                    </label>
                    <input
                      type="number"
                      name="tauxDinner"
                      value={formData.tauxDinner}
                      onChange={handleInputChange}
                      step="0.01"
                      min="0"
                      className="w-full px-3 py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">
                      Taux Hébergement (MAD)
                    </label>
                    <input
                      type="number"
                      name="tauxAccouchement"
                      value={formData.tauxAccouchement}
                      onChange={handleInputChange}
                      step="0.01"
                      min="0"
                      className="w-full px-3 py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                    />
                  </div>

                  <div className="flex gap-3 pt-4">
                    <button
                      type="submit"
                      disabled={loading}
                      className="flex-1 bg-blue-600 hover:bg-blue-700 text-white py-2.5 px-4 rounded-lg flex items-center justify-center gap-2 disabled:opacity-50 font-medium transition-colors"
                    >
                      <Save className="h-4 w-4" />
                      Modifier
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setShowEditModal(false);
                        setSelectedTaux(null);
                        resetForm();
                      }}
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

        {/* Modal de détails */}
        {showDetailsModal && selectedTaux && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-xl shadow-xl border border-slate-200 max-w-lg w-full">
              <div className="p-6">
                <div className="flex justify-between items-center mb-4">
                  <h2 className="text-xl font-semibold text-slate-800">Détails du Taux d'Indemnité</h2>
                  <button
                    onClick={() => {
                      setShowDetailsModal(false);
                      setSelectedTaux(null);
                    }}
                    className="text-slate-400 hover:text-slate-600 transition-colors"
                  >
                    <X className="h-6 w-6" />
                  </button>
                </div>

                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-slate-500">ID</label>
                      <p className="text-sm text-slate-900">{selectedTaux.id}</p>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-slate-500">Type de Collaborateur</label>
                      <p className="text-sm text-slate-900">{selectedTaux.type_collaborateur_nom || 'Non défini'}</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-slate-500">Taux Déjeuner</label>
                      <p className="text-sm text-slate-900">{parseFloat(selectedTaux.tauxDejeuner).toFixed(2)} MAD</p>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-slate-500">Taux Dîner</label>
                      <p className="text-sm text-slate-900">{parseFloat(selectedTaux.tauxDinner).toFixed(2)} MAD</p>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-slate-500">Taux Hébergement</label>
                      <p className="text-sm text-slate-900">{parseFloat(selectedTaux.tauxAccouchement).toFixed(2)} MAD</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-slate-500">Date de Création</label>
                      <p className="text-sm text-slate-900">
                        {new Date(selectedTaux.created_at).toLocaleDateString('fr-FR', {
                          year: 'numeric',
                          month: 'long',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit'
                        })}
                      </p>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-slate-500">Dernière Modification</label>
                      <p className="text-sm text-slate-900">
                        {new Date(selectedTaux.updated_at).toLocaleDateString('fr-FR', {
                          year: 'numeric',
                          month: 'long',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit'
                        })}
                      </p>
                    </div>
                  </div>

                  {selectedTaux.collaborateurs_count !== undefined && (
                    <div>
                      <label className="block text-sm font-medium text-slate-500">Collaborateurs Utilisant ce Taux</label>
                      <p className="text-sm text-slate-900">
                        {selectedTaux.collaborateurs_count} collaborateur(s)
                      </p>
                    </div>
                  )}
                </div>

                <div className="flex justify-end pt-6">
                  <button
                    onClick={() => {
                      setShowDetailsModal(false);
                      setSelectedTaux(null);
                    }}
                    className="bg-slate-300 hover:bg-slate-400 text-slate-700 py-2.5 px-4 rounded-lg font-medium transition-colors"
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

export default TauxIndemniteManager;