import React, { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { Calendar, TrendingUp, DollarSign, Users, Eye, BarChart3, AlertCircle, CheckCircle, Clock, Edit3, Save, X } from 'lucide-react';

const BudgetMensuelDirecteur = () => {
  const { axiosInstance, user } = useAuth();
  const [budgets, setBudgets] = useState([]);
  const [statistiques, setStatistiques] = useState(null);
  const [selectedBudget, setSelectedBudget] = useState(null);
  const [consommations, setConsommations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [filters, setFilters] = useState({
    annee: new Date().getFullYear(),
    mois: null
  });
  const [activeTab, setActiveTab] = useState('budgets');
  
  // États pour la modification
  const [editingBudget, setEditingBudget] = useState(null);
  const [editMontant, setEditMontant] = useState('');
  const [loadingModify, setLoadingModify] = useState(false);
  const [canModifyCache, setCanModifyCache] = useState({}); // Cache pour les droits de modification

  // Charger les budgets
  const loadBudgets = async () => {
    try {
      const params = new URLSearchParams();
      if (filters.annee) params.append('annee', filters.annee);
      if (filters.mois) params.append('mois', filters.mois);

      const response = await axiosInstance.get(`/budget-directeur/?${params.toString()}`);
      setBudgets(response.data);
      
      // Vérifier les droits de modification pour chaque budget
      const canModifyPromises = response.data.map(async (budget) => {
        try {
          const canModifyResponse = await axiosInstance.get(`/budget-directeur/${budget.id}/can-modify`);
          return { budgetId: budget.id, canModify: canModifyResponse.data.can_modify };
        } catch (err) {
          console.error(`Erreur lors de la vérification des droits pour le budget ${budget.id}:`, err);
          return { budgetId: budget.id, canModify: false };
        }
      });
      
      const canModifyResults = await Promise.all(canModifyPromises);
      const newCanModifyCache = {};
      canModifyResults.forEach(({ budgetId, canModify }) => {
        newCanModifyCache[budgetId] = canModify;
      });
      setCanModifyCache(newCanModifyCache);
      
    } catch (err) {
      setError('Erreur lors du chargement des budgets');
      console.error(err);
    }
  };

  // Charger les statistiques
  const loadStatistiques = async () => {
    try {
      const params = new URLSearchParams();
      if (filters.annee) params.append('annee', filters.annee);

      const response = await axiosInstance.get(`/budget-directeur/statistiques?${params.toString()}`);
      setStatistiques(response.data);
    } catch (err) {
      setError('Erreur lors du chargement des statistiques');
      console.error(err);
    }
  };

  // Charger les consommations d'un budget
  const loadConsommations = async (budgetId) => {
    try {
      const response = await axiosInstance.get(`/budget-directeur/${budgetId}/consommations`);
      setConsommations(response.data);
    } catch (err) {
      setError('Erreur lors du chargement des consommations');
      console.error(err);
    }
  };

  // Modifier un budget
  const handleModifyBudget = async (budgetId) => {
    if (!editMontant || parseFloat(editMontant) <= 0) {
      alert('Veuillez saisir un montant valide');
      return;
    }

    setLoadingModify(true);
    try {
      const response = await axiosInstance.put(`/budget-directeur/${budgetId}`, {
        montantAlloue: parseFloat(editMontant)
      });

      // Mettre à jour le budget dans la liste
      setBudgets(prev => prev.map(budget => 
        budget.id === budgetId 
          ? { ...budget, montantAlloue: parseFloat(editMontant), budget_restant: parseFloat(editMontant) - budget.montantConsomme, pourcentage_utilise: (budget.montantConsomme / parseFloat(editMontant)) * 100 }
          : budget
      ));

      // Mettre à jour le budget sélectionné s'il s'agit du même
      if (selectedBudget && selectedBudget.id === budgetId) {
        setSelectedBudget(prev => ({
          ...prev,
          montantAlloue: parseFloat(editMontant),
          budget_restant: parseFloat(editMontant) - prev.montantConsomme,
          pourcentage_utilise: (prev.montantConsomme / parseFloat(editMontant)) * 100
        }));
      }

      // Recharger les statistiques
      await loadStatistiques();

      // Réinitialiser l'état d'édition
      setEditingBudget(null);
      setEditMontant('');
      
      alert('Budget modifié avec succès');
    } catch (err) {
      console.error('Erreur lors de la modification:', err);
      alert(err.response?.data?.message || 'Erreur lors de la modification du budget');
    } finally {
      setLoadingModify(false);
    }
  };

  // Commencer l'édition d'un budget
  const startEdit = (budget) => {
    setEditingBudget(budget.id);
    setEditMontant(budget.montantAlloue.toString());
  };

  // Annuler l'édition
  const cancelEdit = () => {
    setEditingBudget(null);
    setEditMontant('');
  };

  // Charger les données au montage et lors des changements de filtres
  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      await Promise.all([loadBudgets(), loadStatistiques()]);
      setLoading(false);
    };
    loadData();
  }, [filters]);

  // Voir les détails d'un budget
  const handleViewDetails = async (budget) => {
    setSelectedBudget(budget);
    await loadConsommations(budget.id);
    setActiveTab('details');
  };

  // Formater les montants
  const formatAmount = (amount) => {
    return new Intl.NumberFormat('fr-FR', {
      style: 'currency',
      currency: 'MAD',
      minimumFractionDigits: 2
    }).format(amount);
  };

  // Obtenir la couleur selon le pourcentage d'utilisation
  const getUsageColor = (percentage) => {
    if (percentage < 50) return 'text-emerald-600';
    if (percentage < 80) return 'text-yellow-600';
    return 'text-red-600';
  };

  // Obtenir l'icône de statut
  const getStatusIcon = (statut) => {
    switch (statut) {
      case 'planifiee': return <Clock className="w-4 h-4 text-blue-500" />;
      case 'en_cours': return <AlertCircle className="w-4 h-4 text-yellow-500" />;
      case 'terminee': return <CheckCircle className="w-4 h-4 text-emerald-500" />;
      default: return <AlertCircle className="w-4 h-4 text-slate-500" />;
    }
  };

  if (loading) {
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

  return (
    <div className="min-h-screen bg-slate-50 p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-slate-800 mb-2 flex items-center justify-center gap-3">
            <DollarSign className="w-8 h-8 text-blue-600" />
            Budget Mensuel - {user?.direction_nom || 'Ma Direction'}
          </h1>
          <p className="text-slate-600">Consultez et analysez vos budgets mensuels</p>
        </div>

        {/* Filtres */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-2 text-slate-700">Année</label>
              <select
                value={filters.annee}
                onChange={(e) => setFilters(prev => ({ ...prev, annee: parseInt(e.target.value) }))}
                className="w-full px-4 py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors text-sm"
              >
                {Array.from({ length: 6 }, (_, i) => new Date().getFullYear() - i).map(year => (
                  <option key={year} value={year}>{year}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-2 text-slate-700">Mois</label>
              <select
                value={filters.mois || ''}
                onChange={(e) => setFilters(prev => ({ ...prev, mois: e.target.value ? parseInt(e.target.value) : null }))}
                className="w-full px-4 py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors text-sm"
              >
                <option value="">Tous les mois</option>
                {Array.from({ length: 12 }, (_, i) => i + 1).map(month => (
                  <option key={month} value={month}>
                    {new Date(2024, month - 1).toLocaleDateString('fr-FR', { month: 'long' })}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Onglets */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
          <div className="border-b border-slate-200">
            <nav className="flex">
              <button
                onClick={() => setActiveTab('budgets')}
                className={`flex-1 py-4 px-6 text-sm font-medium transition-colors flex items-center justify-center gap-2 ${
                  activeTab === 'budgets'
                    ? 'bg-blue-50 text-blue-600 border-b-2 border-blue-600'
                    : 'text-slate-500 hover:text-slate-700 hover:bg-slate-50'
                }`}
              >
                <Calendar className="w-4 h-4" />
                Budgets Mensuels
              </button>
              <button
                onClick={() => setActiveTab('statistiques')}
                className={`flex-1 py-4 px-6 text-sm font-medium transition-colors flex items-center justify-center gap-2 ${
                  activeTab === 'statistiques'
                    ? 'bg-blue-50 text-blue-600 border-b-2 border-blue-600'
                    : 'text-slate-500 hover:text-slate-700 hover:bg-slate-50'
                }`}
              >
                <BarChart3 className="w-4 h-4" />
                Statistiques
              </button>
              {selectedBudget && (
                <button
                  onClick={() => setActiveTab('details')}
                  className={`flex-1 py-4 px-6 text-sm font-medium transition-colors flex items-center justify-center gap-2 ${
                    activeTab === 'details'
                      ? 'bg-blue-50 text-blue-600 border-b-2 border-blue-600'
                      : 'text-slate-500 hover:text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <Eye className="w-4 h-4" />
                  Détails - {selectedBudget.mois_nom} {selectedBudget.annee}
                </button>
              )}
            </nav>
          </div>

          {/* Contenu des onglets */}
          <div className="p-6">
            {activeTab === 'budgets' && (
              <div>
                {budgets.length === 0 ? (
                  <div className="text-center py-16">
                    <div className="w-16 h-16 mx-auto mb-4 bg-slate-100 rounded-full flex items-center justify-center">
                      <Calendar className="w-8 h-8 text-slate-400" />
                    </div>
                    <h3 className="text-lg font-medium text-slate-900 mb-2">Aucun budget trouvé</h3>
                    <p className="text-slate-500">Aucun budget mensuel n'a été trouvé pour les critères sélectionnés.</p>
                  </div>
                ) : (
                  <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {budgets.map((budget) => (
                      <div key={budget.id} className="bg-white p-6 rounded-xl shadow-sm border border-slate-200 hover:shadow-md transition-shadow">
                        <div className="flex justify-between items-start mb-4">
                          <div>
                            <h3 className="text-lg font-semibold text-slate-900">
                              {budget.mois_nom} {budget.annee}
                            </h3>
                            <p className="text-sm text-slate-500">{budget.direction_nom}</p>
                          </div>
                          <div className="flex items-center gap-2">
                            {canModifyCache[budget.id] && (
                              <button
                                onClick={() => startEdit(budget)}
                                className="p-2 text-orange-600 hover:bg-orange-50 rounded-lg transition-colors"
                                title="Modifier le budget"
                                disabled={editingBudget === budget.id}
                              >
                                <Edit3 className="w-4 h-4" />
                              </button>
                            )}
                            <button
                              onClick={() => handleViewDetails(budget)}
                              className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                              title="Voir les détails"
                            >
                              <Eye className="w-5 h-5" />
                            </button>
                          </div>
                        </div>

                        <div className="space-y-3">
                          {editingBudget === budget.id ? (
                            <div className="space-y-3">
                              <div>
                                <label className="block text-sm font-medium text-slate-700 mb-1">
                                  Nouveau montant alloué
                                </label>
                                <input
                                  type="number"
                                  value={editMontant}
                                  onChange={(e) => setEditMontant(e.target.value)}
                                  step="0.01"
                                  min="0"
                                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-sm"
                                  placeholder="Montant en MAD"
                                />
                              </div>
                              <div className="flex gap-2">
                                <button
                                  onClick={() => handleModifyBudget(budget.id)}
                                  disabled={loadingModify}
                                  className="flex-1 flex items-center justify-center gap-1 px-3 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors text-sm"
                                >
                                  {loadingModify ? (
                                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                                  ) : (
                                    <Save className="w-4 h-4" />
                                  )}
                                  Sauver
                                </button>
                                <button
                                  onClick={cancelEdit}
                                  disabled={loadingModify}
                                  className="flex-1 flex items-center justify-center gap-1 px-3 py-2 bg-slate-500 text-white rounded-lg hover:bg-slate-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors text-sm"
                                >
                                  <X className="w-4 h-4" />
                                  Annuler
                                </button>
                              </div>
                            </div>
                          ) : (
                            <>
                              <div className="flex justify-between">
                                <span className="text-sm text-slate-600">Budget alloué</span>
                                <span className="font-semibold text-emerald-600">{formatAmount(budget.montantAlloue)}</span>
                              </div>
                              <div className="flex justify-between">
                                <span className="text-sm text-slate-600">Consommé</span>
                                <span className="font-semibold text-red-600">{formatAmount(budget.montantConsomme)}</span>
                              </div>
                              <div className="flex justify-between">
                                <span className="text-sm text-slate-600">Restant</span>
                                <span className="font-semibold text-blue-600">{formatAmount(budget.budget_restant)}</span>
                              </div>

                              <div className="mt-4">
                                <div className="flex justify-between text-sm mb-1">
                                  <span className="text-slate-600">Utilisation</span>
                                  <span className={`font-semibold ${getUsageColor(budget.pourcentage_utilise)}`}>
                                    {budget.pourcentage_utilise.toFixed(1)}%
                                  </span>
                                </div>
                                <div className="w-full bg-slate-200 rounded-full h-2">
                                  <div
                                    className={`h-2 rounded-full transition-all duration-300 ${
                                      budget.pourcentage_utilise < 50 ? 'bg-emerald-500' :
                                      budget.pourcentage_utilise < 80 ? 'bg-yellow-500' : 'bg-red-500'
                                    }`}
                                    style={{ width: `${Math.min(budget.pourcentage_utilise, 100)}%` }}
                                  ></div>
                                </div>
                              </div>
                            </>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {activeTab === 'statistiques' && statistiques && (
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                <div className="bg-slate-50 p-6 rounded-xl border border-slate-200">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-slate-600">Budget Total Alloué</p>
                      <p className="text-2xl font-bold text-emerald-600">{formatAmount(statistiques.total_alloue)}</p>
                    </div>
                    <div className="w-12 h-12 bg-emerald-100 rounded-full flex items-center justify-center">
                      <TrendingUp className="w-6 h-6 text-emerald-600" />
                    </div>
                  </div>
                </div>

                <div className="bg-slate-50 p-6 rounded-xl border border-slate-200">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-slate-600">Total Consommé</p>
                      <p className="text-2xl font-bold text-red-600">{formatAmount(statistiques.total_consomme)}</p>
                    </div>
                    <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center">
                      <DollarSign className="w-6 h-6 text-red-600" />
                    </div>
                  </div>
                </div>

                <div className="bg-slate-50 p-6 rounded-xl border border-slate-200">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-slate-600">Budget Restant</p>
                      <p className="text-2xl font-bold text-blue-600">{formatAmount(statistiques.budget_restant)}</p>
                    </div>
                    <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center">
                      <BarChart3 className="w-6 h-6 text-blue-600" />
                    </div>
                  </div>
                </div>

                <div className="bg-slate-50 p-6 rounded-xl border border-slate-200">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-slate-600">Pourcentage Utilisé</p>
                      <p className={`text-2xl font-bold ${getUsageColor(statistiques.pourcentage_utilise)}`}>
                        {statistiques.pourcentage_utilise.toFixed(1)}%
                      </p>
                    </div>
                    <div className="w-16 h-16 relative">
                      <svg className="w-16 h-16 transform -rotate-90">
                        <circle
                          cx="32" cy="32" r="28"
                          stroke="currentColor"
                          strokeWidth="4"
                          fill="none"
                          className="text-slate-200"
                        />
                        <circle
                          cx="32" cy="32" r="28"
                          stroke="currentColor"
                          strokeWidth="4"
                          fill="none"
                          strokeDasharray={`${2 * Math.PI * 28}`}
                          strokeDashoffset={`${2 * Math.PI * 28 * (1 - statistiques.pourcentage_utilise / 100)}`}
                          className={
                            statistiques.pourcentage_utilise < 50 ? 'text-emerald-500' :
                            statistiques.pourcentage_utilise < 80 ? 'text-yellow-500' : 'text-red-500'
                          }
                        />
                      </svg>
                    </div>
                  </div>
                </div>

                <div className="bg-slate-50 p-6 rounded-xl border border-slate-200">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-slate-600">Moyenne Mensuelle</p>
                      <p className="text-2xl font-bold text-purple-600">{formatAmount(statistiques.moyenne_mensuelle)}</p>
                    </div>
                    <div className="w-12 h-12 bg-purple-100 rounded-full flex items-center justify-center">
                      <Calendar className="w-6 h-6 text-purple-600" />
                    </div>
                  </div>
                </div>

                <div className="bg-slate-50 p-6 rounded-xl border border-slate-200">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-slate-600">Nombre de Budgets</p>
                      <p className="text-2xl font-bold text-slate-900">{statistiques.nombre_budgets}</p>
                    </div>
                    <div className="w-12 h-12 bg-slate-100 rounded-full flex items-center justify-center">
                      <BarChart3 className="w-6 h-6 text-slate-600" />
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'details' && selectedBudget && (
              <div className="space-y-6">
                <div className="bg-slate-50 p-6 rounded-xl border border-slate-200">
                  <div className="flex justify-between items-center mb-4">
                    <h2 className="text-xl font-bold text-slate-900">
                      Budget de {selectedBudget.mois_nom} {selectedBudget.annee}
                    </h2>
                    {canModifyCache[selectedBudget.id] && (
                      <button
                        onClick={() => startEdit(selectedBudget)}
                        className="flex items-center gap-2 px-4 py-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700 transition-colors"
                        disabled={editingBudget === selectedBudget.id}
                      >
                        <Edit3 className="w-4 h-4" />
                        Modifier le budget
                      </button>
                    )}
                  </div>
                  
                  {editingBudget === selectedBudget.id ? (
                    <div className="space-y-4">
                      <div>
                        <label className="block text-sm font-medium text-slate-700 mb-2">
                          Nouveau montant alloué
                        </label>
                        <input
                          type="number"
                          value={editMontant}
                          onChange={(e) => setEditMontant(e.target.value)}
                          step="0.01"
                          min="0"
                          className="w-full max-w-sm px-4 py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                          placeholder="Montant en MAD"
                        />
                      </div>
                      <div className="flex gap-3">
                        <button
                          onClick={() => handleModifyBudget(selectedBudget.id)}
                          disabled={loadingModify}
                          className="flex items-center gap-2 px-6 py-2.5 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                        >
                          {loadingModify ? (
                            <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                          ) : (
                            <Save className="w-4 h-4" />
                          )}
                          Sauvegarder
                        </button>
                        <button
                          onClick={cancelEdit}
                          disabled={loadingModify}
                          className="flex items-center gap-2 px-6 py-2.5 bg-slate-500 text-white rounded-lg hover:bg-slate-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                        >
                          <X className="w-4 h-4" />
                          Annuler
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4">
                      <div className="text-center p-4 bg-emerald-50 rounded-lg border border-emerald-200">
                        <p className="text-sm text-slate-600">Alloué</p>
                        <p className="text-xl font-bold text-red-600">{formatAmount(selectedBudget.montantConsomme)}</p>
                      </div>
                      <div className="text-center p-4 bg-blue-50 rounded-lg border border-blue-200">
                        <p className="text-sm text-slate-600">Restant</p>
                        <p className="text-xl font-bold text-blue-600">{formatAmount(selectedBudget.budget_restant)}</p>
                      </div>
                      <div className="text-center p-4 bg-slate-50 rounded-lg border border-slate-200">
                        <p className="text-sm text-slate-600">Utilisation</p>
                        <p className={`text-xl font-bold ${getUsageColor(selectedBudget.pourcentage_utilise)}`}>
                          {selectedBudget.pourcentage_utilise.toFixed(1)}%
                        </p>
                      </div>
                    </div>
                  )}
                </div>

                <div className="bg-white rounded-xl shadow-sm border border-slate-200">
                  <div className="p-6 border-b border-slate-200">
                    <h3 className="text-lg font-semibold text-slate-900 flex items-center gap-2">
                      <Users className="w-5 h-5" />
                      Missions du mois ({consommations.length})
                    </h3>
                  </div>
                  <div className="p-6">
                    {consommations.length === 0 ? (
                      <div className="text-center py-12">
                        <div className="w-16 h-16 mx-auto mb-4 bg-slate-100 rounded-full flex items-center justify-center">
                          <Users className="w-8 h-8 text-slate-400" />
                        </div>
                        <p className="text-slate-500">Aucune mission trouvée pour ce mois</p>
                      </div>
                    ) : (
                      <div className="space-y-4">
                        {consommations.map((mission) => (
                          <div key={mission.mission_id} className="border border-slate-200 rounded-xl p-4 hover:bg-slate-50 transition-colors">
                            <div className="flex justify-between items-start mb-3">
                              <div className="flex-1">
                                <h4 className="font-semibold text-slate-900">{mission.objet}</h4>
                                <p className="text-sm text-slate-600 mt-1">
                                  Du {new Date(mission.date_debut).toLocaleDateString('fr-FR')} au {new Date(mission.date_fin).toLocaleDateString('fr-FR')}
                                </p>
                              </div>
                              <div className="flex items-center gap-2">
                                {getStatusIcon(mission.statut)}
                                <span className="text-sm capitalize text-slate-600 px-2 py-1 bg-slate-100 rounded-full">
                                  {mission.statut.replace('_', ' ')}
                                </span>
                              </div>
                            </div>
                            <div className="grid md:grid-cols-2 gap-4">
                              <div className="flex justify-between">
                                <span className="text-sm text-slate-600">Montant total</span>
                                <span className="font-semibold text-emerald-600">{formatAmount(mission.montant_total)}</span>
                              </div>
                              <div className="flex justify-between">
                                <span className="text-sm text-slate-600">Collaborateurs</span>
                                <span className="font-semibold text-blue-600">{mission.nombre_collaborateurs}</span>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default BudgetMensuelDirecteur;