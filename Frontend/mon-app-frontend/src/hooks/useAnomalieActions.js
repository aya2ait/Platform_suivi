import { useState, useCallback } from 'react';
import { useAuth, axiosInstance } from '../contexts/AuthContext';

/**
 * Custom hook for handling various anomaly actions (single and bulk).
 */
const useAnomalieActions = (refreshData, setSelectedAnomalie, setShowDetailModal) => {
  const { isAuthenticated, hasPermission } = useAuth();
  const [loadingAction, setLoadingAction] = useState(false);

  // Helper to format error messages from backend
  const formatErrorMessage = (error) => {
    let errorMessage = error.message;
    if (error.response && error.response.data) {
      if (error.response.data.detail) {
        if (Array.isArray(error.response.data.detail)) {
          errorMessage = error.response.data.detail.map(err => {
            const loc = err.loc ? err.loc.join('.') : 'unknown_location';
            return `${loc}: ${err.msg}`;
          }).join('\n');
        } else if (typeof error.response.data.detail === 'string') {
          errorMessage = error.response.data.detail;
        } else {
          errorMessage = JSON.stringify(error.response.data.detail);
        }
      } else {
        errorMessage = JSON.stringify(error.response.data);
      }
    }
    return errorMessage;
  };

  const handleBulkAction = useCallback(async (selectedAnomalies, actionType) => {
    if (!isAuthenticated || !hasPermission('anomalie:bulk_update')) {
      alert("Vous n'êtes pas autorisé à effectuer cette action en lot.");
      return;
    }
    if (selectedAnomalies.length === 0) {
      alert("Veuillez sélectionner au moins une anomalie pour effectuer une action en lot.");
      return;
    }

    setLoadingAction(true);
    try {
      let backendAction = '';
      let payload = { anomalie_ids: selectedAnomalies };

      switch (actionType) {
        case 'marquer_vues':
          backendAction = 'MARQUER_VUE';
          payload.commentaire = "Action en lot: Marquées comme vues.";
          break;
        case 'resoudre_toutes':
          backendAction = 'RESOUDRE';
          payload.commentaire = "Action en lot: Résolues.";
          break;
        case 'ignorer_toutes':
          backendAction = 'IGNORER';
          payload.commentaire = "Action en lot: Ignorées.";
          break;
        case 'changer_priorite_lot':
          backendAction = 'CHANGER_PRIORITE';
          const newPriority = prompt("Entrez la nouvelle priorité (BASSE, MOYENNE, HAUTE, CRITIQUE):");
          if (!newPriority || !['BASSE', 'MOYENNE', 'HAUTE', 'CRITIQUE'].includes(newPriority.toUpperCase())) {
            alert("Priorité invalide ou annulée.");
            setLoadingAction(false);
            return;
          }
          payload.nouvelle_priorite = newPriority.toUpperCase();
          payload.commentaire = `Action en lot: Priorité changée à ${newPriority.toUpperCase()}.`;
          break;
        default:
          alert(`Action "${actionType}" non reconnue.`);
          setLoadingAction(false);
          return;
      }

      payload.action = backendAction;

      await axiosInstance.post('/anomalies/gestion/bulk-action', payload);
      alert(`Action en lot "${actionType}" réussie !`);
      refreshData(); // Refresh data in parent component
    } catch (error) {
      console.error('Erreur lors de l\'action en lot:', error.response?.data || error.message);
      alert(`Erreur lors de l'action en lot: ${formatErrorMessage(error)}`);
    } finally {
      setLoadingAction(false);
    }
  }, [isAuthenticated, hasPermission, refreshData]);

  const handleAnomalieAction = useCallback(async (anomalieId, action) => {
    if (!isAuthenticated || !hasPermission('anomalie:update')) {
      alert("Vous n'êtes pas autorisé à effectuer cette action.");
      return;
    }
    setLoadingAction(true);
    try {
      let endpoint = '';
      let payload = { commentaire: `Action via UI: ${action}` };
      let backendActionValue = '';

      if (action === 'marquer_vue') {
        endpoint = `/anomalies/gestion/${anomalieId}/marquer-vue`;
        backendActionValue = 'marquer_vue';
      } else if (action === 'resoudre') {
        endpoint = `/anomalies/gestion/${anomalieId}/resoudre`;
        backendActionValue = 'resoudre';
      } else if (action === 'ignorer') {
        endpoint = `/anomalies/gestion/${anomalieId}/ignorer`;
        backendActionValue = 'ignorer';
      } else {
        alert(`Action "${action}" non reconnue.`);
        setLoadingAction(false);
        return;
      }

      payload.action = backendActionValue; // Ensure 'action' field is sent if backend requires it

      await axiosInstance.post(endpoint, payload);
      alert(`Action "${action}" réussie pour l'anomalie ${anomalieId} !`);
      refreshData();
      // If the detail modal is open for this anomaly, refresh its data
      if (setSelectedAnomalie) { // Check if setSelectedAnomalie is provided
        const response = await axiosInstance.get(`/anomalies/gestion/${anomalieId}`);
        setSelectedAnomalie(response.data);
      }
    } catch (error) {
      console.error('Erreur lors de l\'action:', error.response?.data || error.message);
      alert(`Erreur lors de l'action "${action}": ${formatErrorMessage(error)}`);
    } finally {
      setLoadingAction(false);
    }
  }, [isAuthenticated, hasPermission, refreshData, setSelectedAnomalie]);

  const handleUpdatePriorite = useCallback(async (anomalieId, newPriorite, commentaire = "") => {
    if (!isAuthenticated || !hasPermission('anomalie:update')) {
      alert("Vous n'êtes pas autorisé à changer la priorité.");
      return;
    }
    setLoadingAction(true);
    try {
      const payload = {
        priorite: newPriorite,
        commentaire: commentaire || `Priorité changée à ${newPriorite} via UI.`,
      };
      await axiosInstance.put(`/anomalies/gestion/${anomalieId}/priorite`, payload);
      alert(`Priorité de l'anomalie ${anomalieId} changée à ${newPriorite} !`);
      refreshData();
      if (setSelectedAnomalie) {
        const response = await axiosInstance.get(`/anomalies/gestion/${anomalieId}`);
        setSelectedAnomalie(response.data);
      }
    } catch (error) {
      console.error('Erreur lors du changement de priorité:', error.response?.data || error.message);
      alert(`Erreur lors du changement de priorité: ${formatErrorMessage(error)}`);
    } finally {
      setLoadingAction(false);
    }
  }, [isAuthenticated, hasPermission, refreshData, setSelectedAnomalie]);

  const handleAddCommentaire = useCallback(async (anomalieId, commentaire) => {
    if (!isAuthenticated || !hasPermission('anomalie:update')) {
      alert("Vous n'êtes pas autorisé à ajouter un commentaire.");
      return;
    }
    if (!commentaire || commentaire.trim() === "") {
      alert("Le commentaire ne peut pas être vide.");
      return;
    }
    setLoadingAction(true);
    try {
      const payload = { commentaire: commentaire };
      await axiosInstance.post(`/anomalies/gestion/${anomalieId}/commentaire`, payload);
      alert(`Commentaire ajouté à l'anomalie ${anomalieId} !`);
      refreshData();
      if (setSelectedAnomalie) {
        const response = await axiosInstance.get(`/anomalies/gestion/${anomalieId}`);
        setSelectedAnomalie(response.data);
      }
    } catch (error) {
      console.error('Erreur lors de l\'ajout du commentaire:', error.response?.data || error.message);
      alert(`Erreur lors de l'ajout du commentaire: ${formatErrorMessage(error)}`);
    } finally {
      setLoadingAction(false);
    }
  }, [isAuthenticated, hasPermission, refreshData, setSelectedAnomalie]);

  const handleDeleteAnomalie = useCallback(async (anomalieId) => {
    if (!isAuthenticated || !hasPermission('anomalie:delete')) {
      alert("Vous n'êtes pas autorisé à supprimer une anomalie.");
      return;
    }
    setLoadingAction(true);
    try {
      await axiosInstance.delete(`/anomalies/gestion/${anomalieId}`);
      alert(`Anomalie ${anomalieId} supprimée avec succès !`);
      refreshData();
      if (setShowDetailModal) setShowDetailModal(false); // Close detail modal if open
      if (setSelectedAnomalie) setSelectedAnomalie(null); // Clear selected anomaly
    } catch (error) {
      console.error('Erreur lors de la suppression de l\'anomalie:', error.response?.data || error.message);
      alert(`Erreur lors de la suppression de l'anomalie: ${formatErrorMessage(error)}`);
    } finally {
      setLoadingAction(false);
    }
  }, [isAuthenticated, hasPermission, refreshData, setSelectedAnomalie, setShowDetailModal]);

  return {
    loadingAction,
    handleBulkAction,
    handleAnomalieAction,
    handleUpdatePriorite,
    handleAddCommentaire,
    handleDeleteAnomalie,
  };
};

export default useAnomalieActions;