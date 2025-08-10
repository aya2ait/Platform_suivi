import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import {
  Plus,
  Edit,
  Trash2,
  Search, // Not used but kept for consistency
  Calendar, // Not used but kept for consistency
  Building,
  TrendingUp,
  DollarSign,
  BarChart3,
  Filter
} from 'lucide-react';

const BudgetAdmin = () => {
  // FIX: Added 'authReady' to the destructuring from useAuth()
  const { axiosInstance, hasPermission, user, loadingAuth, authReady } = useAuth(); 

  // États principaux
  const [budgets, setBudgets] = useState([]);
  const [stats, setStats] = useState(null);
  const [directions, setDirections] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // États de pagination et filtres
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [perPage] = useState(20);
  const [filters, setFilters] = useState({
    direction_id: '',
    mois: '',
    annee: new Date().getFullYear()
  });

  // États des modales
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedBudget, setSelectedBudget] = useState(null);

  // États du formulaire
  const [formData, setFormData] = useState({
    direction_id: '',
    mois: '',
    annee: new Date().getFullYear(),
    montantAlloue: ''
  });

  // --- NEW PERMISSION CHECK LOGIC ---
  // Determine if the user has any admin-level permission
  const hasAdminBudgetAccess = useCallback(() => {
    if (loadingAuth || !user || !user.permissions) {
      return false;
    }
    // Check if any permission starts with 'admin:'
    return user.permissions.some(perm => perm.startsWith('admin:budget:'));
  }, [user, loadingAuth]);

  // Render loading state while authentication is being checked
  if (loadingAuth) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mb-4 mx-auto"></div>
          <p className="text-gray-600">Chargement des permissions...</p>
        </div>
      </div>
    );
  }

  // Render access denied if no admin budget permission is found
  if (!hasAdminBudgetAccess()) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-50">
        <div className="text-center">
          <div className="text-red-500 text-6xl mb-4">🚫</div>
          <h2 className="text-2xl font-bold text-gray-800 mb-2">Accès refusé</h2>
          <p className="text-gray-600">Vous n'avez pas les permissions nécessaires pour accéder à cette page.</p>
        </div>
      </div>
    );
  }
  // --- END NEW PERMISSION CHECK LOGIC ---

  // Récupération des directions
  const fetchDirections = useCallback(async () => {
    try {
      // Vérifier les permissions avant de faire l'appel
      if (!hasPermission('direction:read')) {
        setError("Vous n'avez pas la permission de consulter les directions.");
        return;
      }

      // Utiliser l'endpoint correct avec les paramètres de base
      const params = new URLSearchParams({
        page: '1',
        size: '100', // Récupérer toutes les directions pour le dropdown
      });

      const response = await axiosInstance.get(`/admin/directions?${params.toString()}`);
      const data = response.data;
      
      // Adapter selon la structure de réponse (items ou directement data)
      setDirections(data.items || data);
    } catch (err) {
      console.error('Erreur lors du chargement des directions:', err.response?.data || err.message);
      setError(err.response?.data?.detail || err.message || 'Erreur lors du chargement des directions.');
    }
  }, [axiosInstance, hasPermission]);

  // Récupération des budgets
  const fetchBudgets = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const params = new URLSearchParams({
        page: currentPage.toString(),
        per_page: perPage.toString()
      });

      if (filters.direction_id) params.append('direction_id', filters.direction_id);
      if (filters.mois) params.append('mois', filters.mois);
      if (filters.annee) params.append('annee', filters.annee.toString());

      const response = await axiosInstance.get(`/budgets?${params}`);
      setBudgets(response.data.budgets);
      setTotalItems(response.data.total);
      setTotalPages(Math.ceil(response.data.total / perPage));
    } catch (err) {
      setError('Erreur lors du chargement des budgets');
      console.error('Erreur:', err);
    } finally {
      setLoading(false);
    }
  }, [axiosInstance, currentPage, perPage, filters]);

  // Récupération des statistiques
  const fetchStats = useCallback(async () => {
    try {
      const params = filters.annee ? `?annee=${filters.annee}` : '';
      const response = await axiosInstance.get(`/budgets/stats${params}`);
      setStats(response.data);
    } catch (err) {
      console.error('Erreur lors du chargement des statistiques:', err);
      setError('Erreur lors du chargement des statistiques.'); // Set error state
    }
  }, [axiosInstance, filters.annee]);

  // Création d'un budget
  const handleCreateBudget = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null); // Clear previous errors

    try {
      await axiosInstance.post('/budgets', {
        ...formData,
        direction_id: parseInt(formData.direction_id),
        mois: parseInt(formData.mois),
        annee: parseInt(formData.annee),
        montantAlloue: parseFloat(formData.montantAlloue)
      });

      setShowCreateModal(false);
      resetForm();
      fetchBudgets();
      fetchStats();
    } catch (err) {
      setError('Erreur lors de la création du budget. Veuillez vérifier les données.');
      console.error('Erreur:', err);
    } finally {
      setLoading(false);
    }
  };

  // Modification d'un budget
  const handleUpdateBudget = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null); // Clear previous errors

    try {
      await axiosInstance.put(`/budgets/${selectedBudget.id}`, {
        montantAlloue: parseFloat(formData.montantAlloue)
      });

      setShowEditModal(false);
      setSelectedBudget(null);
      resetForm();
      fetchBudgets();
      fetchStats();
    } catch (err) {
      setError('Erreur lors de la modification du budget. Assurez-vous que le montant est valide.');
      console.error('Erreur:', err);
    } finally {
      setLoading(false);
    }
  };

  // Suppression d'un budget
  const handleDeleteBudget = async (budgetId) => {
    // Replace window.confirm with a custom modal for better UX
    if (!window.confirm('Êtes-vous sûr de vouloir supprimer ce budget ?')) {
      return;
    }

    setLoading(true);
    setError(null); // Clear previous errors
    try {
      await axiosInstance.delete(`/budgets/${budgetId}`);
      fetchBudgets();
      fetchStats();
    } catch (err) {
      setError('Erreur lors de la suppression du budget.');
      console.error('Erreur:', err);
    } finally {
      setLoading(false);
    }
  };

  // Réinitialisation du formulaire
  const resetForm = () => {
    setFormData({
      direction_id: '',
      mois: '',
      annee: new Date().getFullYear(),
      montantAlloue: ''
    });
  };

  // Ouverture de la modale d'édition
  const openEditModal = (budget) => {
    setSelectedBudget(budget);
    setFormData({
      direction_id: budget.direction_id,
      mois: budget.mois,
      annee: budget.annee,
      montantAlloue: budget.montantAlloue.toString()
    });
    setShowEditModal(true);
  };

  // Formatage des montants
  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('fr-FR', {
      style: 'currency',
      currency: 'MAD'
    }).format(amount);
  };

  // Formatage des pourcentages
  const formatPercentage = (percentage) => {
    return `${percentage.toFixed(1)}%`;
  };

  // Noms des mois
  const monthNames = [
    'Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin',
    'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre'
  ];

  // Chargement initial
  useEffect(() => {
    // Only fetch data if authentication is ready and user has access
    if (authReady && hasAdminBudgetAccess()) {
      fetchDirections();
      fetchBudgets();
      fetchStats();
    }
  }, [authReady, hasAdminBudgetAccess, fetchDirections, fetchBudgets, fetchStats]); // Added authReady and hasAdminBudgetAccess to dependencies

  return (
    <div className="min-h-screen bg-gray-50 p-6 font-sans"> {/* Added font-sans for better typography */}
      <div className="max-w-7xl mx-auto">
        {/* En-tête */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            Gestion des Budgets Mensuels
          </h1>
          <p className="text-gray-600">
            Administration et suivi des budgets par direction
          </p>
        </div>

        {/* Statistiques */}
        {stats && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            <div className="bg-white rounded-lg shadow p-6 flex items-center">
              <div className="p-3 bg-blue-100 rounded-full">
                <DollarSign className="h-6 w-6 text-blue-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Total Alloué</p>
                <p className="text-2xl font-bold text-gray-900">
                  {formatCurrency(stats.total_alloue)}
                </p>
              </div>
            </div>

            <div className="bg-white rounded-lg shadow p-6 flex items-center">
              <div className="p-3 bg-green-100 rounded-full">
                <TrendingUp className="h-6 w-6 text-green-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Total Consommé</p>
                <p className="text-2xl font-bold text-gray-900">
                  {formatCurrency(stats.total_consomme)}
                </p>
              </div>
            </div>

            <div className="bg-white rounded-lg shadow p-6 flex items-center">
              <div className="p-3 bg-yellow-100 rounded-full">
                <BarChart3 className="h-6 w-6 text-yellow-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Disponible</p>
                <p className="text-2xl font-bold text-gray-900">
                  {formatCurrency(stats.total_disponible)}
                </p>
              </div>
            </div>

            <div className="bg-white rounded-lg shadow p-6 flex items-center">
              <div className="p-3 bg-purple-100 rounded-full">
                <Building className="h-6 w-6 text-purple-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Directions</p>
                <p className="text-2xl font-bold text-gray-900">
                  {stats.nombre_directions}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Filtres et actions */}
        <div className="bg-white rounded-lg shadow mb-6">
          <div className="p-6 border-b border-gray-200">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
              <div className="flex flex-col sm:flex-row gap-4 w-full lg:w-auto">
                <select
                  value={filters.direction_id}
                  onChange={(e) => setFilters(prev => ({...prev, direction_id: e.target.value}))}
                  className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 w-full sm:w-auto"
                >
                  <option value="">Toutes les directions</option>
                  {directions.map(direction => (
                    <option key={direction.id} value={direction.id}>
                      {direction.nom}
                    </option>
                  ))}
                </select>

                <select
                  value={filters.mois}
                  onChange={(e) => setFilters(prev => ({...prev, mois: e.target.value}))}
                  className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 w-full sm:w-auto"
                >
                  <option value="">Tous les mois</option>
                  {monthNames.map((month, index) => (
                      <option key={index + 1} value={index + 1}>
                        {month}
                      </option>
                    ))}
                  </select>

                <input
                  type="number"
                  value={filters.annee}
                  onChange={(e) => setFilters(prev => ({...prev, annee: parseInt(e.target.value) || new Date().getFullYear()}))}
                  placeholder="Année"
                  className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 w-full sm:w-auto"
                  min="2020"
                  max="2030"
                />

                <button
                  onClick={() => {
                    setCurrentPage(1);
                    fetchBudgets();
                    fetchStats();
                  }}
                  className="px-4 py-2 bg-gray-100 text-gray-700 rounded-md hover:bg-gray-200 flex items-center justify-center gap-2 w-full sm:w-auto"
                >
                  <Filter className="h-4 w-4" />
                  Filtrer
                </button>
              </div>

              <button
                onClick={() => setShowCreateModal(true)}
                className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 flex items-center justify-center gap-2 w-full lg:w-auto"
              >
                <Plus className="h-4 w-4" />
                Nouveau Budget
              </button>
            </div>
          </div>
        </div>

        {/* Messages d'erreur */}
        {error && (
          <div className="bg-red-50 border border-red-200 rounded-md p-4 mb-6">
            <div className="text-red-800">{error}</div>
          </div>
        )}

        {/* Table des budgets */}
        <div className="bg-white rounded-lg shadow overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Direction
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Période
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Montant Alloué
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Consommé
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Disponible
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Progression
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {loading ? (
                  <tr>
                    <td colSpan="7" className="px-6 py-4 text-center">
                      <div className="flex items-center justify-center">
                        <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600"></div>
                        <span className="ml-2">Chargement...</span>
                      </div>
                    </td>
                  </tr>
                ) : budgets.length === 0 ? (
                  <tr>
                    <td colSpan="7" className="px-6 py-4 text-center text-gray-500">
                      Aucun budget trouvé
                    </td>
                  </tr>
                ) : (
                  budgets.map((budget) => (
                    <tr key={budget.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="font-medium text-gray-900">
                          {budget.direction_nom}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-900">
                          {monthNames[budget.mois - 1]} {budget.annee}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm font-medium text-gray-900">
                          {formatCurrency(budget.montantAlloue)}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-900">
                          {formatCurrency(budget.montantConsomme)}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-900">
                          {formatCurrency(budget.montantDisponible)}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center">
                          <div className="w-16 bg-gray-200 rounded-full h-2">
                            <div
                              className={`h-2 rounded-full ${
                                budget.pourcentageConsomme > 90 ? 'bg-red-500' :
                                budget.pourcentageConsomme > 70 ? 'bg-yellow-500' : 'bg-green-500'
                              }`}
                              style={{width: `${Math.min(budget.pourcentageConsomme, 100)}%`}}
                            ></div>
                          </div>
                          <span className="ml-2 text-sm text-gray-600">
                            {formatPercentage(budget.pourcentageConsomme)}
                          </span>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                        <button
                          onClick={() => openEditModal(budget)}
                          className="text-indigo-600 hover:text-indigo-900 mr-3"
                        >
                          <Edit className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => handleDeleteBudget(budget.id)}
                          className="text-red-600 hover:text-red-900"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="bg-white px-4 py-3 flex items-center justify-between border-t border-gray-200 sm:px-6">
              <div className="flex-1 flex justify-between sm:hidden">
                <button
                  onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                  disabled={currentPage === 1}
                  className="relative inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50"
                >
                  Précédent
                </button>
                <button
                  onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                  disabled={currentPage === totalPages}
                  className="ml-3 relative inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50"
                >
                  Suivant
                </button>
              </div>
              <div className="hidden sm:flex-1 sm:flex sm:items-center sm:justify-between">
                <div>
                  <p className="text-sm text-gray-700">
                    Affichage de <span className="font-medium">{((currentPage - 1) * perPage) + 1}</span> à{' '}
                    <span className="font-medium">{Math.min(currentPage * perPage, totalItems)}</span> sur{' '}
                    <span className="font-medium">{totalItems}</span> résultats
                  </p>
                </div>
                <div>
                  <nav className="relative z-0 inline-flex rounded-md shadow-sm -space-x-px">
                    <button
                      onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                      disabled={currentPage === 1}
                      className="relative inline-flex items-center px-2 py-2 rounded-l-md border border-gray-300 bg-white text-sm font-medium text-gray-500 hover:bg-gray-50 disabled:opacity-50"
                    >
                      Précédent
                    </button>
                    <button
                      onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                      disabled={currentPage === totalPages}
                      className="relative inline-flex items-center px-2 py-2 rounded-r-md border border-gray-300 bg-white text-sm font-medium text-gray-500 hover:bg-gray-50 disabled:opacity-50"
                    >
                      Suivant
                    </button>
                  </nav>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Modale de création */}
        {showCreateModal && (
          <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50 flex justify-center items-center">
            <div className="relative p-5 border w-96 shadow-lg rounded-md bg-white transform transition-all sm:my-8 sm:align-middle sm:max-w-lg sm:w-full">
              <h3 className="text-lg font-bold text-gray-900 mb-4">Nouveau Budget Mensuel</h3>

              <form onSubmit={handleCreateBudget}>
                <div className="mb-4">
                  <label className="block text-gray-700 text-sm font-bold mb-2">
                    Direction
                  </label>
                  <select
                    value={formData.direction_id}
                    onChange={(e) => setFormData(prev => ({...prev, direction_id: e.target.value}))}
                    required
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="">Sélectionner une direction</option>
                    {directions.map(direction => (
                      <option key={direction.id} value={direction.id}>
                        {direction.nom}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="mb-4">
                  <label className="block text-gray-700 text-sm font-bold mb-2">
                    Mois
                  </label>
                  <select
                    value={formData.mois}
                    onChange={(e) => setFormData(prev => ({...prev, mois: e.target.value}))}
                    required
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="">Sélectionner un mois</option>
                    {monthNames.map((month, index) => (
                      <option key={index + 1} value={index + 1}>
                        {month}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="mb-4">
                  <label className="block text-gray-700 text-sm font-bold mb-2">
                    Année
                  </label>
                  <input
                    type="number"
                    value={formData.annee}
                    onChange={(e) => setFormData(prev => ({...prev, annee: parseInt(e.target.value) || new Date().getFullYear()}))}
                    required
                    min="2020"
                    max="2030"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div className="mb-6">
                  <label className="block text-gray-700 text-sm font-bold mb-2">
                    Montant Alloué (MAD)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={formData.montantAlloue}
                    onChange={(e) => setFormData(prev => ({...prev, montantAlloue: e.target.value}))}
                    required
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div className="flex justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setShowCreateModal(false);
                      resetForm();
                    }}
                    className="px-4 py-2 text-gray-600 border border-gray-300 rounded-md hover:bg-gray-50"
                  >
                    Annuler
                  </button>
                  <button
                    type="submit"
                    disabled={loading}
                    className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50"
                  >
                    {loading ? 'Création...' : 'Créer'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Modale d'édition */}
        {showEditModal && selectedBudget && (
          <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50 flex justify-center items-center">
            <div className="relative p-5 border w-96 shadow-lg rounded-md bg-white transform transition-all sm:my-8 sm:align-middle sm:max-w-lg sm:w-full">
              <h3 className="text-lg font-bold text-gray-900 mb-4">
                Modifier le Budget - {selectedBudget.direction_nom}
              </h3>

              <form onSubmit={handleUpdateBudget}>
                <div className="mb-4">
                  <label className="block text-gray-700 text-sm font-bold mb-2">
                    Période
                  </label>
                  <div className="px-3 py-2 bg-gray-100 border border-gray-300 rounded-md text-gray-700">
                    {monthNames[selectedBudget.mois - 1]} {selectedBudget.annee}
                  </div>
                </div>

                <div className="mb-6">
                  <label className="block text-gray-700 text-sm font-bold mb-2">
                    Montant Alloué (MAD)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={formData.montantAlloue}
                    onChange={(e) => setFormData(prev => ({...prev, montantAlloue: e.target.value}))}
                    required
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div className="flex justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setShowEditModal(false);
                      setSelectedBudget(null);
                      resetForm();
                    }}
                    className="px-4 py-2 text-gray-600 border border-gray-300 rounded-md hover:bg-gray-50"
                  >
                    Annuler
                  </button>
                  <button
                    type="submit"
                    disabled={loading}
                    className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50"
                  >
                    {loading ? 'Modification...' : 'Modifier'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default BudgetAdmin;
