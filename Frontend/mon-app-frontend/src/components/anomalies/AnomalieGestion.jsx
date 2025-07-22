import React, { useState, useCallback } from 'react';
import {
  Search,
  Filter,
  Eye,
  CheckCircle,
  XCircle,
  AlertTriangle,
  Calendar,
  User,
  MapPin,
  Clock,
  ChevronLeft,
  ChevronRight,
  Download,
  Trash2,
  MoreHorizontal,
  AlertCircle,
  TrendingUp,
  BarChart3,
  ListFilter,
  ArrowDownNarrowWide,
  ArrowUpNarrowWide
} from 'lucide-react';

// Import the new AnomalieTable component
import AnomalieTable from './AnomalieTable';
// Import the existing AnomalieDetailModal component
import AnomalieDetailModal from './AnomalieDetailModal';

// Import custom hooks
import useAnomaliesData from '../../hooks/useAnomaliesData';
import useAnomalieActions from '../../hooks/useAnomalieActions';

// Import useAuth from the AuthContext
import { useAuth } from '../../contexts/AuthContext';


const AnomalieGestion = () => {
  // Access authentication state and functions from AuthContext
  const { authReady, isAuthenticated, hasPermission } = useAuth();

  // Use custom hook for data fetching and management
  const {
    anomalies,
    stats,
    loading,
    filters,
    handleFilterChange,
    currentPage,
    setCurrentPage,
    perPage,
    totalPages,
    total,
    sortBy,
    sortOrder,
    handleSort,
    typesList,
    statutsList,
    prioritesList,
    refreshData,
  } = useAnomaliesData();

  // States for selection and modals specific to this component's UI
  const [selectedAnomalies, setSelectedAnomalies] = useState([]);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [selectedAnomalie, setSelectedAnomalie] = useState(null);
  const [showBulkAction, setShowBulkAction] = useState(false);
  const [showStats, setShowStats] = useState(false);
  const [showActionMenu, setShowActionMenu] = useState(null); // To control individual row action menu

  // Use custom hook for anomaly actions
  const {
    loadingAction, // Can be used for a global loading indicator for actions
    handleBulkAction,
    handleAnomalieAction,
    handleUpdatePriorite,
    handleAddCommentaire,
    handleDeleteAnomalie,
  } = useAnomalieActions(refreshData, setSelectedAnomalie, setShowDetailModal);


  // Helper functions for styling and formatting (memoized for performance)
  const getStatutColor = useCallback((statut) => {
    switch (statut) {
      case 'NOUVELLE': return 'bg-blue-100 text-blue-800';
      case 'VUE': return 'bg-yellow-100 text-yellow-800';
      case 'EN_COURS': return 'bg-orange-100 text-orange-800';
      case 'RESOLUE': return 'bg-green-100 text-green-800';
      case 'IGNOREE': return 'bg-gray-100 text-gray-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  }, []);

  const getPrioriteColor = useCallback((priorite) => {
    switch (priorite) {
      case 'CRITIQUE': return 'bg-red-100 text-red-800';
      case 'HAUTE': return 'bg-orange-100 text-orange-800';
      case 'MOYENNE': return 'bg-yellow-100 text-yellow-800';
      case 'BASSE': return 'bg-green-100 text-green-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  }, []);

  const formatDate = useCallback((dateString) => {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    return date.toLocaleDateString('fr-FR', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  }, []);

  const handleSelectAnomalie = (anomalieId) => {
    setSelectedAnomalies(prev =>
      prev.includes(anomalieId)
        ? prev.filter(id => id !== anomalieId)
        : [...prev, anomalieId]
    );
  };

  const handleSelectAll = () => {
    if (selectedAnomalies.length === anomalies.length && anomalies.length > 0) {
      setSelectedAnomalies([]);
    } else {
      setSelectedAnomalies(anomalies.map(a => a.id));
    }
  };

  const renderPaginationButtons = () => {
    const buttons = [];
    const maxButtons = 5; // Nombre maximum de boutons à afficher
    let startPage = Math.max(1, currentPage - Math.floor(maxButtons / 2));
    let endPage = Math.min(totalPages, startPage + maxButtons - 1);

    if (endPage - startPage + 1 < maxButtons) {
        startPage = Math.max(1, endPage - maxButtons + 1);
    }

    for (let i = startPage; i <= endPage; i++) {
      buttons.push(
        <button
          key={i}
          onClick={() => setCurrentPage(i)}
          className={`relative inline-flex items-center px-4 py-2 border text-sm font-medium ${
            i === currentPage
              ? 'z-10 bg-indigo-50 border-indigo-500 text-indigo-600'
              : 'bg-white border-gray-300 text-gray-500 hover:bg-gray-50'
          }`}
        >
          {i}
        </button>
      );
    }
    return buttons;
  };

  // Render a loading state or login prompt if auth is not ready
  if (!authReady) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-100">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
        <p className="ml-4 text-gray-700">Chargement de l'authentification...</p>
      </div>
    );
  }

  // If not authenticated, you might want to redirect to a login page
  // For this example, we'll just show a message.
  if (!isAuthenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-100">
        <p className="text-red-600 text-lg">Vous n'êtes pas authentifié. Veuillez vous connecter.</p>
        {/* You might add a login button here or rely on the AppRouter to handle redirection */}
      </div>
    );
  }

  // If authenticated but no permission to view anomalies
  if (!hasPermission('anomalie:read')) { // Use the 'anomalie:read' permission
    return (
      <div className="min-h-screen flex items-center justify-center bg-red-50">
        <div className="text-center p-8 bg-white rounded-lg shadow-md">
          <div className="text-red-600 text-6xl mb-4">🚫</div>
          <h2 className="text-2xl font-bold text-red-800 mb-2">Accès refusé</h2>
          <p className="text-red-600">Vous n'avez pas les permissions nécessaires pour voir les anomalies.</p>
          <p className="mt-2 text-sm text-gray-600">Contactez votre administrateur si vous pensez que c'est une erreur.</p>
        </div>
      </div>
    );
  }


  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm p-6">
        <h1 className="text-3xl font-bold text-gray-900">Gestion des Anomalies</h1>
        <p className="mt-2 text-sm text-gray-500">
          Visualisez, filtrez et gérez les anomalies détectées.
        </p>
      </div>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
        {/* Stats Section */}
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4 mb-8">
          <div className="bg-white overflow-hidden shadow rounded-lg px-4 py-5 sm:p-6 flex items-center justify-between">
            <div>
              <dt className="text-sm font-medium text-gray-500 truncate">Total Anomalies</dt>
              <dd className="mt-1 text-3xl font-semibold text-gray-900">{stats.total_anomalies}</dd>
            </div>
            <AlertCircle className="h-10 w-10 text-indigo-400" />
          </div>
          <div className="bg-white overflow-hidden shadow rounded-lg px-4 py-5 sm:p-6 flex items-center justify-between">
            <div>
              <dt className="text-sm font-medium text-gray-500 truncate">Nouvelles</dt>
              <dd className="mt-1 text-3xl font-semibold text-blue-600">{stats.nouvelles}</dd>
            </div>
            <AlertTriangle className="h-10 w-10 text-blue-400" />
          </div>
          <div className="bg-white overflow-hidden shadow rounded-lg px-4 py-5 sm:p-6 flex items-center justify-between">
            <div>
              <dt className="text-sm font-medium text-gray-500 truncate">En Cours</dt>
              <dd className="mt-1 text-3xl font-semibold text-orange-600">{stats.en_cours}</dd>
            </div>
            <Clock className="h-10 w-10 text-orange-400" />
          </div>
          <div className="bg-white overflow-hidden shadow rounded-lg px-4 py-5 sm:p-6 flex items-center justify-between">
            <div>
              <dt className="text-sm font-medium text-gray-500 truncate">Résolues</dt>
              <dd className="mt-1 text-3xl font-semibold text-green-600">{stats.resolues}</dd>
            </div>
            <CheckCircle className="h-10 w-10 text-green-400" />
          </div>
        </div>

        {/* Filters and Actions */}
        <div className="bg-white shadow rounded-lg p-6 mb-8">
          <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center"><Filter className="mr-2 h-5 w-5"/> Filtres et Options</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            <div>
              <label htmlFor="type-filter" className="block text-sm font-medium text-gray-700">Type</label>
              <select
                id="type-filter"
                className="mt-1 block w-full pl-3 pr-10 py-2 text-base border-gray-300 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm rounded-md"
                value={filters.type}
                onChange={(e) => handleFilterChange('type', e.target.value)}
              >
                <option value="">Tous les types</option>
                {typesList.map(type => (
                  <option key={type.value} value={type.value}>{type.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="statut-filter" className="block text-sm font-medium text-gray-700">Statut</label>
              <select
                id="statut-filter"
                className="mt-1 block w-full pl-3 pr-10 py-2 text-base border-gray-300 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm rounded-md"
                value={filters.statut}
                onChange={(e) => handleFilterChange('statut', e.target.value)}
              >
                <option value="">Tous les statuts</option>
                {statutsList.map(statut => (
                  <option key={statut.value} value={statut.value}>{statut.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="priorite-filter" className="block text-sm font-medium text-gray-700">Priorité</label>
              <select
                id="priorite-filter"
                className="mt-1 block w-full pl-3 pr-10 py-2 text-base border-gray-300 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm rounded-md"
                value={filters.priorite}
                onChange={(e) => handleFilterChange('priorite', e.target.value)}
              >
                <option value="">Toutes les priorités</option>
                {prioritesList.map(priorite => (
                  <option key={priorite.value} value={priorite.value}>{priorite.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="mission-id-filter" className="block text-sm font-medium text-gray-700">ID Mission</label>
              <input
                type="number"
                id="mission-id-filter"
                className="mt-1 block w-full shadow-sm sm:text-sm border-gray-300 rounded-md"
                value={filters.mission_id}
                onChange={(e) => handleFilterChange('mission_id', e.target.value)}
                placeholder="Ex: 123"
              />
            </div>
            <div>
              <label htmlFor="date-debut-filter" className="block text-sm font-medium text-gray-700">Date Début (depuis)</label>
              <input
                type="date"
                id="date-debut-filter"
                className="mt-1 block w-full shadow-sm sm:text-sm border-gray-300 rounded-md"
                value={filters.date_debut}
                onChange={(e) => handleFilterChange('date_debut', e.target.value)}
              />
            </div>
            <div>
              <label htmlFor="date-fin-filter" className="block text-sm font-medium text-gray-700">Date Fin (jusqu'à)</label>
              <input
                type="date"
                id="date-fin-filter"
                className="mt-1 block w-full shadow-sm sm:text-sm border-gray-300 rounded-md"
                value={filters.date_fin}
                onChange={(e) => handleFilterChange('date_fin', e.target.value)}
              />
            </div>
          </div>
          <div className="mt-6 flex justify-end space-x-3">
            {selectedAnomalies.length > 0 && hasPermission('anomalie:bulk_update') && ( // Permission check for bulk action
              <div className="relative">
                <button
                  onClick={() => setShowBulkAction(!showBulkAction)}
                  className="inline-flex items-center px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
                >
                  Actions en lot ({selectedAnomalies.length}) <ChevronRight className="ml-2 -mr-1 h-5 w-5" />
                </button>
                {showBulkAction && (
                  <div className="origin-top-right absolute right-0 mt-2 w-56 rounded-md shadow-lg bg-white ring-1 ring-black ring-opacity-5 z-10">
                    <div className="py-1" role="menu" aria-orientation="vertical" aria-labelledby="options-menu">
                      <button
                        onClick={() => handleBulkAction(selectedAnomalies, 'marquer_vues')}
                        className="flex items-center w-full px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                        role="menuitem"
                      >
                        <Eye className="mr-2 h-4 w-4" /> Marquer comme vues
                      </button>
                      <button
                        onClick={() => handleBulkAction(selectedAnomalies, 'resoudre_toutes')}
                        className="flex items-center w-full px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                        role="menuitem"
                      >
                        <CheckCircle className="mr-2 h-4 w-4" /> Résoudre toutes
                      </button>
                      <button
                        onClick={() => handleBulkAction(selectedAnomalies, 'ignorer_toutes')}
                        className="flex items-center w-full px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                        role="menuitem"
                      >
                        <XCircle className="mr-2 h-4 w-4" /> Ignorer toutes
                      </button>
                      <button
                        onClick={() => handleBulkAction(selectedAnomalies, 'changer_priorite_lot')}
                        className="flex items-center w-full px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                        role="menuitem"
                      >
                        <TrendingUp className="mr-2 h-4 w-4" /> Changer priorité
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
            {hasPermission('anomalie:view_stats') && (
              <button
                onClick={() => setShowStats(!showStats)}
                className="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
              >
                <BarChart3 className="mr-2 h-5 w-5" /> Afficher Statistiques
              </button>
            )}
            {hasPermission('anomalie:export') && (
              <button
                onClick={() => console.log('Export data - implement API call here')}
                className="inline-flex items-center px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
              >
                <Download className="mr-2 h-5 w-5" /> Exporter
              </button>
            )}
          </div>
        </div>

        {/* Anomalies Table Component */}
        <AnomalieTable
          anomalies={anomalies}
          loading={loading || loadingAction} // Show loading if either data or action is loading
          selectedAnomalies={selectedAnomalies}
          handleSelectAll={handleSelectAll}
          handleSelectAnomalie={handleSelectAnomalie}
          handleSort={handleSort}
          sortBy={sortBy}
          sortOrder={sortOrder}
          typesList={typesList}
          statutsList={statutsList}
          prioritesList={prioritesList}
          formatDate={formatDate}
          getStatutColor={getStatutColor}
          getPrioriteColor={getPrioriteColor}
          handleAnomalieAction={handleAnomalieAction}
          setShowDetailModal={setShowDetailModal}
          setSelectedAnomalie={setSelectedAnomalie}
          showActionMenu={showActionMenu}
          setShowActionMenu={setShowActionMenu}
          hasPermission={hasPermission}
          onUpdatePriorite={handleUpdatePriorite}
          handleAddCommentaire={handleAddCommentaire}
          onDeleteAnomalie={handleDeleteAnomalie}
        />

          {/* Pagination */}
          {totalPages > 1 && (
            <nav
              className="bg-white px-4 py-3 flex items-center justify-between border-t border-gray-200 sm:px-6"
              aria-label="Pagination"
            >
              <div className="flex-1 flex justify-between sm:hidden">
                <button
                  onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                  disabled={currentPage === 1}
                  className="relative inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50"
                >
                  <ChevronLeft className="h-5 w-5" /> Précédent
                </button>
                <button
                  onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                  disabled={currentPage === totalPages}
                  className="ml-3 relative inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50"
                >
                  Suivant <ChevronRight className="h-5 w-5" />
                </button>
              </div>
              <div className="hidden sm:flex-1 sm:flex sm:items-center sm:justify-between">
                <div>
                  <p className="text-sm text-gray-700">
                    Affichage de <span className="font-medium">{(currentPage - 1) * perPage + 1}</span> à{' '}
                    <span className="font-medium">{Math.min(currentPage * perPage, total)}</span> sur{' '}
                    <span className="font-medium">{total}</span> résultats
                  </p>
                </div>
                <div>
                  <nav className="relative z-0 inline-flex rounded-md shadow-sm -space-x-px" aria-label="Pagination">
                    <button
                      onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                      disabled={currentPage === 1}
                      className="relative inline-flex items-center px-2 py-2 rounded-l-md border border-gray-300 bg-white text-sm font-medium text-gray-500 hover:bg-gray-50"
                    >
                      <span className="sr-only">Précédent</span>
                      <ChevronLeft className="h-5 w-5" aria-hidden="true" />
                    </button>
                    {renderPaginationButtons()}
                    <button
                      onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                      disabled={currentPage === totalPages}
                      className="relative inline-flex items-center px-2 py-2 rounded-r-md border border-gray-300 bg-white text-sm font-medium text-gray-500 hover:bg-gray-50"
                    >
                      <span className="sr-only">Suivant</span>
                      <ChevronRight className="h-5 w-5" aria-hidden="true" />
                    </button>
                  </nav>
                </div>
              </div>
            </nav>
          )}
      </main>

      {/* Detail Modal */}
      <AnomalieDetailModal
        showModal={showDetailModal}
        anomalie={selectedAnomalie}
        onClose={() => setShowDetailModal(false)}
        typesList={typesList}
        statutsList={statutsList}
        prioritesList={prioritesList}
        onUpdatePriorite={handleUpdatePriorite}
        onAddCommentaire={handleAddCommentaire}
        onMarkViewed={handleAnomalieAction}
        onResolve={handleAnomalieAction}
        onIgnore={handleAnomalieAction}
        onDeleteAnomalie={handleDeleteAnomalie}
        hasPermission={hasPermission}
      />

      {/* Stats Modal (Simplified - you might want a more elaborate one) */}
      {showStats && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-gray-500 bg-opacity-75 flex justify-center items-center">
          <div className="bg-white rounded-lg shadow-xl max-w-lg w-full p-6">
            <div className="flex justify-between items-center border-b pb-3 mb-4">
              <h3 className="text-lg font-semibold text-gray-900">Statistiques des Anomalies</h3>
              <button
                onClick={() => setShowStats(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <XCircle className="w-6 h-6" />
              </button>
            </div>
            <div className="space-y-4">
              <p className="text-sm font-medium text-gray-500">Total: <span className="font-semibold text-gray-900">{stats.total_anomalies}</span></p>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <h4 className="text-md font-semibold text-gray-800">Par Statut:</h4>
                  <ul className="mt-2 text-sm text-gray-700 space-y-1">
                    <li>Nouvelles: <span className="font-semibold">{stats.nouvelles}</span></li>
                    <li>Vues: <span className="font-semibold">{stats.vues}</span></li>
                    <li>En Cours: <span className="font-semibold">{stats.en_cours}</span></li>
                    <li>Résolues: <span className="font-semibold">{stats.resolues}</span></li>
                    <li>Ignorées: <span className="font-semibold">{stats.ignorees}</span></li>
                  </ul>
                </div>
                <div>
                  <h4 className="text-md font-semibold text-gray-800">Par Type:</h4>
                  <ul className="mt-2 text-sm text-gray-700 space-y-1">
                    {Object.entries(stats.par_type || {}).map(([type, count]) => (
                      <li key={type}>{typesList.find(t => t.value === type)?.label || type}: <span className="font-semibold">{count}</span></li>
                    ))}
                  </ul>
                </div>
              </div>
              <div className="mt-4">
                  <h4 className="text-md font-semibold text-gray-800">Par Priorité:</h4>
                  <ul className="mt-2 text-sm text-gray-700 space-y-1">
                    {Object.entries(stats.par_priorite || {}).map(([priorite, count]) => (
                      <li key={priorite}>{prioritesList.find(p => p.value === priorite)?.label || priorite}: <span className="font-semibold">{count}</span></li>
                    ))}
                  </ul>
              </div>
            </div>
            <div className="mt-6 flex justify-end">
              <button
                onClick={() => setShowStats(false)}
                className="px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
              >
                Fermer
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AnomalieGestion;