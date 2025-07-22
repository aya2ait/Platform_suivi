import React, { useState, useEffect } from 'react';
import { XCircle, Eye, CheckCircle, XCircle as CloseCircleIcon, AlertTriangle, MessageSquare, TrendingUp, Trash2 } from 'lucide-react';

const AnomalieDetailModal = ({
  showModal,
  anomalie,
  onClose,
  typesList,
  statutsList,
  prioritesList,
  // New props from AnomalieGestion.jsx
  onMarkViewed,
  onResolve,
  onIgnore,
  onUpdatePriorite,
  onAddCommentaire,
  hasPermission // Pass hasPermission function for granular control
}) => {
  // State for new comment input
  const [newComment, setNewComment] = useState('');
  // State for new priority selection
  const [selectedNewPriorite, setSelectedNewPriorite] = useState(anomalie?.priorite || '');

  // Reset states when a new anomaly is opened or modal is shown/hidden
  useEffect(() => {
    if (anomalie) {
      setNewComment('');
      setSelectedNewPriorite(anomalie.priorite);
    }
  }, [anomalie]);

  if (!showModal || !anomalie) return null;

  // Helper functions for styling and formatting (can be passed from parent or duplicated if small)
  const getStatutColor = (statut) => {
    switch (statut) {
      case 'NOUVELLE': return 'bg-blue-100 text-blue-800';
      case 'VUE': return 'bg-yellow-100 text-yellow-800';
      case 'EN_COURS': return 'bg-orange-100 text-orange-800';
      case 'RESOLUE': return 'bg-green-100 text-green-800';
      case 'IGNOREE': return 'bg-gray-100 text-gray-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getPrioriteColor = (priorite) => {
    switch (priorite) {
      case 'CRITIQUE': return 'bg-red-100 text-red-800';
      case 'HAUTE': return 'bg-orange-100 text-orange-800';
      case 'MOYENNE': return 'bg-yellow-100 text-yellow-800';
      case 'BASSE': return 'bg-green-100 text-green-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    return date.toLocaleDateString('fr-FR', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const handleCommentSubmit = async () => {
    if (newComment.trim()) {
      await onAddCommentaire(anomalie.id, newComment);
      setNewComment(''); // Clear comment input after submission
    } else {
      alert("Veuillez entrer un commentaire.");
    }
  };

  const handlePrioriteChange = async () => {
    if (selectedNewPriorite && selectedNewPriorite !== anomalie.priorite) {
      const confirmation = window.confirm(`Voulez-vous vraiment changer la priorité à "${prioritesList.find(p => p.value === selectedNewPriorite)?.label || selectedNewPriorite}" ?`);
      if (confirmation) {
        await onUpdatePriorite(anomalie.id, selectedNewPriorite, `Changement de priorité depuis le détail: ${selectedNewPriorite}`);
      }
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-gray-500 bg-opacity-75 flex justify-center items-center">
      <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full p-6"> {/* Increased max-w for better layout */}
        <div className="flex justify-between items-center border-b pb-3 mb-4">
          <h3 className="text-lg font-semibold text-gray-900">Détail de l'Anomalie #{anomalie.id}</h3>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600"
          >
            <CloseCircleIcon className="w-6 h-6" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6"> {/* Use grid for better layout */}
          <div>
            <p className="text-sm font-medium text-gray-500">Type</p>
            <p className="text-base text-gray-900">
              {typesList.find(t => t.value === anomalie.type)?.label || anomalie.type}
            </p>
          </div>

          <div>
            <p className="text-sm font-medium text-gray-500">Statut</p>
            <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getStatutColor(anomalie.statut)}`}>
              {statutsList.find(s => s.value === anomalie.statut)?.label || anomalie.statut}
            </span>
          </div>

          <div>
            <p className="text-sm font-medium text-gray-500">Priorité</p>
            <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getPrioriteColor(anomalie.priorite)}`}>
              {prioritesList.find(p => p.value === anomalie.priorite)?.label || anomalie.priorite}
            </span>
          </div>

          <div>
            <p className="text-sm font-medium text-gray-500">Date de Détection</p>
            <p className="text-base text-gray-900">{formatDate(anomalie.dateDetection)}</p>
          </div>

          {anomalie.date_vue && (
            <div>
              <p className="text-sm font-medium text-gray-500">Date de Vue</p>
              <p className="text-base text-gray-900">{formatDate(anomalie.date_vue)}</p>
            </div>
          )}

          {anomalie.date_resolution && (
            <div>
              <p className="text-sm font-medium text-gray-500">Date de Résolution</p>
              <p className="text-base text-gray-900">{formatDate(anomalie.date_resolution)}</p>
            </div>
          )}
        </div>

        <div className="mb-6">
          <p className="text-sm font-medium text-gray-500">Description</p>
          <p className="text-base text-gray-900 bg-gray-50 p-3 rounded-md">{anomalie.description}</p>
        </div>

        {anomalie.mission_rel && (
          <div className="mb-6 border-t pt-4">
            <p className="text-sm font-medium text-gray-500">Mission Associée</p>
            <p className="text-base text-gray-900">
              ID: {anomalie.mission_rel.id} - Objet: {anomalie.mission_rel.objet}
            </p>
            <p className="text-sm text-gray-700">
              Du {formatDate(anomalie.mission_rel.dateDebut)} au {formatDate(anomalie.mission_rel.dateFin)}
            </p>
          </div>
        )}

        {/* Commentaire Directeur Section */}
        <div className="mb-6 border-t pt-4">
          <p className="text-sm font-medium text-gray-500">Commentaire Directeur Actuel</p>
          <p className="text-base text-gray-900 bg-gray-50 p-3 rounded-md">
            {anomalie.commentaire_directeur || 'Aucun commentaire.'}
          </p>
          {hasPermission('anomalie:update') && (
            <div className="mt-4">
              <label htmlFor="new-comment" className="block text-sm font-medium text-gray-700">Ajouter un nouveau commentaire</label>
              <textarea
                id="new-comment"
                rows="3"
                className="mt-1 block w-full shadow-sm sm:text-sm border-gray-300 rounded-md p-2"
                value={newComment}
                onChange={(e) => setNewComment(e.target.value)}
                placeholder="Entrez votre commentaire ici..."
              ></textarea>
              <button
                onClick={handleCommentSubmit}
                className="mt-2 inline-flex items-center px-3 py-2 border border-transparent text-sm leading-4 font-medium rounded-md shadow-sm text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
              >
                <MessageSquare className="mr-2 h-4 w-4" /> Ajouter Commentaire
              </button>
            </div>
          )}
        </div>

        {/* Actions Section */}
        {hasPermission('anomalie:update') && (
          <div className="mt-6 border-t pt-4">
            <h4 className="text-md font-semibold text-gray-800 mb-3">Actions sur l'Anomalie</h4>
            <div className="flex flex-wrap gap-3">
              {anomalie.statut === 'NOUVELLE' && (
                <button
                  onClick={() => onMarkViewed(anomalie.id, 'marquer_vue')}
                  className="inline-flex items-center px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
                >
                  <Eye className="mr-2 h-5 w-5" /> Marquer comme Vue
                </button>
              )}
              {anomalie.statut !== 'RESOLUE' && anomalie.statut !== 'IGNOREE' && (
                <button
                  onClick={() => onResolve(anomalie.id, 'resoudre')}
                  className="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-green-600 hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500"
                >
                  <CheckCircle className="mr-2 h-5 w-5" /> Résoudre
                </button>
              )}
              {anomalie.statut !== 'RESOLUE' && anomalie.statut !== 'IGNOREE' && (
                <button
                  onClick={() => onIgnore(anomalie.id, 'ignorer')}
                  className="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-gray-600 hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-gray-500"
                >
                  <CloseCircleIcon className="mr-2 h-5 w-5" /> Ignorer
                </button>
              )}

              {/* Priority Change */}
              <div className="flex items-center space-x-2">
                <label htmlFor="priorite-select" className="text-sm font-medium text-gray-700">Changer Priorité:</label>
                <select
                  id="priorite-select"
                  className="mt-1 block pl-3 pr-10 py-2 text-base border-gray-300 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm rounded-md"
                  value={selectedNewPriorite}
                  onChange={(e) => setSelectedNewPriorite(e.target.value)}
                >
                  {prioritesList.map(p => (
                    <option key={p.value} value={p.value}>{p.label}</option>
                  ))}
                </select>
                <button
                  onClick={handlePrioriteChange}
                  disabled={selectedNewPriorite === anomalie.priorite}
                  className="inline-flex items-center px-3 py-2 border border-transparent text-sm leading-4 font-medium rounded-md shadow-sm text-white bg-purple-600 hover:bg-purple-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-purple-500 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <TrendingUp className="mr-2 h-4 w-4" /> Appliquer
                </button>
              </div>
            </div>
          </div>
        )}

        <div className="mt-6 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
          >
            Fermer
          </button>
        </div>
      </div>
    </div>
  );
};

export default AnomalieDetailModal;