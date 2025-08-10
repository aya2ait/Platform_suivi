import React, { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import {
  TrendingUp,
  TrendingDown,
  AlertTriangle,
  Users,
  Calendar,
  DollarSign,
  BarChart3,
  Target,
  Clock,
  CheckCircle,
  AlertCircle,
  XCircle,
  Filter
} from 'lucide-react';

const BudgetAnalysis = () => {
  const { axiosInstance, user, isAuthenticated } = useAuth();
  const [analysis, setAnalysis] = useState(null);
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  
  // États pour les filtres
  const [selectedMois, setSelectedMois] = useState('');
  const [selectedAnnee, setSelectedAnnee] = useState('');

  // Générer les options de mois et années
  const moisOptions = [
    { value: '', label: 'Mois actuel' },
    { value: '01', label: 'Janvier' },
    { value: '02', label: 'Février' },
    { value: '03', label: 'Mars' },
    { value: '04', label: 'Avril' },
    { value: '05', label: 'Mai' },
    { value: '06', label: 'Juin' },
    { value: '07', label: 'Juillet' },
    { value: '08', label: 'Août' },
    { value: '09', label: 'Septembre' },
    { value: '10', label: 'Octobre' },
    { value: '11', label: 'Novembre' },
    { value: '12', label: 'Décembre' }
  ];

  const currentYear = new Date().getFullYear();
  const anneeOptions = [
    { value: '', label: 'Année actuelle' },
    ...Array.from({ length: 11 }, (_, i) => {
      const year = currentYear - 5 + i;
      return { value: year.toString(), label: year.toString() };
    })
  ];

  // Fonction pour récupérer l'analyse complète
  const fetchAnalysis = async (mois = null, annee = null) => {
    try {
      setRefreshing(true);
      
      // Construire les paramètres de requête
      const params = new URLSearchParams();
      if (mois) params.append('mois', mois);
      if (annee) params.append('annee', annee);
      
      const queryString = params.toString();
      const urlSuffix = queryString ? `?${queryString}` : '';

      const [analysisResponse, alertsResponse] = await Promise.all([
        axiosInstance.get(`/budget/analyse${urlSuffix}`),
        axiosInstance.get(`/budget/alertes${urlSuffix}`)
      ]);

      setAnalysis(analysisResponse.data);
      setAlerts(alertsResponse.data);
      setError(null);
    } catch (err) {
      console.error('Erreur lors de la récupération des analyses:', err);
      setError(err.response?.data?.detail || 'Erreur lors du chargement des données');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  // Effet pour charger les données initiales
  useEffect(() => {
    if (isAuthenticated) {
      fetchAnalysis(selectedMois || null, selectedAnnee || null);
    }
  }, [isAuthenticated]);

  // Effet pour recharger quand les filtres changent
  useEffect(() => {
    if (isAuthenticated && (selectedMois !== '' || selectedAnnee !== '')) {
      fetchAnalysis(selectedMois || null, selectedAnnee || null);
    }
  }, [selectedMois, selectedAnnee, isAuthenticated]);

  // Fonction pour réinitialiser les filtres
  const resetFilters = () => {
    setSelectedMois('');
    setSelectedAnnee('');
    fetchAnalysis(null, null);
  };

  // Fonction pour formater les montants
  const formatAmount = (amount) => {
    return new Intl.NumberFormat('fr-FR', {
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(amount) + ' MAD';
  };

  // Fonction pour obtenir la couleur du statut
  const getStatusColor = (statut) => {
    switch (statut) {
      case 'NORMAL': return 'text-emerald-600 bg-emerald-100';
      case 'ATTENTION': return 'text-yellow-600 bg-yellow-100';
      case 'CRITIQUE': return 'text-red-600 bg-red-100';
      default: return 'text-slate-600 bg-slate-100';
    }
  };

  // Fonction pour obtenir la couleur des alertes
  const getAlertColor = (niveau) => {
    switch (niveau) {
      case 'INFO': return 'border-blue-200 bg-blue-50 text-blue-800';
      case 'WARNING': return 'border-yellow-200 bg-yellow-50 text-yellow-800';
      case 'DANGER': return 'border-red-200 bg-red-50 text-red-800';
      default: return 'border-slate-200 bg-slate-50 text-slate-800';
    }
  };

  // Fonction pour obtenir l'icône d'alerte
  const getAlertIcon = (niveau) => {
    switch (niveau) {
      case 'INFO': return <CheckCircle className="h-5 w-5" />;
      case 'WARNING': return <AlertCircle className="h-5 w-5" />;
      case 'DANGER': return <XCircle className="h-5 w-5" />;
      default: return <AlertTriangle className="h-5 w-5" />;
    }
  };

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-slate-50">
        <div className="text-center p-8 rounded-2xl shadow-xl bg-white border border-slate-100 max-w-md">
          <div className="w-16 h-16 mx-auto mb-4 bg-blue-100 rounded-full flex items-center justify-center">
            <Users className="w-8 h-8 text-blue-600" />
          </div>
          <h3 className="text-xl font-semibold mb-2 text-slate-800">Connexion Requise</h3>
          <p className="text-slate-600">Veuillez vous connecter pour accéder aux analyses budgétaires.</p>
        </div>
      </div>
    );
  }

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
            <XCircle className="w-8 h-8 text-red-600" />
          </div>
          <h3 className="text-xl font-semibold mb-2 text-slate-800">Erreur</h3>
          <p className="text-slate-600 mb-4">{error}</p>
          <button
            onClick={() => fetchAnalysis(selectedMois || null, selectedAnnee || null)}
            className="px-6 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
          >
            Réessayer
          </button>
        </div>
      </div>
    );
  }

  if (!analysis) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-slate-50">
        <div className="text-center p-8 rounded-2xl shadow-xl bg-white border border-slate-100 max-w-md">
          <div className="w-16 h-16 mx-auto mb-4 bg-slate-100 rounded-full flex items-center justify-center">
            <BarChart3 className="w-8 h-8 text-slate-400" />
          </div>
          <h3 className="text-xl font-semibold mb-2 text-slate-800">Aucune Donnée</h3>
          <p className="text-slate-600">Aucune donnée d'analyse disponible.</p>
        </div>
      </div>
    );
  }

  const { budget } = analysis;

  return (
    <div className="min-h-screen bg-slate-50 p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-slate-800 mb-2">Analyse Budgétaire</h1>
          <p className="text-slate-600">Direction: {budget.nom}</p>
          <p className="text-sm text-slate-500">
            Période: {budget.mois}/{budget.annee} • Directeur: {user?.nom} {user?.prenom}
          </p>
        </div>

        {/* Filtres */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex flex-col sm:flex-row gap-3">
              <div>
                <label className="block text-sm font-medium mb-2 text-slate-700">Mois</label>
                <select
                  value={selectedMois}
                  onChange={(e) => setSelectedMois(e.target.value)}
                  className="px-4 py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors text-sm"
                >
                  {moisOptions.map(option => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>
              
              <div>
                <label className="block text-sm font-medium mb-2 text-slate-700">Année</label>
                <select
                  value={selectedAnnee}
                  onChange={(e) => setSelectedAnnee(e.target.value)}
                  className="px-4 py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors text-sm"
                >
                  {anneeOptions.map(option => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            
            <div className="flex gap-3">
              <button
                onClick={resetFilters}
                className="flex items-center px-4 py-2.5 text-slate-600 border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors"
              >
                <Filter className="h-4 w-4 mr-2" />
                Réinitialiser
              </button>
              
              <button
                onClick={() => fetchAnalysis(selectedMois || null, selectedAnnee || null)}
                disabled={refreshing}
                className="flex items-center px-6 py-2.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 transition-colors"
              >
                <BarChart3 className={`h-4 w-4 mr-2 ${refreshing ? 'animate-spin' : ''}`} />
                {refreshing ? 'Actualisation...' : 'Actualiser'}
              </button>
            </div>
          </div>
        </div>

        {/* Résumé budgétaire */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-600">Budget Initial</p>
                <p className="text-2xl font-bold text-slate-900">
                  {formatAmount(budget.montantInitial)}
                </p>
              </div>
              <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center">
                <Target className="w-6 h-6 text-blue-600" />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-600">Consommé</p>
                <p className="text-2xl font-bold text-slate-900">
                  {formatAmount(budget.montantConsomme)}
                </p>
                <p className="text-sm text-slate-500">
                  {budget.pourcentageConsomme.toFixed(1)}%
                </p>
              </div>
              <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center">
                <DollarSign className="w-6 h-6 text-red-600" />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-600">Restant</p>
                <p className="text-2xl font-bold text-slate-900">
                  {formatAmount(budget.montantRestant)}
                </p>
                <p className="text-sm text-slate-500">
                  {budget.pourcentageRestant.toFixed(1)}%
                </p>
              </div>
              <div className="w-12 h-12 bg-emerald-100 rounded-full flex items-center justify-center">
                <TrendingUp className="w-6 h-6 text-emerald-600" />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-600">Statut</p>
                <span className={`inline-flex px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(budget.statut)}`}>
                  {budget.statut}
                </span>
              </div>
              <div className="w-12 h-12 bg-yellow-100 rounded-full flex items-center justify-center">
                <AlertTriangle className="w-6 h-6 text-yellow-600" />
              </div>
            </div>
          </div>
        </div>

        {/* Barre de progression */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
          <h3 className="text-lg font-semibold text-slate-900 mb-4">Progression Budgétaire</h3>
          <div className="relative">
            <div className="flex mb-2 items-center justify-between">
              <div>
                <span className="text-xs font-semibold inline-block text-blue-600">
                  {budget.pourcentageConsomme.toFixed(1)}% consommé
                </span>
              </div>
              <div className="text-right">
                <span className="text-xs font-semibold inline-block text-slate-600">
                  {formatAmount(budget.montantConsomme)} / {formatAmount(budget.montantInitial)}
                </span>
              </div>
            </div>
            <div className="overflow-hidden h-4 mb-4 text-xs flex rounded-lg bg-slate-200">
              <div
                style={{ width: `${Math.min(budget.pourcentageConsomme, 100)}%` }}
                className={`shadow-none flex flex-col text-center whitespace-nowrap text-white justify-center transition-all duration-500 ${
                  budget.pourcentageConsomme > 90 ? 'bg-red-500' :
                  budget.pourcentageConsomme > 75 ? 'bg-yellow-500' : 'bg-blue-500'
                }`}
              />
            </div>
          </div>
        </div>

        {/* Statistiques des missions */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-600">Total Missions</p>
                <p className="text-2xl font-bold text-slate-900">{analysis.total_missions}</p>
              </div>
              <div className="w-12 h-12 bg-purple-100 rounded-full flex items-center justify-center">
                <Calendar className="w-6 h-6 text-purple-600" />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-600">En Cours</p>
                <p className="text-2xl font-bold text-slate-900">{analysis.missions_en_cours}</p>
              </div>
              <div className="w-12 h-12 bg-orange-100 rounded-full flex items-center justify-center">
                <Clock className="w-6 h-6 text-orange-600" />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-600">Collaborateurs Actifs</p>
                <p className="text-2xl font-bold text-slate-900">{analysis.collaborateurs_actifs}</p>
              </div>
              <div className="w-12 h-12 bg-indigo-100 rounded-full flex items-center justify-center">
                <Users className="w-6 h-6 text-indigo-600" />
              </div>
            </div>
          </div>
        </div>

        {/* Moyennes et projections */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
            <h3 className="text-lg font-semibold text-slate-900 mb-4">Dépense Moyenne</h3>
            <div className="text-center">
              <p className="text-3xl font-bold text-blue-600">
                {formatAmount(analysis.moyenne_depense_par_mission)}
              </p>
              <p className="text-sm text-slate-600 mt-2">par mission</p>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
            <h3 className="text-lg font-semibold text-slate-900 mb-4">Projection Fin de Mois</h3>
            <div className="text-center">
              <p className="text-3xl font-bold text-orange-600">
                {formatAmount(analysis.projection_fin_mois)}
              </p>
              <p className="text-sm text-slate-600 mt-2">estimation</p>
            </div>
          </div>
        </div>

        {/* Alertes budgétaires */}
        {alerts.length > 0 && (
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
            <h3 className="text-lg font-semibold text-slate-900 mb-4">
              Alertes Budgétaires ({alerts.length})
            </h3>
            <div className="space-y-3">
              {alerts.map((alert, index) => (
                <div
                  key={index}
                  className={`border rounded-xl p-4 ${getAlertColor(alert.niveau)}`}
                >
                  <div className="flex items-start">
                    {getAlertIcon(alert.niveau)}
                    <div className="ml-3 flex-1">
                      <p className="font-medium">{alert.type}</p>
                      <p className="text-sm mt-1">{alert.message}</p>
                      <p className="text-xs mt-2">
                        Seuil atteint: {alert.seuil_atteint.toFixed(1)}%
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Dépenses récentes */}
        {analysis.depenses_recentes && analysis.depenses_recentes.length > 0 && (
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
            <div className="p-6 border-b border-slate-200">
              <h3 className="text-lg font-semibold text-slate-900">Dépenses Récentes</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200">
                <thead className="bg-slate-900 text-white">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-bold uppercase tracking-wider">
                      Mission
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-bold uppercase tracking-wider">
                      Collaborateur
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-bold uppercase tracking-wider">
                      Montant
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-bold uppercase tracking-wider">
                      Date
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-bold uppercase tracking-wider">
                      Statut
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-slate-200">
                  {analysis.depenses_recentes.slice(0, 10).map((depense, index) => (
                    <tr key={index} className="hover:bg-slate-50 transition-colors">
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-900">
                        {depense.objet_mission}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-900">
                        {depense.collaborateur_prenom} {depense.collaborateur_nom}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-slate-900">
                        {formatAmount(depense.montant)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-500">
                        {new Date(depense.date_mission).toLocaleDateString('fr-FR')}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                          depense.statut_affectation === 'AFFECTE' ? 'bg-emerald-100 text-emerald-800' :
                          depense.statut_affectation === 'EN_ATTENTE' ? 'bg-yellow-100 text-yellow-800' :
                          'bg-slate-100 text-slate-800'
                        }`}>
                          {depense.statut_affectation}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default BudgetAnalysis;