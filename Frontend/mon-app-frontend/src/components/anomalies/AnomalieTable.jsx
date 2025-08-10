import React from 'react';
import {
  Eye,
  CheckCircle,
  XCircle,
  MoreHorizontal,
  ArrowDownNarrowWide,
  ArrowUpNarrowWide,
  Trash2,
  MessageSquare,
  TrendingUp
} from 'lucide-react';

const AnomalieTable = ({
  anomalies,
  loading,
  selectedAnomalies,
  handleSelectAll,
  handleSelectAnomalie,
  handleSort,
  sortBy,
  sortOrder,
  typesList,
  statutsList,
  prioritesList,
  formatDate,
  getStatutColor,
  getPrioriteColor,
  handleAnomalieAction,
  setShowDetailModal,
  setSelectedAnomalie,
  showActionMenu,
  setShowActionMenu,
  hasPermission,
  onUpdatePriorite,
  onAddCommentaire,
  onDeleteAnomalie
}) => {

  const handleViewDetails = (anomalie) => {
    setSelectedAnomalie(anomalie);
    setShowDetailModal(true);
    setShowActionMenu(null);
  };

  const handleDeleteClick = async (anomalieId) => {
    if (window.confirm("Êtes-vous sûr de vouloir supprimer cette anomalie ? Cette action est irréversible.")) {
      await onDeleteAnomalie(anomalieId);
      setShowActionMenu(null);
    }
  };

  // Fonction pour obtenir les couleurs des badges avec le nouveau style
  const getModernStatutColor = (statut) => {
    switch (statut?.toLowerCase()) {
      case 'nouvelle':
        return 'bg-red-100 text-red-800';
      case 'vue':
        return 'bg-blue-100 text-blue-800';
      case 'en_cours':
        return 'bg-yellow-100 text-yellow-800';
      case 'resolue':
        return 'bg-emerald-100 text-emerald-800';
      case 'ignoree':
        return 'bg-slate-100 text-slate-800';
      default:
        return 'bg-slate-100 text-slate-800';
    }
  };

  const getModernPrioriteColor = (priorite) => {
    switch (priorite?.toLowerCase()) {
      case 'critique':
        return 'bg-red-100 text-red-800';
      case 'haute':
        return 'bg-orange-100 text-orange-800';
      case 'moyenne':
        return 'bg-yellow-100 text-yellow-800';
      case 'basse':
        return 'bg-emerald-100 text-emerald-800';
      default:
        return 'bg-slate-100 text-slate-800';
    }
  };

  if (loading) {
    return (
      <div className="bg-white rounded-xl shadow-sm border border-slate-200">
        <div className="flex items-center justify-center py-16">
          <div className="flex flex-col items-center p-8">
            <div className="animate-spin rounded-full h-12 w-12 border-2 border-slate-200 border-t-blue-600 mb-4"></div>
            <p className="text-lg font-medium text-slate-700">Chargement des anomalies...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
      {anomalies.length === 0 ? (
        <div className="text-center py-16">
          <div className="w-16 h-16 mx-auto mb-4 bg-slate-100 rounded-full flex items-center justify-center">
            <svg className="w-8 h-8 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z"></path>
            </svg>
          </div>
          <p className="text-slate-500">Aucune anomalie trouvée pour les filtres actuels.</p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200">
            <thead className="bg-slate-800 text-white">
              <tr>
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider">
                  <input
                    type="checkbox"
                    className="h-4 w-4 text-blue-600 border-slate-300 rounded focus:ring-blue-500"
                    checked={selectedAnomalies.length === anomalies.length && anomalies.length > 0}
                    onChange={handleSelectAll}
                  />
                </th>
                <th
                  scope="col"
                  className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider cursor-pointer hover:bg-slate-700 transition-colors"
                  onClick={() => handleSort('id')}
                >
                  <div className="flex items-center gap-1">
                    ID 
                    {sortBy === 'id' && (
                      sortOrder === 'asc' ? 
                        <ArrowUpNarrowWide className="h-4 w-4" /> : 
                        <ArrowDownNarrowWide className="h-4 w-4" />
                    )}
                  </div>
                </th>
                <th
                  scope="col"
                  className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider cursor-pointer hover:bg-slate-700 transition-colors"
                  onClick={() => handleSort('type')}
                >
                  <div className="flex items-center gap-1">
                    Type 
                    {sortBy === 'type' && (
                      sortOrder === 'asc' ? 
                        <ArrowUpNarrowWide className="h-4 w-4" /> : 
                        <ArrowDownNarrowWide className="h-4 w-4" />
                    )}
                  </div>
                </th>
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider">
                  Description
                </th>
                <th
                  scope="col"
                  className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider cursor-pointer hover:bg-slate-700 transition-colors"
                  onClick={() => handleSort('dateDetection')}
                >
                  <div className="flex items-center gap-1">
                    Date Détection 
                    {sortBy === 'dateDetection' && (
                      sortOrder === 'asc' ? 
                        <ArrowUpNarrowWide className="h-4 w-4" /> : 
                        <ArrowDownNarrowWide className="h-4 w-4" />
                    )}
                  </div>
                </th>
                <th
                  scope="col"
                  className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider cursor-pointer hover:bg-slate-700 transition-colors"
                  onClick={() => handleSort('statut')}
                >
                  <div className="flex items-center gap-1">
                    Statut 
                    {sortBy === 'statut' && (
                      sortOrder === 'asc' ? 
                        <ArrowUpNarrowWide className="h-4 w-4" /> : 
                        <ArrowDownNarrowWide className="h-4 w-4" />
                    )}
                  </div>
                </th>
                <th
                  scope="col"
                  className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider cursor-pointer hover:bg-slate-700 transition-colors"
                  onClick={() => handleSort('priorite')}
                >
                  <div className="flex items-center gap-1">
                    Priorité 
                    {sortBy === 'priorite' && (
                      sortOrder === 'asc' ? 
                        <ArrowUpNarrowWide className="h-4 w-4" /> : 
                        <ArrowDownNarrowWide className="h-4 w-4" />
                    )}
                  </div>
                </th>
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-slate-200">
              {anomalies.map((anomalie) => (
                <tr key={anomalie.id} className="hover:bg-slate-50 transition-colors">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <input
                      type="checkbox"
                      className="h-4 w-4 text-blue-600 border-slate-300 rounded focus:ring-blue-500"
                      checked={selectedAnomalies.includes(anomalie.id)}
                      onChange={() => handleSelectAnomalie(anomalie.id)}
                    />
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-500">
                    {anomalie.id}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-slate-900">
                    {typesList.find(t => t.value === anomalie.type)?.label || anomalie.type}
                  </td>
                  <td className="px-6 py-4 text-sm text-slate-600 truncate max-w-xs">
                    {anomalie.description}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-500">
                    {formatDate(anomalie.dateDetection)}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`inline-flex px-2 py-1 text-xs font-medium rounded-full ${getModernStatutColor(anomalie.statut)}`}>
                      {statutsList.find(s => s.value === anomalie.statut)?.label || anomalie.statut}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`inline-flex px-2 py-1 text-xs font-medium rounded-full ${getModernPrioriteColor(anomalie.priorite)}`}>
                      {prioritesList.find(p => p.value === anomalie.priorite)?.label || anomalie.priorite}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="relative inline-block text-left">
                      <button
                        onClick={() => setShowActionMenu(showActionMenu === anomalie.id ? null : anomalie.id)}
                        className="p-2 text-slate-500 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                        title="Actions"
                      >
                        <MoreHorizontal className="h-5 w-5" />
                      </button>
                      {showActionMenu === anomalie.id && (
                        <div className="origin-top-right absolute right-0 mt-2 w-48 rounded-lg shadow-lg bg-white ring-1 ring-black ring-opacity-5 z-10 border border-slate-200">
                          <div className="py-1">
                            <button
                              onClick={() => handleViewDetails(anomalie)}
                              className="flex items-center w-full px-4 py-2 text-sm text-slate-700 hover:bg-slate-50 transition-colors"
                            >
                              <Eye className="mr-2 h-4 w-4" /> Voir Détails
                            </button>
                            
                            {anomalie.statut === 'NOUVELLE' && hasPermission('anomalie:update') && (
                              <button
                                onClick={() => {
                                  handleAnomalieAction(anomalie.id, 'marquer_vue');
                                  setShowActionMenu(null);
                                }}
                                className="flex items-center w-full px-4 py-2 text-sm text-slate-700 hover:bg-blue-50 hover:text-blue-700 transition-colors"
                              >
                                <Eye className="mr-2 h-4 w-4" /> Marquer Vue
                              </button>
                            )}
                            
                            {(anomalie.statut === 'NOUVELLE' || anomalie.statut === 'VUE' || anomalie.statut === 'EN_COURS') && hasPermission('anomalie:update') && (
                              <button
                                onClick={() => {
                                  handleAnomalieAction(anomalie.id, 'resoudre');
                                  setShowActionMenu(null);
                                }}
                                className="flex items-center w-full px-4 py-2 text-sm text-slate-700 hover:bg-emerald-50 hover:text-emerald-700 transition-colors"
                              >
                                <CheckCircle className="mr-2 h-4 w-4" /> Résoudre
                              </button>
                            )}
                            
                            {(anomalie.statut === 'NOUVELLE' || anomalie.statut === 'VUE' || anomalie.statut === 'EN_COURS') && hasPermission('anomalie:update') && (
                              <button
                                onClick={() => {
                                  handleAnomalieAction(anomalie.id, 'ignorer');
                                  setShowActionMenu(null);
                                }}
                                className="flex items-center w-full px-4 py-2 text-sm text-slate-700 hover:bg-slate-50 transition-colors"
                              >
                                <XCircle className="mr-2 h-4 w-4" /> Ignorer
                              </button>
                            )}
                            
                            {hasPermission('anomalie:delete') && (
                              <>
                                <div className="border-t border-slate-200 my-1"></div>
                                <button
                                  onClick={() => handleDeleteClick(anomalie.id)}
                                  className="flex items-center w-full px-4 py-2 text-sm text-red-700 hover:bg-red-50 transition-colors"
                                >
                                  <Trash2 className="mr-2 h-4 w-4" /> Supprimer
                                </button>
                              </>
                            )}
                            
                            {!(hasPermission('anomalie:update') || hasPermission('anomalie:delete')) && (
                              <div className="px-4 py-2 text-xs text-slate-400">
                                Aucune action disponible
                              </div>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default AnomalieTable;