import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  PieChart, Pie, Cell, LineChart, Line
} from 'recharts';
import {
  TrendingUp, TrendingDown, Users, Car, AlertTriangle, DollarSign,
  Calendar, Download, RefreshCw, Eye, Target, Clock, CheckCircle2,
  XCircle, AlertCircle, FileText
} from 'lucide-react';

const Dashboarda = () => {
  const { axiosInstance, hasPermission, user } = useAuth();
  
  // États pour les données
  const [dashboardStats, setDashboardStats] = useState(null);
  const [budgetMensuel, setBudgetMensuel] = useState([]);
  const [alertes, setAlertes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  
  // États pour les filtres
  const [dateDebut, setDateDebut] = useState('');
  const [dateFin, setDateFin] = useState('');
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());

  // Vérification des permissions
  const canRead = hasPermission('dashboard:read');
  const canExport = hasPermission('dashboard:export');
  const canViewKpis = hasPermission('dashboard:kpis');
  const canViewAlerts = hasPermission('dashboard:alerts');

  // Fonction pour charger les données du dashboard
  const loadDashboardData = useCallback(async () => {
    if (!canRead) return;
    
    try {
      setError(null);
      const params = {};
      if (dateDebut) params.date_debut = dateDebut;
      if (dateFin) params.date_fin = dateFin;

      const [statsResponse, budgetResponse, alertesResponse] = await Promise.all([
        axiosInstance.get('/api/dashboard/stats', { params }),
        axiosInstance.get(`/api/dashboard/budget/mensuel/${selectedYear}`),
        canViewAlerts ? axiosInstance.get('/api/dashboard/alertes') : Promise.resolve({ data: [] })
      ]);

      setDashboardStats(statsResponse.data);
      setBudgetMensuel(budgetResponse.data);
      setAlertes(alertesResponse.data || []);
    } catch (err) {
      console.error('Erreur lors du chargement des données:', err);
      setError('Erreur lors du chargement des données du dashboard');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [canRead, canViewAlerts, axiosInstance, dateDebut, dateFin, selectedYear]);

  // Fonction de rafraîchissement
  const handleRefresh = () => {
    setRefreshing(true);
    loadDashboardData();
  };

  // Fonction d'export
  const handleExport = async (format) => {
    if (!canExport) return;
    
    try {
      const exportConfig = {
        format: format.toUpperCase(),
        periode: {
          date_debut: dateDebut || new Date(selectedYear, 0, 1).toISOString().split('T')[0],
          date_fin: dateFin || new Date(selectedYear, 11, 31).toISOString().split('T')[0]
        },
        inclure_graphiques: true
      };

      const response = await axiosInstance.post('/api/dashboard/export', exportConfig);
      
      // Créer un blob et télécharger
      const blob = new Blob([JSON.stringify(response.data, null, 2)], { type: 'application/json' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.style.display = 'none';
      a.href = url;
      a.download = `dashboard_export_${format.toLowerCase()}.json`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      console.error('Erreur lors de l\'export:', err);
      alert('Erreur lors de l\'export des données');
    }
  };

  // Charger les données au montage et lors des changements
  useEffect(() => {
    loadDashboardData();
  }, [loadDashboardData]);

  // Composant de carte statistique
  const StatCard = ({ title, value, subtitle, icon: Icon, trend, color = 'blue' }) => {
    const colorClasses = {
      blue: 'bg-blue-500 text-blue-600 bg-blue-50',
      green: 'bg-green-500 text-green-600 bg-green-50',
      red: 'bg-red-500 text-red-600 bg-red-50',
      yellow: 'bg-yellow-500 text-yellow-600 bg-yellow-50',
      purple: 'bg-purple-500 text-purple-600 bg-purple-50'
    };

    return (
      <div className="bg-white rounded-lg shadow-md p-6 border border-gray-200">
        <div className="flex items-center justify-between">
          <div className="flex-1">
            <p className="text-sm font-medium text-gray-600 mb-1">{title}</p>
            <p className="text-2xl font-bold text-gray-900">{value}</p>
            {subtitle && (
              <p className="text-sm text-gray-500 mt-1">{subtitle}</p>
            )}
          </div>
          <div className={`p-3 rounded-full ${colorClasses[color].split(' ')[2]}`}>
            <Icon className={`h-6 w-6 ${colorClasses[color].split(' ')[1]}`} />
          </div>
        </div>
        {trend && (
          <div className="mt-4 flex items-center">
            {trend > 0 ? (
              <TrendingUp className="h-4 w-4 text-green-500" />
            ) : (
              <TrendingDown className="h-4 w-4 text-red-500" />
            )}
            <span className={`text-sm ml-1 ${trend > 0 ? 'text-green-600' : 'text-red-600'}`}>
              {Math.abs(trend)}%
            </span>
          </div>
        )}
      </div>
    );
  };

  // Composant d'alerte
  const AlertItem = ({ alerte }) => {
    const severityColors = {
      INFO: 'bg-blue-50 border-blue-200 text-blue-800',
      WARNING: 'bg-yellow-50 border-yellow-200 text-yellow-800',
      ERROR: 'bg-red-50 border-red-200 text-red-800'
    };

    const SeverityIcon = {
      INFO: AlertCircle,
      WARNING: AlertTriangle,
      ERROR: XCircle
    };

    const Icon = SeverityIcon[alerte.severite] || AlertCircle;

    return (
      <div className={`p-4 rounded-lg border ${severityColors[alerte.severite] || severityColors.INFO}`}>
        <div className="flex items-start">
          <Icon className="h-5 w-5 mt-0.5 mr-3" />
          <div className="flex-1">
            <h4 className="font-medium">{alerte.titre}</h4>
            <p className="text-sm mt-1">{alerte.message}</p>
            <p className="text-xs mt-2">
              {new Date(alerte.date).toLocaleDateString('fr-FR', {
                day: '2-digit',
                month: '2-digit',
                year: 'numeric',
                hour: '2-digit',
                minute: '2-digit'
              })}
            </p>
          </div>
        </div>
      </div>
    );
  };

  if (!canRead) {
    return (
      <div className="p-6 bg-red-50 border border-red-200 rounded-lg">
        <div className="flex items-center">
          <XCircle className="h-5 w-5 text-red-500 mr-2" />
          <p className="text-red-800">Vous n'avez pas les permissions nécessaires pour accéder au dashboard.</p>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <RefreshCw className="h-8 w-8 animate-spin text-blue-500" />
        <span className="ml-2 text-gray-600">Chargement des données...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6 bg-red-50 border border-red-200 rounded-lg">
        <div className="flex items-center justify-between">
          <div className="flex items-center">
            <AlertTriangle className="h-5 w-5 text-red-500 mr-2" />
            <p className="text-red-800">{error}</p>
          </div>
          <button
            onClick={handleRefresh}
            className="px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700"
          >
            Réessayer
          </button>
        </div>
      </div>
    );
  }

  const stats = dashboardStats;
  if (!stats) return null;

  // Données pour les graphiques
  const missionChartData = stats.missions_mensuelles?.map(m => ({
    mois: m.nom_mois,
    missions: m.nombre_missions,
    budget: parseFloat(m.budget_consomme)
  })) || [];

  const budgetPieData = [
    { name: 'Consommé', value: parseFloat(stats.budget.budget_consomme), color: '#ef4444' },
    { name: 'Restant', value: parseFloat(stats.budget.budget_restant), color: '#22c55e' }
  ];

  return (
    <div className="space-y-6">
      {/* En-tête avec filtres et actions */}
      <div className="bg-white rounded-lg shadow-md p-6">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Dashboard Directeur</h1>
            <p className="text-gray-600 mt-1">
              Bienvenue {user?.prenom} {user?.nom} - Direction: {user?.direction_nom}
            </p>
          </div>
          
          <div className="flex flex-col sm:flex-row gap-4">
            {/* Filtres de date */}
            <div className="flex gap-2">
              <input
                type="date"
                value={dateDebut}
                onChange={(e) => setDateDebut(e.target.value)}
                className="px-3 py-2 border border-gray-300 rounded-md text-sm"
                placeholder="Date début"
              />
              <input
                type="date"
                value={dateFin}
                onChange={(e) => setDateFin(e.target.value)}
                className="px-3 py-2 border border-gray-300 rounded-md text-sm"
                placeholder="Date fin"
              />
            </div>
            
            {/* Actions */}
            <div className="flex gap-2">
              <button
                onClick={handleRefresh}
                disabled={refreshing}
                className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50"
              >
                <RefreshCw className={`h-4 w-4 mr-2 ${refreshing ? 'animate-spin' : ''}`} />
                Actualiser
              </button>
              
              {canExport && (
                <div className="relative group">
                  <button className="flex items-center px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700">
                    <Download className="h-4 w-4 mr-2" />
                    Exporter
                  </button>
                  <div className="absolute right-0 mt-2 w-32 bg-white rounded-md shadow-lg opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all z-10">
                    <button
                      onClick={() => handleExport('pdf')}
                      className="block w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                    >
                      Export PDF
                    </button>
                    <button
                      onClick={() => handleExport('excel')}
                      className="block w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                    >
                      Export Excel
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Cartes de statistiques principales */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          title="Missions Totales"
          value={stats.missions.total_missions}
          subtitle={`${stats.missions.missions_en_cours} en cours`}
          icon={FileText}
          color="blue"
        />
        <StatCard
          title="Budget Restant"
          value={`${parseFloat(stats.budget.budget_restant).toLocaleString()} DH`}
          subtitle={`${stats.budget.pourcentage_consommation.toFixed(1)}% consommé`}
          icon={DollarSign}
          color="green"
        />
        <StatCard
          title="Collaborateurs"
          value={stats.collaborateurs.total_collaborateurs}
          subtitle={`${stats.collaborateurs.collaborateurs_disponibles} disponibles`}
          icon={Users}
          color="purple"
        />
        <StatCard
          title="Véhicules"
          value={stats.vehicules.total_vehicules}
          subtitle={`${stats.vehicules.taux_utilisation.toFixed(1)}% utilisation`}
          icon={Car}
          color="yellow"
        />
      </div>

      {/* KPIs si autorisé */}
      {canViewKpis && (
        <div className="bg-white rounded-lg shadow-md p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
            <Target className="h-5 w-5 mr-2" />
            Indicateurs Clés (KPIs)
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-blue-50 p-4 rounded-lg">
              <p className="text-sm text-blue-600 font-medium">Temps Moyen Validation</p>
              <p className="text-2xl font-bold text-blue-900">{stats.kpis.temps_moyen_validation.toFixed(1)} jours</p>
            </div>
            <div className="bg-green-50 p-4 rounded-lg">
              <p className="text-sm text-green-600 font-medium">Taux de Validation</p>
              <p className="text-2xl font-bold text-green-900">{stats.kpis.taux_validation.toFixed(1)}%</p>
            </div>
            <div className="bg-purple-50 p-4 rounded-lg">
              <p className="text-sm text-purple-600 font-medium">Coût Moyen Mission</p>
              <p className="text-2xl font-bold text-purple-900">{parseFloat(stats.kpis.cout_moyen_mission).toLocaleString()} DH</p>
            </div>
            <div className="bg-yellow-50 p-4 rounded-lg">
              <p className="text-sm text-yellow-600 font-medium">Économie Réalisée</p>
              <p className="text-2xl font-bold text-yellow-900">{parseFloat(stats.kpis.economie_budget).toLocaleString()} DH</p>
            </div>
          </div>
        </div>
      )}

      {/* Graphiques */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Graphique des missions mensuelles */}
        <div className="bg-white rounded-lg shadow-md p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Missions Mensuelles</h2>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={missionChartData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="mois" />
              <YAxis />
              <Tooltip />
              <Legend />
              <Bar dataKey="missions" fill="#3b82f6" name="Nombre de missions" />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Graphique de répartition du budget */}
        <div className="bg-white rounded-lg shadow-md p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Répartition Budget</h2>
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={budgetPieData}
                cx="50%"
                cy="50%"
                innerRadius={60}
                outerRadius={100}
                paddingAngle={5}
                dataKey="value"
              >
                {budgetPieData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip formatter={(value) => `${value.toLocaleString()} DH`} />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Statistiques détaillées */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Top collaborateurs */}
        <div className="bg-white rounded-lg shadow-md p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Top Collaborateurs</h2>
          <div className="space-y-3">
            {stats.top_collaborateurs?.slice(0, 5).map((collab, index) => (
              <div key={collab.matricule} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                <div className="flex items-center">
                  <div className="bg-blue-100 text-blue-800 rounded-full w-8 h-8 flex items-center justify-center text-sm font-bold mr-3">
                    {index + 1}
                  </div>
                  <div>
                    <p className="font-medium">{collab.prenom} {collab.nom}</p>
                    <p className="text-sm text-gray-600">{collab.matricule}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="font-semibold">{collab.nombre_missions} missions</p>
                  <p className="text-sm text-gray-600">{parseFloat(collab.montant_total).toLocaleString()} DH</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Anomalies */}
        <div className="bg-white rounded-lg shadow-md p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
            <AlertTriangle className="h-5 w-5 mr-2 text-red-500" />
            Anomalies
          </h2>
          <div className="grid grid-cols-2 gap-4">
            <div className="text-center p-4 bg-red-50 rounded-lg">
              <p className="text-2xl font-bold text-red-600">{stats.anomalies.anomalies_critiques}</p>
              <p className="text-sm text-red-700">Critiques</p>
            </div>
            <div className="text-center p-4 bg-yellow-50 rounded-lg">
              <p className="text-2xl font-bold text-yellow-600">{stats.anomalies.anomalies_en_cours}</p>
              <p className="text-sm text-yellow-700">En cours</p>
            </div>
            <div className="text-center p-4 bg-blue-50 rounded-lg">
              <p className="text-2xl font-bold text-blue-600">{stats.anomalies.anomalies_nouvelles}</p>
              <p className="text-sm text-blue-700">Nouvelles</p>
            </div>
            <div className="text-center p-4 bg-green-50 rounded-lg">
              <p className="text-2xl font-bold text-green-600">{stats.anomalies.anomalies_resolues}</p>
              <p className="text-sm text-green-700">Résolues</p>
            </div>
          </div>
        </div>
      </div>

      {/* Alertes si autorisé */}
      {canViewAlerts && alertes.length > 0 && (
        <div className="bg-white rounded-lg shadow-md p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
            <AlertCircle className="h-5 w-5 mr-2 text-yellow-500" />
            Alertes ({alertes.length})
          </h2>
          <div className="space-y-3 max-h-64 overflow-y-auto">
            {alertes.map((alerte, index) => (
              <AlertItem key={index} alerte={alerte} />
            ))}
          </div>
        </div>
      )}

      {/* Pied de page */}
      <div className="bg-white rounded-lg shadow-md p-4">
        <div className="flex items-center justify-between text-sm text-gray-600">
          <p>Dernière mise à jour: {new Date(stats.derniere_mise_a_jour).toLocaleString('fr-FR')}</p>
          <div className="flex items-center">
            <CheckCircle2 className="h-4 w-4 text-green-500 mr-2" />
            <span>Données synchronisées</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboarda;