import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { AlertCircle, Calculator, Check, X, Eye, Save, RefreshCw } from 'lucide-react';

const AffectationManager = ({ affectationId }) => {
  const { axiosInstance, hasPermission, authReady } = useAuth(); // Ajout de authReady

  // États pour les données
  const [affectation, setAffectation] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);

  // États pour l'édition des taux
  const [editMode, setEditMode] = useState(false);
  const [editedValues, setEditedValues] = useState({
    dejeuner: 0,
    dinner: 0,
    accouchement: 0
  });

  // États pour la prévisualisation
  const [preview, setPreview] = useState(null);
  const [showPreview, setShowPreview] = useState(false);

  // États pour la validation
  const [validationMode, setValidationMode] = useState(false);
  const [validationData, setValidationData] = useState({
    montant_valide: null,
    commentaire_validation: ''
  });

  // Vérifier les permissions granulaires
  const canReadAffectation = hasPermission('affectation:read');
  const canUpdateRates = hasPermission('affectation:update_rates');
  const canValidateAffectation = hasPermission('affectation:validate');
  const canRejectAffectation = hasPermission('affectation:reject');

  // Charger les détails de l'affectation
  const loadAffectationDetails = useCallback(async () => {
    if (!affectationId) {
      setLoading(false);
      setError('ID d\'affectation manquant.');
      return;
    }

    // Ne pas vérifier les permissions ici, laisser l'API gérer les autorisations
    try {
      setLoading(true);
      setError(null);

      const response = await axiosInstance.get(`/affectations/${affectationId}`);
      const data = response.data;

      setAffectation(data);
      setEditedValues({
        dejeuner: data.dejeuner || 0,
        dinner: data.dinner || 0,
        accouchement: data.accouchement || 0
      });
      setValidationData({
        montant_valide: data.montantCalcule,
        commentaire_validation: ''
      });

    } catch (err) {
      if (err.response?.status === 403) {
        setError('Accès refusé : Permission de lecture des affectations requise.');
      } else {
        setError(err.response?.data?.detail || 'Erreur lors du chargement de l\'affectation');
      }
    } finally {
      setLoading(false);
    }
  }, [affectationId, axiosInstance]);

  // Prévisualiser le calcul
  const previewCalculation = async () => {
    if (!canUpdateRates) {
      setError('Vous n\'avez pas la permission de prévisualiser les modifications.');
      return;
    }
    try {
      const response = await axiosInstance.get(
        `/affectations/${affectationId}/calculate-preview?` +
        `dejeuner=${editedValues.dejeuner}&` +
        `dinner=${editedValues.dinner}&` +
        `accouchement=${editedValues.accouchement}`
      );

      setPreview(response.data);
      setShowPreview(true);

    } catch (err) {
      setError('Erreur lors de la prévisualisation');
    }
  };

  // Sauvegarder les modifications de taux
  const saveAffectationChanges = async () => {
    if (!canUpdateRates) {
      setError('Vous n\'avez pas la permission de sauvegarder les modifications.');
      return;
    }
    try {
      setLoading(true);
      setError(null);

      const response = await axiosInstance.patch(`/affectations/${affectationId}`, editedValues);

      setAffectation(prev => ({
        ...prev,
        ...response.data.affectation,
        montantCalcule: response.data.nouveau_montant
      }));

      setSuccess(`Affectation mise à jour ! Nouveau montant: ${response.data.nouveau_montant}MAD`);
      setEditMode(false);
      setShowPreview(false);

    } catch (err) {
      setError(err.response?.data?.detail || 'Erreur lors de la sauvegarde');
    } finally {
      setLoading(false);
    }
  };

  // Valider l'affectation
  const validateAffectation = async () => {
    if (!canValidateAffectation) {
      setError('Vous n\'avez pas la permission de valider l\'affectation.');
      return;
    }
    try {
      setLoading(true);
      setError(null);

      const response = await axiosInstance.post('/validation/valider', {
        affectation_id: affectationId,
        montant_valide: validationData.montant_valide,
        commentaire_validation: validationData.commentaire_validation
      });

      setSuccess(`Affectation validée ! Remboursement créé avec l'ID: ${response.data.remboursement_id}`);
      setValidationMode(false);

      // Recharger les données
      await loadAffectationDetails();

    } catch (err) {
      setError(err.response?.data?.detail || 'Erreur lors de la validation');
    } finally {
      setLoading(false);
    }
  };

  // Rejeter l'affectation
  const rejectAffectation = async () => {
    if (!canRejectAffectation) {
      setError('Vous n\'avez pas la permission de rejeter l\'affectation.');
      return;
    }
    if (!validationData.commentaire_validation.trim()) {
      setError('Le motif de rejet est obligatoire');
      return;
    }

    try {
      setLoading(true);
      setError(null);

      await axiosInstance.post(`/validation/rejeter/${affectationId}`, null, {
        params: { motif_rejet: validationData.commentaire_validation }
      });

      setSuccess('Affectation rejetée avec succès');
      setValidationMode(false);

      // Recharger les données
      await loadAffectationDetails();

    } catch (err) {
      setError(err.response?.data?.detail || 'Erreur lors du rejet');
    } finally {
      setLoading(false);
    }
  };

  // Charger les données au montage, mais seulement quand authReady est true
  useEffect(() => {
    if (authReady) {
      loadAffectationDetails();
    }
  }, [loadAffectationDetails, authReady]);

  // Gestion des changements dans les champs d'édition
  const handleEditChange = (field, value) => {
    const numValue = parseInt(value) || 0;
    setEditedValues(prev => ({ ...prev, [field]: numValue }));
  };

  // Attendre que l'authentification soit prête
  if (!authReady) {
    return (
      <div className="flex items-center justify-center p-8">
        <RefreshCw className="h-6 w-6 animate-spin mr-2" />
        <span>Initialisation...</span>
      </div>
    );
  }

  // Affiche le message d'accès refusé si l'utilisateur n'a pas la permission de lire
  if (authReady && !canReadAffectation) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-lg p-4">
        <div className="flex items-center">
          <AlertCircle className="h-5 w-5 text-red-600 mr-2" />
          <span className="text-red-800">Accès refusé : Permission de lecture des affectations requise.</span>
        </div>
      </div>
    );
  }

  // Affiche les messages de chargement, erreur, succès
  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <RefreshCw className="h-6 w-6 animate-spin mr-2" />
        <span>Chargement...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-lg p-4">
        <div className="flex items-center">
          <AlertCircle className="h-5 w-5 text-red-600 mr-2" />
          <span className="text-red-800">{error}</span>
        </div>
        <button
          onClick={() => setError(null)}
          className="mt-2 text-sm text-red-600 hover:text-red-800 underline"
        >
          Fermer
        </button>
      </div>
    );
  }

  if (success) {
    return (
      <div className="bg-green-50 border border-green-200 rounded-lg p-4">
        <div className="flex items-center">
          <Check className="h-5 w-5 text-green-600 mr-2" />
          <span className="text-green-800">{success}</span>
        </div>
        <button
          onClick={() => setSuccess(null)}
          className="mt-2 text-sm text-green-600 hover:text-green-800 underline"
        >
          Continuer
        </button>
      </div>
    );
  }

  // Message si aucune affectation n'est trouvée après le chargement
  if (!affectation) {
    return (
      <div className="text-center p-8 text-gray-500">
        Aucune affectation trouvée
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-6">
      {/* En-tête avec informations de l'affectation */}
      <div className="bg-white rounded-lg shadow-md p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-2xl font-bold text-gray-900">
            Gestion d'Affectation #{affectation.id}
          </h2>
          <span className="px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-sm">
            {affectation.mission?.objet || 'Mission'}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
          <div>
            <span className="font-semibold">Collaborateur:</span> {affectation.collaborateur?.nom || 'N/A'}
            ({affectation.collaborateur?.matricule || 'N/A'})
          </div>
          <div>
            <span className="font-semibold">Montant actuel:</span>
            <span className="text-lg font-bold text-green-600 ml-2">
              {parseFloat(affectation.montantCalcule).toFixed(2)}MAD
            </span>
          </div>
        </div>
      </div>

      {/* Section d'édition des taux */}
      <div className="bg-white rounded-lg shadow-md p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold">Modification des Indemnités</h3>
          <div className="flex space-x-2">
            {!editMode ? (
              // Bouton Modifier visible uniquement si l'utilisateur peut mettre à jour les taux
              canUpdateRates && (
                <button
                  onClick={() => setEditMode(true)}
                  className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 flex items-center"
                >
                  <Calculator className="h-4 w-4 mr-2" />
                  Modifier
                </button>
              )
            ) : (
              // Boutons Prévisualiser et Sauvegarder visibles uniquement si l'utilisateur peut mettre à jour les taux
              canUpdateRates && (
                <>
                  <button
                    onClick={previewCalculation}
                    className="px-4 py-2 bg-yellow-600 text-white rounded hover:bg-yellow-700 flex items-center"
                  >
                    <Eye className="h-4 w-4 mr-2" />
                    Prévisualiser
                  </button>
                  <button
                    onClick={saveAffectationChanges}
                    className="px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700 flex items-center"
                  >
                    <Save className="h-4 w-4 mr-2" />
                    Sauvegarder
                  </button>
                  <button
                    onClick={() => {
                      setEditMode(false);
                      setShowPreview(false);
                      setEditedValues({
                        dejeuner: affectation.dejeuner || 0,
                        dinner: affectation.dinner || 0,
                        accouchement: affectation.accouchement || 0
                      });
                    }}
                    className="px-4 py-2 bg-gray-600 text-white rounded hover:bg-gray-700"
                  >
                    Annuler
                  </button>
                </>
              )
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Déjeuners
            </label>
            <input
              type="number"
              min="0"
              value={editedValues.dejeuner}
              onChange={(e) => handleEditChange('dejeuner', e.target.value)}
              disabled={!editMode || !canUpdateRates}
              className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-100"
            />
            {affectation.taux_dejeuner && (
              <p className="text-xs text-gray-500 mt-1">
                Taux: {parseFloat(affectation.taux_dejeuner).toFixed(2)}MAD
              </p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Dîners
            </label>
            <input
              type="number"
              min="0"
              value={editedValues.dinner}
              onChange={(e) => handleEditChange('dinner', e.target.value)}
              disabled={!editMode || !canUpdateRates}
              className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-100"
            />
            {affectation.taux_dinner && (
              <p className="text-xs text-gray-500 mt-1">
                Taux: {parseFloat(affectation.taux_dinner).toFixed(2)}MAD
              </p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Hébergements
            </label>
            <input
              type="number"
              min="0"
              value={editedValues.accouchement}
              onChange={(e) => handleEditChange('accouchement', e.target.value)}
              disabled={!editMode || !canUpdateRates}
              className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-100"
            />
            {affectation.taux_accouchement && (
              <p className="text-xs text-gray-500 mt-1">
                Taux: {parseFloat(affectation.taux_accouchement).toFixed(2)}MAD
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Prévisualisation */}
      {showPreview && preview && canUpdateRates && (
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-6">
          <h4 className="font-semibold text-yellow-800 mb-3">Prévisualisation du Calcul</h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
            <div>
              <span className="font-medium">Montant actuel:</span> {preview.montant_actuel.toFixed(2)}MAD
            </div>
            <div>
              <span className="font-medium">Nouveau montant:</span> {preview.nouveau_montant.toFixed(2)}MAD
            </div>
            <div className="md:col-span-2">
              <span className="font-medium">Différence:</span>
              <span className={`ml-2 font-bold ${preview.difference >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                {preview.difference >= 0 ? '+' : ''}{preview.difference.toFixed(2)}MAD
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Section de validation */}
      <div className="bg-white rounded-lg shadow-md p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold">Validation de l'Affectation</h3>
          {!validationMode && (
            (canValidateAffectation || canRejectAffectation) && (
              <button
                onClick={() => setValidationMode(true)}
                className="px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700 flex items-center"
              >
                <Check className="h-4 w-4 mr-2" />
                Valider / Rejeter
              </button>
            )
          )}
        </div>

        {validationMode && (canValidateAffectation || canRejectAffectation) && (
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Montant à valider (MAD)
              </label>
              <input
                type="number"
                step="0.01"
                value={validationData.montant_valide}
                onChange={(e) => setValidationData(prev => ({
                  ...prev,
                  montant_valide: parseFloat(e.target.value) || 0
                }))}
                disabled={!canValidateAffectation}
                className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-100"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Commentaire (obligatoire pour rejet, optionnel pour validation)
              </label>
              <textarea
                value={validationData.commentaire_validation}
                onChange={(e) => setValidationData(prev => ({
                  ...prev,
                  commentaire_validation: e.target.value
                }))}
                rows={3}
                maxLength={500}
                className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Commentaire sur la validation ou le motif de rejet..."
              />
            </div>

            <div className="flex space-x-3">
              {canValidateAffectation && (
                <button
                  onClick={validateAffectation}
                  className="px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700 flex items-center"
                >
                  <Check className="h-4 w-4 mr-2" />
                  Confirmer Validation
                </button>
              )}
              {canRejectAffectation && (
                <button
                  onClick={rejectAffectation}
                  className="px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700 flex items-center"
                >
                  <X className="h-4 w-4 mr-2" />
                  Rejeter
                </button>
              )}
              <button
                onClick={() => setValidationMode(false)}
                className="px-4 py-2 bg-gray-600 text-white rounded hover:bg-gray-700"
              >
                Annuler
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default AffectationManager;