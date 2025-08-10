import React, { useState, useEffect } from 'react';
import { Plus, Search, Filter } from 'lucide-react';
import ApiService from '../../api/apiService';
import MissionCard from './MissionCard';
import MissionForm from './MissionForm';
import MissionDetails from './MissionDetails';
import MissionCollaboratorAssignment from './MissionCollaboratorAssignment';
import CollaboratorManagement from './CollaboratorManagement';
import { MissionStatus } from '../../constants';
import { useAuth } from '../../contexts/AuthContext';

const MissionsList = () => {
    const { user, hasPermission, axiosInstance, authReady, isAuthenticated } = useAuth();
    const [missions, setMissions] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    // États pour MissionForm (création/édition de mission)
    const [showMissionForm, setShowMissionForm] = useState(false);
    const [editingMission, setEditingMission] = useState(null);

    // États pour MissionDetails (affichage des détails de mission)
    const [selectedMission, setSelectedMission] = useState(null);

    // États pour MissionCollaboratorAssignment
    const [showAssignmentForm, setShowAssignmentForm] = useState(false);
    const [missionIdToAssign, setMissionIdToAssign] = useState(null);
    const [collaboratorsForAssignment, setCollaboratorsForAssignment] = useState([]);

    // États pour CollaboratorManagement
    const [showCollaboratorManagementModal, setShowCollaboratorManagementModal] = useState(false);
    const [missionIdForManagement, setMissionIdForManagement] = useState(null);

    const [searchTerm, setSearchTerm] = useState('');
    const [statusFilter, setStatusFilter] = useState('');

    const fetchMissions = async () => {
        // Don't make API calls if auth is not ready or user is not authenticated
        if (!authReady || !isAuthenticated) {
            console.log('Skipping API call - auth not ready or not authenticated');
            return;
        }

        try {
            setLoading(true);
            const params = {};
            if (statusFilter) params.statut = statusFilter;
            if (searchTerm) params.search = searchTerm;

            const data = await ApiService.getMissions(params);
            setMissions(data);
            setError(null);
        } catch (err) {
            setError('Erreur lors du chargement des missions.');
            console.error('Erreur:', err);
        } finally {
            setLoading(false);
        }
    };

    // Updated useEffect to depend on authReady and isAuthenticated
    useEffect(() => {
        // Only proceed if auth is ready and user is authenticated
        if (!authReady) {
            console.log('Auth not ready yet, waiting...');
            return;
        }

        if (!isAuthenticated) {
            console.log('User not authenticated');
            setLoading(false);
            return;
        }

        const handler = setTimeout(() => {
            fetchMissions();
        }, 300);

        return () => {
            clearTimeout(handler);
        };
    }, [statusFilter, searchTerm, authReady, isAuthenticated]);

    // Show loading while auth is not ready
    if (!authReady) {
        return (
            <div className="min-h-screen flex items-center justify-center p-4 bg-slate-50">
                <div className="flex flex-col items-center p-8 rounded-2xl shadow-xl bg-white border border-slate-100">
                    <div className="animate-spin rounded-full h-12 w-12 border-2 border-slate-200 border-t-blue-600 mb-4"></div>
                    <p className="text-lg font-medium text-slate-700">Initialisation...</p>
                </div>
            </div>
        );
    }

    // If auth is ready but user is not authenticated, show appropriate message
    if (!isAuthenticated) {
        return (
            <div className="min-h-screen flex items-center justify-center p-4 bg-slate-50">
                <div className="text-center p-8 rounded-2xl shadow-xl bg-white border border-slate-100 max-w-md">
                    <div className="w-16 h-16 mx-auto mb-4 bg-amber-100 rounded-full flex items-center justify-center">
                        <svg className="w-8 h-8 text-amber-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z"></path>
                        </svg>
                    </div>
                    <h3 className="text-xl font-semibold mb-2 text-slate-800">Authentification Requise</h3>
                    <p className="text-slate-600">Vous devez être connecté pour accéder aux missions.</p>
                </div>
            </div>
        );
    }

    const handleCreateMission = async (responseData) => {
        try {
            setShowMissionForm(false);
            fetchMissions();
        } catch (err) {
            console.error('Erreur:', err);
            alert(`Erreur: ${err.message}`);
        }
    };

    const handleUpdateMission = async (missionData) => {
        try {
            await ApiService.updateMission(editingMission.id, missionData);
            setEditingMission(null);
            setShowMissionForm(false);
            fetchMissions();
        } catch (err) {
            console.error('Erreur lors de la modification:', err);
            alert(`Erreur lors de la modification de la mission: ${err.message || 'Veuillez vérifier les données.'}`);
        }
    };

    const handleDeleteMission = async (missionId) => {
        if (window.confirm('Êtes-vous sûr de vouloir supprimer cette mission ?')) {
            try {
                await ApiService.deleteMission(missionId);
                fetchMissions();
            } catch (err) {
                console.error('Erreur lors de la suppression:', err);
                alert(`Erreur lors de la suppression de la mission: ${err.message || 'Veuillez réessayer.'}`);
            }
        }
    };

    const handleAssignCollaboratorsClick = (mission) => {
        setMissionIdToAssign(mission.id);
        if (mission.affectations && Array.isArray(mission.affectations)) {
            setCollaboratorsForAssignment(
                mission.affectations.map(aff => ({
                    matricule: aff.collaborateur.matricule,
                    nom: aff.collaborateur.nom || ''
                }))
            );
        } else {
            setCollaboratorsForAssignment([]);
        }
        setShowAssignmentForm(true);
    };

    const handleCollaboratorAssignmentSaved = () => {
        setShowAssignmentForm(false);
        setMissionIdToAssign(null);
        setCollaboratorsForAssignment([]);
        fetchMissions();
    };

    const openCollaboratorManagement = (missionId) => {
        setMissionIdForManagement(missionId);
        setShowCollaboratorManagementModal(true);
    };

    const closeCollaboratorManagement = () => {
        setShowCollaboratorManagementModal(false);
        setMissionIdForManagement(null);
        fetchMissions();
    };

    const applyFilters = () => {
        fetchMissions();
    };

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center p-4 bg-slate-50">
                <div className="flex flex-col items-center p-8 rounded-2xl shadow-xl bg-white border border-slate-100">
                    <div className="animate-spin rounded-full h-12 w-12 border-2 border-slate-200 border-t-blue-600 mb-4"></div>
                    <p className="text-lg font-medium text-slate-700">Chargement...</p>
                </div>
            </div>
        );
    }

    if (error) {
        return (
            <div className="min-h-screen flex items-center justify-center p-4 bg-slate-50">
                <div className="text-center p-8 rounded-2xl shadow-xl bg-white border border-slate-100 max-w-md">
                    <div className="w-16 h-16 mx-auto mb-4 bg-red-100 rounded-full flex items-center justify-center">
                        <svg className="w-8 h-8 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path>
                        </svg>
                    </div>
                    <h3 className="text-xl font-semibold mb-2 text-slate-800">Erreur</h3>
                    <p className="text-slate-600 mb-4">{error}</p>
                    <button
                        onClick={fetchMissions}
                        className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg transition-colors"
                    >
                        Réessayer
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-slate-50 p-6">
            <div className="max-w-7xl mx-auto space-y-6">
                {/* Header */}
                <div className="text-center mb-8">
                    <h1 className="text-3xl font-bold text-slate-800 mb-2">Gestion des Missions</h1>
                    <p className="text-slate-600">Gérez les missions de déplacement</p>
                </div>

                {/* Filtres */}
                <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
                        <div>
                            <label htmlFor="searchMission" className="block text-sm font-medium mb-2 text-slate-700">Recherche</label>
                            <div className="relative">
                                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400" size={16} />
                                <input
                                    type="text"
                                    id="searchMission"
                                    placeholder="Rechercher une mission par objet..."
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                    className="w-full pl-10 pr-4 py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors text-sm"
                                />
                            </div>
                        </div>
                        <div>
                            <label htmlFor="statusFilter" className="block text-sm font-medium mb-2 text-slate-700">Statut</label>
                            <div className="relative">
                                <Filter className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400" size={16} />
                                <select
                                    id="statusFilter"
                                    value={statusFilter}
                                    onChange={(e) => setStatusFilter(e.target.value)}
                                    className="w-full pl-10 pr-4 py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors text-sm appearance-none"
                                >
                                    <option value="">Tous les statuts</option>
                                    {Object.values(MissionStatus).map(status => (
                                        <option key={status} value={status}>
                                            {status.replace('_', ' ')}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        </div>
                        <div>
                            <button 
                                onClick={applyFilters} 
                                className="w-full px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg transition-colors flex items-center justify-center gap-2"
                            >
                                <Search className="w-4 h-4" />
                                Rechercher
                            </button>
                        </div>
                    </div>
                </div>

                {/* Actions */}
                <div className="bg-white rounded-xl shadow-sm border border-slate-200">
                    <div className="p-6 border-b border-slate-200">
                        <div className="flex items-center justify-between">
                            <h2 className="text-lg font-semibold text-slate-800">Actions</h2>
                            <button
                                onClick={() => { 
                                    setShowMissionForm(true); 
                                    setEditingMission(null); 
                                }}
                                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-medium rounded-lg transition-colors flex items-center gap-2"
                            >
                                <Plus className="w-4 h-4" />
                                Nouvelle Mission
                            </button>
                        </div>
                    </div>
                </div>

                {/* Mission Cards */}
                <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-8">
                    {missions.length > 0 ? (
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                            {missions.map((mission) => (
                                <div key={mission.id} className="bg-slate-50 rounded-lg border border-slate-200 hover:shadow-md transition-shadow p-6 min-h-fit">
                                    <MissionCard
                                        mission={mission}
                                        onEdit={(missionToEdit) => {
                                            setEditingMission(missionToEdit);
                                            setShowMissionForm(true);
                                        }}
                                        onDelete={handleDeleteMission}
                                        onViewDetails={setSelectedMission}
                                        onAssignCollaborators={handleAssignCollaboratorsClick} 
                                        onManageCollaborators={() => openCollaboratorManagement(mission.id)} 
                                    />
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="text-center py-16">
                            <div className="w-16 h-16 mx-auto mb-4 bg-slate-100 rounded-full flex items-center justify-center">
                                <svg className="w-8 h-8 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5H7a2 2 0 00-2 2v10a2 2 0 002 2h8a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"></path>
                                </svg>
                            </div>
                            <p className="text-slate-500">
                                {searchTerm || statusFilter ? 
                                    'Aucune mission trouvée avec ces critères.' : 
                                    'Aucune mission créée pour le moment.'
                                }
                            </p>
                        </div>
                    )}
                </div>
            </div>

            {/* Modals */}
            {showMissionForm && (
                <MissionForm
                    mission={editingMission}
                    onSubmit={editingMission ? handleUpdateMission : handleCreateMission}
                    onCancel={() => {
                        setShowMissionForm(false);
                        setEditingMission(null);
                    }}
                />
            )}

            {selectedMission && (
                <MissionDetails
                    mission={selectedMission}
                    onClose={() => setSelectedMission(null)}
                />
            )}

            {showAssignmentForm && missionIdToAssign && (
                <MissionCollaboratorAssignment
                    missionId={missionIdToAssign}
                    currentCollaborators={collaboratorsForAssignment}
                    onSave={handleCollaboratorAssignmentSaved}
                    onCancel={() => {
                        setShowAssignmentForm(false);
                        setMissionIdToAssign(null);
                        setCollaboratorsForAssignment([]);
                    }}
                />
            )}

            {showCollaboratorManagementModal && missionIdForManagement && (
                <CollaboratorManagement
                    missionId={missionIdForManagement}
                    show={showCollaboratorManagementModal}
                    onHide={closeCollaboratorManagement}
                    onUpdate={fetchMissions}
                />
            )}
        </div>
    );
};

export default MissionsList;