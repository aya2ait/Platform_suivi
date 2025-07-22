import React from 'react';
import {
  Eye,
  CheckCircle,
  XCircle,
  MoreHorizontal,
  ArrowDownNarrowWide,
  ArrowUpNarrowWide,
  Trash2, // Added Trash2 icon for delete action
  MessageSquare, // Potentially for comment, though not directly used in table row
  TrendingUp // Potentially for priority, though not directly used in table row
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
  handleAnomalieAction, // For mark_viewed, resolve, ignore
  setShowDetailModal,
  setSelectedAnomalie,
  showActionMenu,
  setShowActionMenu,
  hasPermission, // New prop: hasPermission from AuthContext
  // New props passed from AnomalieGestion.jsx for individual actions
  onUpdatePriorite,
  onAddCommentaire,
  onDeleteAnomalie // New prop for delete action
}) => {

  // Function to handle opening the detail modal and passing all necessary props
  const handleViewDetails = (anomalie) => {
    setSelectedAnomalie(anomalie);
    setShowDetailModal(true);
    setShowActionMenu(null); // Close the action menu
  };

  // Function to handle individual anomaly deletion
  const handleDeleteClick = async (anomalieId) => {
    if (window.confirm("Êtes-vous sûr de vouloir supprimer cette anomalie ? Cette action est irréversible.")) {
      await onDeleteAnomalie(anomalieId);
      setShowActionMenu(null); // Close the action menu after action
    }
  };

  return (
    <div className="bg-white shadow rounded-lg">
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                <input
                  type="checkbox"
                  className="h-4 w-4 text-indigo-600 border-gray-300 rounded"
                  checked={selectedAnomalies.length === anomalies.length && anomalies.length > 0}
                  onChange={handleSelectAll}
                />
              </th>
              <th
                scope="col"
                className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer"
                onClick={() => handleSort('id')}
              >
                ID {sortBy === 'id' && (sortOrder === 'asc' ? <ArrowUpNarrowWide className="inline h-4 w-4 ml-1" /> : <ArrowDownNarrowWide className="inline h-4 w-4 ml-1" />)}
              </th>
              <th
                scope="col"
                className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer"
                onClick={() => handleSort('type')}
              >
                Type {sortBy === 'type' && (sortOrder === 'asc' ? <ArrowUpNarrowWide className="inline h-4 w-4 ml-1" /> : <ArrowDownNarrowWide className="inline h-4 w-4 ml-1" />)}
              </th>
              <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Description
              </th>
              <th
                scope="col"
                className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer"
                onClick={() => handleSort('dateDetection')}
              >
                Date Détection {sortBy === 'dateDetection' && (sortOrder === 'asc' ? <ArrowUpNarrowWide className="inline h-4 w-4 ml-1" /> : <ArrowDownNarrowWide className="inline h-4 w-4 ml-1" />)}
              </th>
              <th
                scope="col"
                className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer"
                onClick={() => handleSort('statut')}
              >
                Statut {sortBy === 'statut' && (sortOrder === 'asc' ? <ArrowUpNarrowWide className="inline h-4 w-4 ml-1" /> : <ArrowDownNarrowWide className="inline h-4 w-4 ml-1" />)}
              </th>
              <th
                scope="col"
                className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer"
                onClick={() => handleSort('priorite')}
              >
                Priorité {sortBy === 'priorite' && (sortOrder === 'asc' ? <ArrowUpNarrowWide className="inline h-4 w-4 ml-1" /> : <ArrowDownNarrowWide className="inline h-4 w-4 ml-1" />)}
              </th>
              <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {loading ? (
              <tr>
                <td colSpan="8" className="px-6 py-4 text-center text-gray-500">
                  <div className="flex items-center justify-center py-8">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600 mr-3"></div>
                    Chargement des anomalies...
                  </div>
                </td>
              </tr>
            ) : anomalies.length === 0 ? (
              <tr>
                <td colSpan="8" className="px-6 py-4 text-center text-gray-500">
                  Aucune anomalie trouvée pour les filtres actuels.
                </td>
              </tr>
            ) : (
              anomalies.map((anomalie) => (
                <tr key={anomalie.id}>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <input
                      type="checkbox"
                      className="h-4 w-4 text-indigo-600 border-gray-300 rounded"
                      checked={selectedAnomalies.includes(anomalie.id)}
                      onChange={() => handleSelectAnomalie(anomalie.id)}
                    />
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                    {anomalie.id}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {typesList.find(t => t.value === anomalie.type)?.label || anomalie.type}
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-500 truncate max-w-xs">
                    {anomalie.description}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {formatDate(anomalie.dateDetection)}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getStatutColor(anomalie.statut)}`}>
                      {statutsList.find(s => s.value === anomalie.statut)?.label || anomalie.statut}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getPrioriteColor(anomalie.priorite)}`}>
                      {prioritesList.find(p => p.value === anomalie.priorite)?.label || anomalie.priorite}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                    <div className="relative inline-block text-left">
                      <button
                        onClick={() => setShowActionMenu(showActionMenu === anomalie.id ? null : anomalie.id)}
                        className="text-gray-500 hover:text-gray-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 rounded-full p-1"
                      >
                        <MoreHorizontal className="h-5 w-5" />
                      </button>
                      {showActionMenu === anomalie.id && (
                        <div className="origin-top-right absolute right-0 mt-2 w-48 rounded-md shadow-lg bg-white ring-1 ring-black ring-opacity-5 z-10">
                          <div className="py-1">
                            <button
                              onClick={() => handleViewDetails(anomalie)}
                              className="flex items-center w-full px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                            >
                              <Eye className="mr-2 h-4 w-4" /> Voir Détails
                            </button>
                            {/* Conditional rendering based on anomaly status and user permissions */}
                            {anomalie.statut === 'NOUVELLE' && hasPermission('anomalie:update') && (
                              <button
                                onClick={() => handleAnomalieAction(anomalie.id, 'marquer_vue')}
                                className="flex items-center w-full px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                              >
                                <Eye className="mr-2 h-4 w-4" /> Marquer Vue
                              </button>
                            )}
                            {(anomalie.statut === 'NOUVELLE' || anomalie.statut === 'VUE' || anomalie.statut === 'EN_COURS') && hasPermission('anomalie:update') && (
                              <button
                                onClick={() => handleAnomalieAction(anomalie.id, 'resoudre')}
                                className="flex items-center w-full px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                              >
                                <CheckCircle className="mr-2 h-4 w-4" /> Résoudre
                              </button>
                            )}
                            {(anomalie.statut === 'NOUVELLE' || anomalie.statut === 'VUE' || anomalie.statut === 'EN_COURS') && hasPermission('anomalie:update') && (
                              <button
                                onClick={() => handleAnomalieAction(anomalie.id, 'ignorer')}
                                className="flex items-center w-full px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                              >
                                <XCircle className="mr-2 h-4 w-4" /> Ignorer
                              </button>
                            )}
                            {/* Add other actions like 'delete' with permission check if needed */}
                            {hasPermission('anomalie:delete') && (
                               <button
                                  onClick={() => handleDeleteClick(anomalie.id)}
                                  className="flex items-center w-full px-4 py-2 text-sm text-red-700 hover:bg-red-50"
                               >
                                  <Trash2 className="mr-2 h-4 w-4" /> Supprimer
                               </button>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default AnomalieTable;