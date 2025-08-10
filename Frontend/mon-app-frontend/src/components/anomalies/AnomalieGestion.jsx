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
  const [showActionMenu, setShowActionMenu] = useState(null);

  // Use custom hook for anomaly actions
  const {
    loadingAction,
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
      case 'RESOLUE': return 'bg-emerald-100 text-emerald-800';
      case 'IGNOREE': return 'bg-slate-100 text-slate-800';
      default: return 'bg-slate-100 text-slate-800';
    }
  }, []);

  const getPrioriteColor = useCallback((priorite) => {
    switch (priorite) {
      case 'CRITIQUE': return 'bg-red-100 text-red-800';
      case 'HAUTE': return 'bg-orange-100 text-orange-800';
      case 'MOYENNE': return 'bg-yellow-100 text-yellow-800';
      case 'BASSE': return 'bg-emerald-100 text-emerald-800';
      default: return 'bg-slate-100 text-slate-800';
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
    const maxButtons = 5;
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
          className={`relative inline-flex items-center px-4 py-2 border text-sm font-medium rounded-lg transition-colors ${
            i === currentPage
              ? 'bg-blue-600 border-blue-600 text-white'
              : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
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
      <div className="min-h-screen flex items-center justify-center p-4 bg-slate-50">
        <div className="flex flex-col items-center p-8 rounded-2xl shadow-xl bg-white border border-slate-100">
          <div className="animate-spin rounded-full h-12 w-12 border-2 border-slate-200 border-t-blue-600 mb-4"></div>
          <p className="text-lg font-medium text-slate-700">Chargement de l'authentification...</p>
        </div>
      </div>
    );
  }

  // If not authenticated, you might want to redirect to a login page
  if (!isAuthenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-slate-50">
        <div className="text-center p-8 rounded-2xl shadow-xl bg-white border border-slate-100 max-w-md">
          <div className="w-16 h-16 mx-auto mb-4 bg-red-100 rounded-full flex items-center justify-center">
            <svg className="w-8 h-8 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z"></path>
            </svg>
          </div>
          <h3 className="text-xl font-semibold mb-2 text-slate-800">Non Authentifié</h3>
          <p className="text-slate-600">Vous n'êtes pas authentifié. Veuillez vous connecter.</p>
        </div>
      </div>
    );
  }

  // If authenticated but no permission to view anomalies
  if (!hasPermission('anomalie:read')) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-slate-50">
        <div className="text-center p-8 rounded-2xl shadow-xl bg-white border border-slate-100 max-w-md">
          <div className="w-16 h-16 mx-auto mb-4 bg-red-100 rounded-full flex items-center justify-center">
            <svg className="w-8 h-8 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z"></path>
            </svg>
          </div>
          <h3 className="text-xl font-semibold mb-2 text-slate-800">Accès Refusé</h3>
          <p className="text-slate-600">Vous n'avez pas les permissions nécessaires pour voir les anomalies.</p>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-slate-50">
        <div className="flex flex-col items-center p-8 rounded-2xl shadow-xl bg-white border border-slate-100">
          <div className="animate-spin rounded-full h-12 w-12 border-2 border-slate-200 border-t-blue-600 mb-4"></div>
          <p className="text-lg font-medium text-slate-700">Chargement des anomalies...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-slate-800 mb-2">Gestion des Anomalies</h1>
          <p className="text-slate-600">Visualisez, filtrez et gérez les anomalies détectées</p>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4 mb-8">
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-600">Total Anomalies</p>
                <p className="text-2xl font-bold text-slate-900">{stats.total_anomalies}</p>
              </div>
              <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                <AlertCircle className="h-6 w-6 text-blue-600" />
              </div>
            </div>
          </div>
          
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-600">Nouvelles</p>
                <p className="text-2xl font-bold text-blue-600">{stats.nouvelles}</p>
              </div>
              <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                <AlertTriangle className="h-6 w-6 text-blue-600" />
              </div>
            </div>
          </div>
          
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-600">En Cours</p>
                <p className="text-2xl font-bold text-orange-600">{stats.en_cours}</p>
              </div>
              <div className="w-12 h-12 bg-orange-100 rounded-lg flex items-center justify-center">
                <Clock className="h-6 w-6 text-orange-600" />
              </div>
            </div>
          </div>
          
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-600">Résolues</p>
                <p className="text-2xl font-bold text-emerald-600">{stats.resolues}</p>
              </div>
              <div className="w-12 h-12 bg-emerald-100 rounded-lg flex items-center justify-center">
                <CheckCircle className="h-6 w-6 text-emerald-600" />
              </div>
            </div>
          </div>
        </div>

        {/* Filtres */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
          <div className="flex items-center gap-2 mb-6">
            <Filter className="h-5 w-5 text-slate-600" />
            <h2 className="text-lg font-semibold text-slate-800">Filtres et Recherche</h2>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            <div>
              <label htmlFor="type-filter" className="block text-sm font-medium mb-2 text-slate-700">Type</label>
              <select
                id="type-filter"
                className="w-full px-4 py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors text-sm"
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
              <label htmlFor="statut-filter" className="block text-sm font-medium mb-2 text-slate-700">Statut</label>
              <select
                id="statut-filter"
                className="w-full px-4 py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors text-sm"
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
              <label htmlFor="priorite-filter" className="block text-sm font-medium mb-2 text-slate-700">Priorité</label>
              <select
                id="priorite-filter"
                className="w-full px-4 py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors text-sm"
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
              <label htmlFor="mission-id-filter" className="block text-sm font-medium mb-2 text-slate-700">ID Mission</label>
              <input
                type="number"
                id="mission-id-filter"
                className="w-full px-4 py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors text-sm"
                value={filters.mission_id}
                onChange={(e) => handleFilterChange('mission_id', e.target.value)}
                placeholder="Ex: 123"
              />
            </div>
            
            <div>
              <label htmlFor="date-debut-filter" className="block text-sm font-medium mb-2 text-slate-700">Date Début</label>
              <input
                type="date"
                id="date-debut-filter"
                className="w-full px-4 py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors text-sm"
                value={filters.date_debut}
                onChange={(e) => handleFilterChange('date_debut', e.target.value)}
              />
            </div>
            
            <div>
              <label htmlFor="date-fin-filter" className="block text-sm font-medium mb-2 text-slate-700">Date Fin</label>
              <input
                type="date"
                id="date-fin-filter"
                className="w-full px-4 py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors text-sm"
                value={filters.date_fin}
                onChange={(e) => handleFilterChange('date_fin', e.target.value)}
              />
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-200">
          <div className="p-6 border-b border-slate-200">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-slate-800">Actions</h2>
              <div className="flex items-center gap-3">
                {selectedAnomalies.length > 0 && hasPermission('anomalie:bulk_update') && (
                  <div className="relative">
                    <button
                      onClick={() => setShowBulkAction(!showBulkAction)}
                      className="px-4 py-2 bg-orange-600 hover:bg-orange-700 text-white font-medium rounded-lg transition-colors flex items-center gap-2"
                    >
                      <MoreHorizontal className="w-4 h-4" />
                      Actions en lot ({selectedAnomalies.length})
                    </button>
                    {showBulkAction && (
                      <div className="absolute right-0 mt-2 w-56 bg-white rounded-lg shadow-xl border border-slate-200 z-10">
                        <div className="py-2">
                          <button
                            onClick={() => handleBulkAction(selectedAnomalies, 'marquer_vues')}
                            className="flex items-center w-full px-4 py-2 text-sm text-slate-700 hover:bg-slate-50"
                          >
                            <Eye className="mr-2 h-4 w-4" /> Marquer comme vues
                          </button>
                          <button
                            onClick={() => handleBulkAction(selectedAnomalies, 'resoudre_toutes')}
                            className="flex items-center w-full px-4 py-2 text-sm text-slate-700 hover:bg-slate-50"
                          >
                            <CheckCircle className="mr-2 h-4 w-4" /> Résoudre toutes
                          </button>
                          <button
                            onClick={() => handleBulkAction(selectedAnomalies, 'ignorer_toutes')}
                            className="flex items-center w-full px-4 py-2 text-sm text-slate-700 hover:bg-slate-50"
                          >
                            <XCircle className="mr-2 h-4 w-4" /> Ignorer toutes
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )}
                
               
                
                {hasPermission('anomalie:export') && (
                  <button
                    onClick={() => console.log('Export data')}
                    className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-medium rounded-lg transition-colors flex items-center gap-2"
                  >
                    <Download className="w-4 h-4" />
                    Exporter
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Tableau des Anomalies */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
          {anomalies.length === 0 ? (
            <div className="text-center py-16">
              <div className="w-16 h-16 mx-auto mb-4 bg-slate-100 rounded-full flex items-center justify-center">
                <AlertCircle className="w-8 h-8 text-slate-400" />
              </div>
              <p className="text-slate-500">Aucune anomalie trouvée</p>
            </div>
          ) : (
            <AnomalieTable
              anomalies={anomalies}
              loading={loading || loadingAction}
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
          )}
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <button
                  onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                  disabled={currentPage === 1 || loading}
                  className="px-4 py-2 border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center gap-2"
                >
                  <ChevronLeft className="w-4 h-4" />
                  Précédent
                </button>
                
                <span className="text-sm text-slate-600">
                  Page {currentPage} sur {totalPages} • {total} éléments
                </span>
                
                <button
                  onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                  disabled={currentPage === totalPages || loading}
                  className="px-4 py-2 border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center gap-2"
                >
                  Suivant
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
              
              <div className="hidden sm:flex items-center gap-2">
                {renderPaginationButtons()}
              </div>
            </div>
          </div>
        )}
      </div>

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

      {/* Stats Modal */}
      {showStats && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900 bg-opacity-50 flex justify-center items-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full p-6">
            <div className="flex justify-between items-center border-b border-slate-200 pb-4 mb-6">
              <h3 className="text-xl font-semibold text-slate-800">Statistiques des Anomalies</h3>
              <button
                onClick={() => setShowStats(false)}
                className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
              >
                <XCircle className="w-5 h-5" />
              </button>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <h4 className="text-lg font-semibold text-slate-800 mb-3">Par Statut</h4>
                <div className="space-y-2">
                  <div className="flex justify-between items-center p-3 bg-blue-50 rounded-lg">
                    <span className="text-slate-700">Nouvelles</span>
                    <span className="font-semibold text-blue-600">{stats.nouvelles}</span>
                  </div>
                  <div className="flex justify-between items-center p-3 bg-yellow-50 rounded-lg">
                    <span className="text-slate-700">Vues</span>
                    <span className="font-semibold text-yellow-600">{stats.vues}</span>
                  </div>
                  <div className="flex justify-between items-center p-3 bg-orange-50 rounded-lg">
                    <span className="text-slate-700">En Cours</span>
                    <span className="font-semibold text-orange-600">{stats.en_cours}</span>
                  </div>
                  <div className="flex justify-between items-center p-3 bg-emerald-50 rounded-lg">
                    <span className="text-slate-700">Résolues</span>
                    <span className="font-semibold text-emerald-600">{stats.resolues}</span>
                  </div>
                </div>
              </div>
              
              <div>
                <h4 className="text-lg font-semibold text-slate-800 mb-3">Par Type</h4>
                <div className="space-y-2">
                  {Object.entries(stats.par_type || {}).map(([type, count]) => (
                    <div key={type} className="flex justify-between items-center p-3 bg-slate-50 rounded-lg">
                      <span className="text-slate-700">{typesList.find(t => t.value === type)?.label || type}</span>
                      <span className="font-semibold text-slate-800">{count}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
            
            <div className="mt-6 flex justify-end">
              <button
                onClick={() => setShowStats(false)}
                className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg transition-colors"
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