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

  // Helper functions for styling and formatting
  const getStatutColor = (statut) => {
    switch (statut) {
      case 'NOUVELLE': return 'bg-blue-100 text-blue-800';
      case 'VUE': return 'bg-yellow-100 text-yellow-800';
      case 'EN_COURS': return 'bg-orange-100 text-orange-800';
      case 'RESOLUE': return 'bg-emerald-100 text-emerald-800';
      case 'IGNOREE': return 'bg-slate-100 text-slate-800';
      default: return 'bg-slate-100 text-slate-800';
    }
  };

  const getPrioriteColor = (priorite) => {
    switch (priorite) {
      case 'CRITIQUE': return 'bg-red-100 text-red-800';
      case 'HAUTE': return 'bg-orange-100 text-orange-800';
      case 'MOYENNE': return 'bg-yellow-100 text-yellow-800';
      case 'BASSE': return 'bg-emerald-100 text-emerald-800';
      default: return 'bg-slate-100 text-slate-800';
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
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900 bg-opacity-50 flex justify-center items-start pt-4 px-4">
      <div className="bg-white rounded-xl shadow-xl max-w-4xl w-full border border-slate-200 max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="p-6 border-b border-slate-200 bg-slate-50 rounded-t-xl">
          <div className="flex justify-between items-center">
            <div>
              <h3 className="text-xl font-semibold text-slate-800">Détail de l'Anomalie</h3>
              <p className="text-sm text-slate-600 mt-1">ID: #{anomalie.id}</p>
            </div>
            <button
              onClick={onClose}
              className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
              title="Fermer"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path>
              </svg>
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="p-6 space-y-6">
          {/* Informations générales */}
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
            <h4 className="text-lg font-semibold text-slate-800 mb-4">Informations Générales</h4>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Type</label>
                <p className="text-sm text-slate-900 bg-slate-50 px-3 py-2 rounded-lg">
                  {typesList.find(t => t.value === anomalie.type)?.label || anomalie.type}
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Statut</label>
                <span className={`inline-flex px-2 py-1 text-xs font-medium rounded-full ${getStatutColor(anomalie.statut)}`}>
                  {statutsList.find(s => s.value === anomalie.statut)?.label || anomalie.statut}
                </span>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Priorité</label>
                <span className={`inline-flex px-2 py-1 text-xs font-medium rounded-full ${getPrioriteColor(anomalie.priorite)}`}>
                  {prioritesList.find(p => p.value === anomalie.priorite)?.label || anomalie.priorite}
                </span>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Date de Détection</label>
                <p className="text-sm text-slate-900 bg-slate-50 px-3 py-2 rounded-lg">{formatDate(anomalie.dateDetection)}</p>
              </div>

              {anomalie.date_vue && (
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Date de Vue</label>
                  <p className="text-sm text-slate-900 bg-slate-50 px-3 py-2 rounded-lg">{formatDate(anomalie.date_vue)}</p>
                </div>
              )}

              {anomalie.date_resolution && (
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Date de Résolution</label>
                  <p className="text-sm text-slate-900 bg-slate-50 px-3 py-2 rounded-lg">{formatDate(anomalie.date_resolution)}</p>
                </div>
              )}
            </div>
          </div>

          {/* Description */}
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
            <h4 className="text-lg font-semibold text-slate-800 mb-4">Description</h4>
            <div className="bg-slate-50 p-4 rounded-lg">
              <p className="text-sm text-slate-700 leading-relaxed">{anomalie.description}</p>
            </div>
          </div>

          {/* Mission Associée */}
          {anomalie.mission_rel && (
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
              <h4 className="text-lg font-semibold text-slate-800 mb-4">Mission Associée</h4>
              <div className="bg-slate-50 p-4 rounded-lg space-y-2">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium text-slate-700">ID:</span>
                  <span className="text-sm text-slate-900">{anomalie.mission_rel.id}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium text-slate-700">Objet:</span>
                  <span className="text-sm text-slate-900">{anomalie.mission_rel.objet}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium text-slate-700">Période:</span>
                  <span className="text-sm text-slate-900">
                    Du {formatDate(anomalie.mission_rel.dateDebut)} au {formatDate(anomalie.mission_rel.dateFin)}
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* Commentaires */}
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
            <h4 className="text-lg font-semibold text-slate-800 mb-4">Commentaire Directeur</h4>
            <div className="bg-slate-50 p-4 rounded-lg mb-4">
              <p className="text-sm text-slate-700 leading-relaxed">
                {anomalie.commentaire_directeur || 'Aucun commentaire.'}
              </p>
            </div>
            
            {hasPermission('anomalie:update') && (
              <div>
                <label htmlFor="new-comment" className="block text-sm font-medium text-slate-700 mb-2">
                  Ajouter un nouveau commentaire
                </label>
                <textarea
                  id="new-comment"
                  rows="3"
                  className="w-full px-4 py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors text-sm"
                  value={newComment}
                  onChange={(e) => setNewComment(e.target.value)}
                  placeholder="Entrez votre commentaire ici..."
                ></textarea>
                <button
                  onClick={handleCommentSubmit}
                  className="mt-3 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg transition-colors flex items-center gap-2"
                >
                  <MessageSquare className="w-4 h-4" />
                  Ajouter Commentaire
                </button>
              </div>
            )}
          </div>

          {/* Actions */}
          {hasPermission('anomalie:update') && (
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
              <h4 className="text-lg font-semibold text-slate-800 mb-4">Actions sur l'Anomalie</h4>
              
              {/* Boutons d'action */}
              <div className="flex flex-wrap gap-3 mb-6">
                {anomalie.statut === 'NOUVELLE' && (
                  <button
                    onClick={() => onMarkViewed(anomalie.id, 'marquer_vue')}
                    className="px-4 py-2.5 border border-slate-300 text-slate-700 bg-white hover:bg-slate-50 font-medium rounded-lg transition-colors flex items-center gap-2"
                  >
                    <Eye className="w-4 h-4" />
                    Marquer comme Vue
                  </button>
                )}
                {anomalie.statut !== 'RESOLUE' && anomalie.statut !== 'IGNOREE' && (
                  <>
                    <button
                      onClick={() => onResolve(anomalie.id, 'resoudre')}
                      className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-medium rounded-lg transition-colors flex items-center gap-2"
                    >
                      <CheckCircle className="w-4 h-4" />
                      Résoudre
                    </button>
                    <button
                      onClick={() => onIgnore(anomalie.id, 'ignorer')}
                      className="px-4 py-2.5 bg-slate-600 hover:bg-slate-700 text-white font-medium rounded-lg transition-colors flex items-center gap-2"
                    >
                      <CloseCircleIcon className="w-4 h-4" />
                      Ignorer
                    </button>
                  </>
                )}
              </div>

              {/* Changement de priorité */}
              <div className="bg-slate-50 p-4 rounded-lg">
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Changer la Priorité
                </label>
                <div className="flex items-center gap-3">
                  <select
                    className="px-4 py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors text-sm"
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
                    className="px-4 py-2.5 bg-purple-600 hover:bg-purple-700 text-white font-medium rounded-lg transition-colors flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <TrendingUp className="w-4 h-4" />
                    Appliquer
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-6 border-t border-slate-200 bg-slate-50 rounded-b-xl">
          <div className="flex justify-end">
            <button
              onClick={onClose}
              className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg transition-colors"
            >
              Fermer
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AnomalieDetailModal;