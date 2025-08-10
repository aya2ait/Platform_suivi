import React, { useState, useEffect } from 'react';
import { X, Plus, Users, UserPlus, Check } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import ApiService from '../../api/apiService';

const MissionCollaboratorAssignment = ({ missionId, currentCollaborators = [], onSave, onCancel }) => {
    const { authReady } = useAuth();
    const [collaborateurs, setCollaborateurs] = useState(currentCollaborators);
    const [newCollaborateurMatricule, setNewCollaborateurMatricule] = useState('');
    const [loadingCollaborateur, setLoadingCollaborateur] = useState(false);
    const [isSaving, setIsSaving] = useState(false);

    useEffect(() => {
        setCollaborateurs(currentCollaborators);
    }, [currentCollaborators]);

    const addCollaborateur = async () => {
        const matricule = newCollaborateurMatricule.trim();
        if (!matricule) {
            alert("Veuillez saisir un matricule.");
            return;
        }

        if (collaborateurs.some(collab => collab.matricule === matricule)) {
            alert("Ce collaborateur est déjà dans la liste.");
            return;
        }

        setLoadingCollaborateur(true);
        try {
            try {
                const allCollaborators = await ApiService.getAllCollaborators();
                const foundCollaborator = allCollaborators.find(c => c.matricule === matricule);
                
                if (!foundCollaborator) {
                    alert("Matricule non trouvé dans la base de données.");
                    setLoadingCollaborateur(false);
                    return;
                }

                const nouveauCollaborateur = {
                    matricule: matricule,
                    nom: foundCollaborator.nom || `Collaborateur ${matricule}`,
                };

                setCollaborateurs(prev => [...prev, nouveauCollaborateur]);
                setNewCollaborateurMatricule('');
            } catch (validationError) {
                console.error("Erreur lors de la validation du matricule:", validationError);
                const nouveauCollaborateur = {
                    matricule: matricule,
                    nom: `Collaborateur ${matricule}`,
                };

                setCollaborateurs(prev => [...prev, nouveauCollaborateur]);
                setNewCollaborateurMatricule('');
            }

        } catch (error) {
            console.error("Erreur lors de l'ajout du collaborateur:", error);
            alert("Erreur lors de l'ajout du collaborateur. Vérifiez le matricule et la connexion.");
        } finally {
            setLoadingCollaborateur(false);
        }
    };

    const removeCollaborateur = (matricule) => {
        setCollaborateurs(prev => prev.filter(collab => collab.matricule !== matricule));
    };

    const handleSaveAssignments = async () => {
        if (!missionId) {
            alert("Impossible d'affecter des collaborateurs: ID de mission manquant.");
            return;
        }

        if (!authReady) {
            alert("Authentification en cours, veuillez patienter.");
            return;
        }

        setIsSaving(true);
        try {
            const assignmentData = collaborateurs.map(c => ({ matricule: c.matricule }));

            console.log("Affectation des collaborateurs à la mission:", missionId, assignmentData);

            const affectationResult = await ApiService.assignCollaborators(missionId, assignmentData);

            console.log("Collaborateurs affectés avec succès:", affectationResult);
            onSave(affectationResult);
        } catch (error) {
            console.error("Erreur lors de l'affectation des collaborateurs:", error);
            alert(`Erreur lors de l'affectation des collaborateurs: ${error.message || "Échec de l'affectation."}`);
        } finally {
            setIsSaving(false);
        }
    };

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-hidden">
                {/* Header */}
                <div className="flex items-center justify-between p-6 border-b border-slate-200 bg-slate-50">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                            <UserPlus className="w-5 h-5 text-blue-600" />
                        </div>
                        <div>
                            <h2 className="text-xl font-bold text-slate-800">Affecter des collaborateurs</h2>
                            <p className="text-sm text-slate-600">Mission #{missionId}</p>
                        </div>
                    </div>
                    <button
                        onClick={onCancel}
                        className="p-2 hover:bg-slate-200 rounded-lg transition-colors"
                        disabled={isSaving}
                    >
                        <X className="w-6 h-6 text-slate-600" />
                    </button>
                </div>

                {/* Content */}
                <div className="p-6 overflow-y-auto max-h-[calc(90vh-200px)]">
                    <div className="space-y-6">
                        {/* Formulaire d'ajout */}
                        <div>
                            <label htmlFor="matricule" className="block text-sm font-medium text-slate-700 mb-2">
                                Matricule du collaborateur
                            </label>
                            <div className="flex gap-3">
                                <div className="flex-1">
                                    <input
                                        type="text"
                                        id="matricule"
                                        value={newCollaborateurMatricule}
                                        onChange={(e) => setNewCollaborateurMatricule(e.target.value)}
                                        placeholder="Entrez le matricule du collaborateur..."
                                        className="w-full px-4 py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                                        onKeyPress={(e) => {
                                            if (e.key === 'Enter') {
                                                e.preventDefault();
                                                addCollaborateur();
                                            }
                                        }}
                                        disabled={loadingCollaborateur || !authReady}
                                    />
                                </div>
                                <button
                                    onClick={addCollaborateur}
                                    disabled={loadingCollaborateur || !newCollaborateurMatricule.trim() || !authReady}
                                    className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-medium rounded-lg transition-colors flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                    {loadingCollaborateur ? (
                                        <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent"></div>
                                    ) : (
                                        <Plus className="w-4 h-4" />
                                    )}
                                    Ajouter
                                </button>
                            </div>
                        </div>

                        {/* Liste des collaborateurs */}
                        <div>
                            <h3 className="text-lg font-semibold text-slate-800 mb-4 flex items-center gap-2">
                                <Users className="w-5 h-5 text-emerald-600" />
                                Collaborateurs affectés ({collaborateurs.length})
                            </h3>
                            
                            {collaborateurs.length > 0 ? (
                                <div className="bg-slate-50 rounded-xl border border-slate-200 p-4">
                                    <div className="space-y-3">
                                        {collaborateurs.map((collab, idx) => (
                                            <div key={idx} className="bg-white p-4 rounded-lg border border-slate-200 flex items-center justify-between hover:shadow-sm transition-shadow">
                                                <div className="flex items-center gap-3">
                                                    <div className="w-10 h-10 bg-emerald-100 rounded-full flex items-center justify-center">
                                                        <Users className="w-5 h-5 text-emerald-600" />
                                                    </div>
                                                    <div>
                                                        <p className="font-medium text-slate-900">
                                                            Matricule: {collab.matricule}
                                                        </p>
                                                        {collab.nom && (
                                                            <p className="text-sm text-slate-600">
                                                                {collab.nom}
                                                            </p>
                                                        )}
                                                    </div>
                                                </div>
                                                <button
                                                    onClick={() => removeCollaborateur(collab.matricule)}
                                                    className="p-2 text-red-600 hover:text-red-900 hover:bg-red-50 rounded-lg transition-colors"
                                                    title="Retirer ce collaborateur"
                                                >
                                                    <X className="w-4 h-4" />
                                                </button>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            ) : (
                                <div className="bg-slate-50 rounded-xl border border-slate-200 p-8 text-center">
                                    <div className="w-12 h-12 mx-auto mb-4 bg-slate-100 rounded-full flex items-center justify-center">
                                        <Users className="w-6 h-6 text-slate-400" />
                                    </div>
                                    <p className="text-slate-500">Aucun collaborateur affecté</p>
                                    <p className="text-sm text-slate-400 mt-1">Ajoutez des collaborateurs en utilisant leur matricule</p>
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                {/* Footer */}
                <div className="p-6 border-t border-slate-200 bg-slate-50">
                    <div className="flex gap-3">
                        <button
                            onClick={handleSaveAssignments}
                            disabled={isSaving || !authReady}
                            className="flex-1 px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg transition-colors flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            {isSaving ? (
                                <>
                                    <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent"></div>
                                    Enregistrement...
                                </>
                            ) : (
                                <>
                                    <Check className="w-4 h-4" />
                                    Enregistrer les affectations
                                </>
                            )}
                        </button>
                        <button
                            onClick={onCancel}
                            disabled={isSaving}
                            className="px-6 py-3 bg-slate-300 hover:bg-slate-400 text-slate-700 font-medium rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            Annuler
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default MissionCollaboratorAssignment;