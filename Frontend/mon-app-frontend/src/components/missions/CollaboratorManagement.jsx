import React, { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import ApiService from '../../api/apiService';

const CollaboratorManagement = ({ missionId, show, onHide, onUpdate }) => {
    const { authReady } = useAuth();
    const [collaborators, setCollaborators] = useState([]);
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');
    const [showForm, setShowForm] = useState(false);
    
    const [newCollaborator, setNewCollaborator] = useState({
        matricule: '',
        action: 'add',
        dejeuner: 0,
        dinner: 0,
        accouchement: 0
    });

    const loadCollaborators = async () => {
        if (!missionId || !authReady) return;
        
        setLoading(true);
        setError('');
        
        try {
            const data = await ApiService.getMissionCollaborators(missionId);
            console.log("Données des collaborateurs reçues:", data);
            
            const mappedData = data.map((collab) => ({
                ...collab,
                collaborateur_matricule: collab.collaborateur_matricule || `ID-${collab.collaborateur_id}`,
                collaborateur_nom: collab.collaborateur_nom || 'Nom non disponible',
                montant_calcule: collab.montantCalcule || 0
            }));
            
            setCollaborators(mappedData);
        } catch (err) {
            console.error('Erreur lors du chargement des collaborateurs:', err);
            setError(`Impossible de charger les collaborateurs de la mission: ${err.message || ''}`);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (show && missionId && authReady) {
            loadCollaborators();
            setNewCollaborator({
                matricule: '',
                action: 'add',
                dejeuner: 0,
                dinner: 0,
                accouchement: 0
            });
            setShowForm(false);
        }
    }, [show, missionId, authReady]);

    const handleInputChange = (e) => {
        const { name, value, type } = e.target;
        setNewCollaborator(prev => ({
            ...prev,
            [name]: type === 'number' ? parseInt(value) || 0 : value
        }));
    };

    const handleAddOrUpdateCollaborator = async (e) => {
        e.preventDefault();
        
        if (!newCollaborator.matricule.trim()) {
            setError('Le matricule est requis.');
            return;
        }

        setSubmitting(true);
        setError('');
        setSuccess('');

        try {
            let collaboratorData = {
                matricule: newCollaborator.matricule,
                action: newCollaborator.action
            };

            if (newCollaborator.action === 'add' || newCollaborator.action === 'update') {
                collaboratorData = {
                    ...collaboratorData,
                    dejeuner: newCollaborator.dejeuner,
                    dinner: newCollaborator.dinner,
                    accouchement: newCollaborator.accouchement
                };
            }

            const payload = {
                collaborateurs: [collaboratorData]
            };

            console.log('Payload envoyé:', JSON.stringify(payload, null, 2));

            await ApiService.manageMissionCollaborators(missionId, payload);
            
            if (newCollaborator.action === 'add') {
                setSuccess(`Collaborateur ${newCollaborator.matricule} ajouté avec succès.`);
            } else {
                setSuccess(`Collaborateur ${newCollaborator.matricule} mis à jour avec succès.`);
            }

            setNewCollaborator({
                matricule: '',
                action: 'add',
                dejeuner: 0,
                dinner: 0,
                accouchement: 0
            });

            setShowForm(false);
            await loadCollaborators();
            
            if (onUpdate) {
                onUpdate();
            }

        } catch (err) {
            console.error('Erreur lors de la gestion du collaborateur:', err);
            setError(err.message || 'Une erreur est survenue.');
        } finally {
            setSubmitting(false);
        }
    };

    const handleRemoveCollaborator = async (matricule) => {
        if (!window.confirm(`Êtes-vous sûr de vouloir retirer le collaborateur ${matricule} de cette mission ?`)) {
            return;
        }

        setSubmitting(true);
        setError('');
        setSuccess('');

        try {
            const payload = {
                collaborateurs: [{
                    matricule: matricule,
                    action: 'remove'
                }]
            };

            console.log('Payload de suppression:', JSON.stringify(payload, null, 2));

            await ApiService.manageMissionCollaborators(missionId, payload);

            setSuccess(`Collaborateur ${matricule} retiré avec succès.`);
            
            await loadCollaborators();
            
            if (onUpdate) {
                onUpdate();
            }

        } catch (err) {
            console.error('Erreur lors de la suppression du collaborateur:', err);
            setError(err.message || 'Une erreur est survenue.');
        } finally {
            setSubmitting(false);
        }
    };

    const handleEditCollaborator = (collaborator) => {
        setNewCollaborator({
            matricule: collaborator.collaborateur_matricule || '', 
            action: 'update',
            dejeuner: collaborator.dejeuner || 0,
            dinner: collaborator.dinner || 0,
            accouchement: collaborator.accouchement || 0
        });
        setShowForm(true);
    };

    if (!show) return null;

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-xl shadow-xl w-full max-w-6xl max-h-[90vh] overflow-hidden">
                {/* Header */}
                <div className="bg-dark-azure-900 text-white p-6 flex items-center justify-between">
                    <h2 className="text-xl font-semibold">Gestion des Collaborateurs - Mission #{missionId}</h2>
                    <button 
                        onClick={onHide}
                        className="p-2 hover:bg-white/10 rounded-lg transition-colors"
                    >
                        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path>
                        </svg>
                    </button>
                </div>

                <div className="p-6 overflow-y-auto max-h-[calc(90vh-120px)]">
                    {/* Messages d'erreur et de succès */}
                    {error && (
                        <div className="mb-6 p-4 bg-red-50 border border-red-200 text-red-700 rounded-lg flex items-start gap-3">
                            <svg className="w-5 h-5 text-red-600 mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path>
                            </svg>
                            <div>
                                <p className="font-medium">Erreur</p>
                                <p className="text-sm">{error}</p>
                            </div>
                            <button 
                                onClick={() => setError('')}
                                className="ml-auto text-red-400 hover:text-red-600"
                            >
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path>
                                </svg>
                            </button>
                        </div>
                    )}

                    {success && (
                        <div className="mb-6 p-4 bg-green-50 border border-green-200 text-green-700 rounded-lg flex items-start gap-3">
                            <svg className="w-5 h-5 text-green-600 mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"></path>
                            </svg>
                            <div>
                                <p className="font-medium">Succès</p>
                                <p className="text-sm">{success}</p>
                            </div>
                            <button 
                                onClick={() => setSuccess('')}
                                className="ml-auto text-green-400 hover:text-green-600"
                            >
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path>
                                </svg>
                            </button>
                        </div>
                    )}

                    {/* Section Formulaire */}
                    <div className="bg-white rounded-xl shadow-sm border border-slate-200 mb-6">
                        <div className="p-6 border-b border-slate-200">
                            <div className="flex items-center justify-between">
                                <h3 className="text-lg font-semibold text-slate-800">
                                    {showForm ? (newCollaborator.action === 'add' ? 'Ajouter un Collaborateur' : 'Modifier le Collaborateur') : 'Actions'}
                                </h3>
                                <button
                                    onClick={() => {
                                        setShowForm(!showForm);
                                        if (!showForm) {
                                            setNewCollaborator({
                                                matricule: '',
                                                action: 'add',
                                                dejeuner: 0,
                                                dinner: 0,
                                                accouchement: 0
                                            });
                                        }
                                    }}
                                    className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-medium rounded-lg transition-colors flex items-center gap-2"
                                >
                                    {showForm ? (
                                        <>
                                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path>
                                            </svg>
                                            Annuler
                                        </>
                                    ) : (
                                        <>
                                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 6v6m0 0v6m0-6h6m-6 0H6"></path>
                                            </svg>
                                            Ajouter
                                        </>
                                    )}
                                </button>
                            </div>
                        </div>

                        {showForm && (
                            <div className="p-6 bg-slate-50">
                                <form onSubmit={handleAddOrUpdateCollaborator} className="space-y-6">
                                    {/* Première ligne - Matricule et Action */}
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                        <div>
                                            <label htmlFor="matricule" className="block text-sm font-medium mb-2 text-slate-700">
                                                Matricule *
                                            </label>
                                            <input
                                                type="text"
                                                name="matricule"
                                                id="matricule"
                                                value={newCollaborator.matricule}
                                                onChange={handleInputChange}
                                                placeholder="Ex: EMP001"
                                                required
                                                disabled={newCollaborator.action === 'update'}
                                                className="w-full px-4 py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors disabled:bg-slate-100"
                                            />
                                        </div>
                                        <div>
                                            <label htmlFor="action" className="block text-sm font-medium mb-2 text-slate-700">
                                                Action
                                            </label>
                                            <select
                                                name="action"
                                                id="action"
                                                value={newCollaborator.action}
                                                onChange={handleInputChange}
                                                className="w-full px-4 py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                                            >
                                                <option value="add">Ajouter</option>
                                                <option value="update">Modifier</option>
                                            </select>
                                        </div>
                                    </div>

                                    {/* Deuxième ligne - Champs numériques */}
                                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                                        <div>
                                            <label htmlFor="dejeuner" className="block text-sm font-medium mb-2 text-slate-700">
                                                Déjeuners
                                            </label>
                                            <input
                                                type="number"
                                                name="dejeuner"
                                                id="dejeuner"
                                                value={newCollaborator.dejeuner}
                                                onChange={handleInputChange}
                                                min="0"
                                                className="w-full px-4 py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                                            />
                                        </div>
                                        <div>
                                            <label htmlFor="dinner" className="block text-sm font-medium mb-2 text-slate-700">
                                                Dîners
                                            </label>
                                            <input
                                                type="number"
                                                name="dinner"
                                                id="dinner"
                                                value={newCollaborator.dinner}
                                                onChange={handleInputChange}
                                                min="0"
                                                className="w-full px-4 py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                                            />
                                        </div>
                                        <div>
                                            <label htmlFor="accouchement" className="block text-sm font-medium mb-2 text-slate-700">
                                                Hébergements
                                            </label>
                                            <input
                                                type="number"
                                                name="accouchement"
                                                id="accouchement"
                                                value={newCollaborator.accouchement}
                                                onChange={handleInputChange}
                                                min="0"
                                                className="w-full px-4 py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                                            />
                                        </div>
                                    </div>

                                    {/* Boutons */}
                                    <div className="flex gap-3 pt-4">
                                        <button
                                            type="submit"
                                            disabled={submitting}
                                            className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg transition-colors flex items-center gap-2 disabled:opacity-50"
                                        >
                                            {submitting ? (
                                                <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent"></div>
                                            ) : (
                                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"></path>
                                                </svg>
                                            )}
                                            {newCollaborator.action === 'add' ? 'Ajouter' : 'Modifier'}
                                        </button>
                                        
                                        {newCollaborator.action === 'update' && (
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setNewCollaborator({
                                                        matricule: '',
                                                        action: 'add',
                                                        dejeuner: 0,
                                                        dinner: 0,
                                                        accouchement: 0
                                                    });
                                                }}
                                                className="px-6 py-2.5 bg-slate-600 hover:bg-slate-700 text-white font-medium rounded-lg transition-colors"
                                            >
                                                Réinitialiser
                                            </button>
                                        )}
                                    </div>
                                </form>
                            </div>
                        )}
                    </div>

                    {/* Section Liste des collaborateurs */}
                    <div className="bg-white rounded-xl shadow-sm border border-slate-200">
                        <div className="p-6 border-b border-slate-200">
                            <h3 className="text-lg font-semibold text-slate-800">Collaborateurs Affectés</h3>
                        </div>

                        {loading ? (
                            <div className="flex items-center justify-center py-16">
                                <div className="flex flex-col items-center">
                                    <div className="animate-spin rounded-full h-12 w-12 border-2 border-slate-200 border-t-blue-600 mb-4"></div>
                                    <p className="text-lg font-medium text-slate-700">Chargement...</p>
                                </div>
                            </div>
                        ) : collaborators.length === 0 ? (
                            <div className="text-center py-16">
                                <div className="w-16 h-16 mx-auto mb-4 bg-slate-100 rounded-full flex items-center justify-center">
                                    <svg className="w-8 h-8 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197m13.5-9a2.5 2.5 0 11-5 0 2.5 2.5 0 015 0z"></path>
                                    </svg>
                                </div>
                                <p className="text-slate-500">Aucun collaborateur n'est actuellement affecté à cette mission.</p>
                            </div>
                        ) : (
                            <div className="overflow-x-auto">
                                <table className="min-w-full divide-y divide-slate-200">
                                    <thead className="bg-dark-azure-900 text-white">
                                        <tr>
                                            <th className="px-6 py-3 text-left text-xs font-bold uppercase tracking-wider">Matricule</th>
                                            <th className="px-6 py-3 text-left text-xs font-bold uppercase tracking-wider">Nom</th>
                                            <th className="px-6 py-3 text-center text-xs font-bold uppercase tracking-wider">Déjeuners</th>
                                            <th className="px-6 py-3 text-center text-xs font-bold uppercase tracking-wider">Dîners</th>
                                            <th className="px-6 py-3 text-center text-xs font-bold uppercase tracking-wider">Hébergements</th>
                                            <th className="px-6 py-3 text-right text-xs font-bold uppercase tracking-wider">Montant</th>
                                            <th className="px-6 py-3 text-center text-xs font-bold uppercase tracking-wider">Actions</th>
                                        </tr>
                                    </thead>
                                    <tbody className="bg-white divide-y divide-slate-200">
                                        {collaborators.map((collab) => (
                                            <tr key={collab.id} className="hover:bg-slate-50 transition-colors">
                                                <td className="px-6 py-4">
                                                    <span className="inline-flex px-2 py-1 text-xs font-medium rounded-full bg-slate-100 text-slate-800">
                                                        {collab.collaborateur_matricule || 'N/A'}
                                                    </span>
                                                </td>
                                                <td className="px-6 py-4 text-sm font-medium text-slate-900">
                                                    {collab.collaborateur_nom || 'N/A'}
                                                </td>
                                                <td className="px-6 py-4 text-center text-sm text-slate-500">
                                                    {collab.dejeuner || 0}
                                                </td>
                                                <td className="px-6 py-4 text-center text-sm text-slate-500">
                                                    {collab.dinner || 0}
                                                </td>
                                                <td className="px-6 py-4 text-center text-sm text-slate-500">
                                                    {collab.accouchement || 0}
                                                </td>
                                                <td className="px-6 py-4 text-right text-sm font-medium text-slate-900">
                                                    {collab.montant_calcule ? 
                                                        `${collab.montant_calcule.toFixed(2)} €` : 
                                                        '0.00 €'
                                                    }
                                                </td>
                                                <td className="px-6 py-4">
                                                    <div className="flex items-center justify-center gap-2">
                                                      
                                                        <button
                                                            onClick={() => handleRemoveCollaborator(collab.collaborateur_matricule)}
                                                            disabled={submitting}
                                                            className="p-2 text-red-600 hover:text-red-900 hover:bg-red-50 rounded-lg transition-colors disabled:opacity-50"
                                                            title="Retirer"
                                                        >
                                                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path>
                                                            </svg>
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </div>
                </div>

                {/* Footer */}
                <div className="p-6 border-t border-slate-200 bg-slate-50">
                    <div className="flex justify-end">
                        <button
                            onClick={onHide}
                            className="px-6 py-2.5 bg-slate-600 hover:bg-slate-700 text-white font-medium rounded-lg transition-colors"
                        >
                            Fermer
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default CollaboratorManagement;