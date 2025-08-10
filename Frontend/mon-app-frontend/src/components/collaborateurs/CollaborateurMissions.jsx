import React, { useState, useEffect, useCallback } from 'react';
import moment from 'moment';
import { useAuth, axiosInstance } from '../../contexts/AuthContext';

const CollaborateurMissions = () => {
    const { isAuthenticated, loading: authLoading, authReady } = useAuth();

    const [profile, setProfile] = useState(null);
    const [missions, setMissions] = useState([]);
    const [totalMissions, setTotalMissions] = useState(0);
    const [currentPage, setCurrentPage] = useState(1);
    const [missionsPerPage, setMissionsPerPage] = useState(10);
    const [totalPages, setTotalPages] = useState(1);
    const [filters, setFilters] = useState({
        status: '',
        startDate: '',
        endDate: '',
        search: ''
    });
    const [selectedMission, setSelectedMission] = useState(null);
    const [selectedMissionAffectation, setSelectedMissionAffectation] = useState(null);
    const [componentLoading, setComponentLoading] = useState(true);
    const [error, setError] = useState(null);

    const fetchData = useCallback(async (endpoint, setStateFunction, params = {}, specificSetError = setError, specificSetLoading = setComponentLoading) => {
        specificSetLoading(true);
        specificSetError(null);
        try {
            const response = await axiosInstance.get(endpoint, { params });
            setStateFunction(response.data);
            return response.data;
        } catch (err) {
            console.error(`Error fetching ${endpoint}:`, err.response?.data || err.message);
            let errorMessage = 'Une erreur est survenue';
            if (err.response?.data?.detail) {
                if (Array.isArray(err.response.data.detail)) {
                    errorMessage = err.response.data.detail.map(e => {
                        if (typeof e === 'object' && e !== null) {
                            return e.msg || e.detail || JSON.stringify(e);
                        }
                        return String(e);
                    }).join('; ');
                } else if (typeof err.response.data.detail === 'string') {
                    errorMessage = err.response.data.detail;
                } else if (typeof err.response.data.detail === 'object' && err.response.data.detail !== null) {
                    errorMessage = err.response.data.detail.detail || JSON.stringify(err.response.data.detail);
                }
            } else if (err.message) {
                errorMessage = err.message;
            }
            specificSetError(String(errorMessage));
            return null;
        } finally {
            specificSetLoading(false);
        }
    }, []);

    useEffect(() => {
        if (isAuthenticated && authReady) {
            fetchData('/collaborateur/profile', setProfile);
        }
    }, [isAuthenticated, authReady, fetchData]);

    const fetchMissions = useCallback(async () => {
        if (isAuthenticated && authReady) {
            const data = await fetchData('/collaborateur/missions', setMissions, {
                statut: filters.status || undefined,
                date_debut: filters.startDate || undefined,
                date_fin: filters.endDate || undefined,
                page: currentPage,
                per_page: missionsPerPage,
            });
            if (data) {
                setMissions(data.missions);
                setTotalMissions(data.total);
                setTotalPages(data.total_pages);
            }
        }
    }, [isAuthenticated, authReady, fetchData, filters.status, filters.startDate, filters.endDate, currentPage, missionsPerPage]);

    useEffect(() => {
        fetchMissions();
    }, [fetchMissions]);

    const fetchMissionDetails = async (missionId) => {
        if (isAuthenticated && authReady) {
            setSelectedMissionAffectation(null);
            await fetchData(`/collaborateur/missions/${missionId}`, (data) => setSelectedMission(data.mission));
        }
    };

    const fetchMissionAffectation = async (missionId) => {
        if (isAuthenticated && authReady) {
            await fetchData(`/collaborateur/missions/${missionId}/affectation`, setSelectedMissionAffectation);
        }
    };

    const handleSearch = async () => {
        if (isAuthenticated && authReady && filters.search.trim()) {
            const data = await fetchData('/collaborateur/missions/search', setMissions, {
                query: filters.search,
                page: currentPage,
                per_page: missionsPerPage,
            });
            if (data) {
                setMissions(data.missions);
                setTotalMissions(data.total);
                setTotalPages(data.total_pages);
            }
        } else if (!filters.search.trim() && isAuthenticated && authReady) {
            fetchMissions();
        }
    };

    const handleFilterChange = (e) => {
        const { name, value } = e.target;
        setFilters(prevFilters => ({ ...prevFilters, [name]: value }));
    };

    const applyFilters = () => {
        setCurrentPage(1);
        fetchMissions();
    };

    const handleClearFilters = () => {
        setFilters({
            status: '',
            startDate: '',
            endDate: '',
            search: ''
        });
        setCurrentPage(1);
        fetchMissions();
    };

    const getStatusBadgeColor = (status) => {
        switch (status?.toLowerCase()) {
            case 'creee':
                return 'bg-blue-100 text-blue-800';
            case 'en_cours':
                return 'bg-yellow-100 text-yellow-800';
            case 'terminee':
                return 'bg-green-100 text-green-800';
            case 'annulee':
                return 'bg-red-100 text-red-800';
            default:
                return 'bg-slate-100 text-slate-800';
        }
    };

    if (authLoading || !authReady) {
        return (
            <div className="min-h-screen flex items-center justify-center p-4 bg-slate-50">
                <div className="flex flex-col items-center p-8 rounded-2xl shadow-xl bg-white border border-slate-100">
                    <div className="animate-spin rounded-full h-12 w-12 border-2 border-slate-200 border-t-blue-600 mb-4"></div>
                    <p className="text-lg font-medium text-slate-700">Authentification...</p>
                </div>
            </div>
        );
    }

    if (!isAuthenticated) {
        return (
            <div className="min-h-screen flex items-center justify-center p-4 bg-slate-50">
                <div className="text-center p-8 rounded-2xl shadow-xl bg-white border border-slate-100 max-w-md">
                    <div className="w-16 h-16 mx-auto mb-4 bg-red-100 rounded-full flex items-center justify-center">
                        <svg className="w-8 h-8 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z"></path>
                        </svg>
                    </div>
                    <h3 className="text-xl font-semibold mb-2 text-slate-800">Authentification Requise</h3>
                    <p className="text-slate-600">Veuillez vous connecter pour accéder à vos missions.</p>
                </div>
            </div>
        );
    }

    if (componentLoading && !profile && missions.length === 0) {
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
                    <p className="text-slate-600">{error}</p>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-slate-50 p-6">
            <div className="max-w-7xl mx-auto space-y-6">
                {/* Header */}
                <div className="text-center mb-8">
                    <h1 className="text-3xl font-bold text-slate-800 mb-2">Tableau de Bord Collaborateur</h1>
                    <p className="text-slate-600">Gérez vos missions et consultez vos informations</p>
                </div>

                {/* Profile Section */}
                <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
                    <h2 className="text-lg font-semibold text-slate-800 mb-4 flex items-center gap-2">
                        <svg className="w-5 h-5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"></path>
                        </svg>
                        Mon Profil
                    </h2>
                    {profile ? (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                            <div className="bg-slate-50 rounded-lg p-4">
                                <p className="text-sm text-slate-500 mb-1">Nom</p>
                                <p className="font-medium text-slate-900">{profile.nom}</p>
                            </div>
                            <div className="bg-slate-50 rounded-lg p-4">
                                <p className="text-sm text-slate-500 mb-1">Matricule</p>
                                <p className="font-medium text-slate-900">{profile.matricule}</p>
                            </div>
                            <div className="bg-slate-50 rounded-lg p-4">
                                <p className="text-sm text-slate-500 mb-1">Disponibilité</p>
                                <span className={`inline-flex px-2 py-1 text-xs font-medium rounded-full ${
                                    profile.disponible ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                                }`}>
                                    {profile.disponible ? 'Disponible' : 'Non disponible'}
                                </span>
                            </div>
                            <div className="bg-slate-50 rounded-lg p-4">
                                <p className="text-sm text-slate-500 mb-1">Type</p>
                                <p className="font-medium text-slate-900">{profile.type_collaborateur}</p>
                            </div>
                            <div className="bg-slate-50 rounded-lg p-4 md:col-span-2">
                                <p className="text-sm text-slate-500 mb-1">Direction</p>
                                <p className="font-medium text-slate-900">{profile.direction}</p>
                            </div>
                        </div>
                    ) : (
                        <div className="animate-pulse">
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                                {[...Array(5)].map((_, i) => (
                                    <div key={i} className="bg-slate-200 rounded-lg h-16"></div>
                                ))}
                            </div>
                        </div>
                    )}
                </div>

                {/* Filtres et Recherche */}
                <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 items-end mb-4">
                        <div>
                            <label htmlFor="filterStatus" className="block text-sm font-medium mb-2 text-slate-700">Statut</label>
                            <select
                                name="status"
                                id="filterStatus"
                                value={filters.status}
                                onChange={handleFilterChange}
                                className="w-full px-4 py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors text-sm"
                            >
                                <option value="">Tous les statuts</option>
                                <option value="CREEE">Créée</option>
                                <option value="EN_COURS">En cours</option>
                                <option value="TERMINEE">Terminée</option>
                                <option value="ANNULEE">Annulée</option>
                            </select>
                        </div>
                        <div>
                            <label htmlFor="filterStartDate" className="block text-sm font-medium mb-2 text-slate-700">Date Début</label>
                            <input
                                type="date"
                                name="startDate"
                                id="filterStartDate"
                                value={filters.startDate ? moment(filters.startDate).format('YYYY-MM-DD') : ''}
                                onChange={(e) => setFilters(prev => ({ 
                                    ...prev, 
                                    startDate: e.target.value ? moment(e.target.value).format('YYYY-MM-DDTHH:mm:ss') + 'Z' : '' 
                                }))}
                                className="w-full px-4 py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors text-sm"
                            />
                        </div>
                        <div>
                            <label htmlFor="filterEndDate" className="block text-sm font-medium mb-2 text-slate-700">Date Fin</label>
                            <input
                                type="date"
                                name="endDate"
                                id="filterEndDate"
                                value={filters.endDate ? moment(filters.endDate).format('YYYY-MM-DD') : ''}
                                onChange={(e) => setFilters(prev => ({ 
                                    ...prev, 
                                    endDate: e.target.value ? moment(e.target.value).format('YYYY-MM-DDTHH:mm:ss') + 'Z' : '' 
                                }))}
                                className="w-full px-4 py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors text-sm"
                            />
                        </div>
                        <div className="flex gap-2">
                            <button 
                                onClick={applyFilters} 
                                className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg transition-colors flex items-center justify-center gap-2 flex-1"
                            >
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z"></path>
                                </svg>
                                Filtrer
                            </button>
                            <button 
                                onClick={handleClearFilters} 
                                className="px-4 py-2.5 border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-50 transition-colors"
                            >
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path>
                                </svg>
                            </button>
                        </div>
                    </div>

                    {/* Recherche */}
                    <div className="flex gap-2">
                        <input
                            type="text"
                            name="search"
                            placeholder="Rechercher par objet, moyen de transport..."
                            value={filters.search}
                            onChange={handleFilterChange}
                            className="flex-1 px-4 py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors text-sm"
                        />
                        <button
                            onClick={handleSearch}
                            className="px-6 py-2.5 bg-purple-600 hover:bg-purple-700 text-white font-medium rounded-lg transition-colors flex items-center gap-2"
                        >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"></path>
                            </svg>
                            Rechercher
                        </button>
                    </div>
                </div>

                {/* Tableau des Missions */}
                <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
                    <div className="p-6 border-b border-slate-200">
                        <h2 className="text-lg font-semibold text-slate-800 flex items-center gap-2">
                            <svg className="w-5 h-5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5H7a2 2 0 00-2 2v10a2 2 0 002 2h8a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"></path>
                            </svg>
                            Mes Missions
                        </h2>
                    </div>

                    {missions.length === 0 ? (
                        <div className="text-center py-16">
                            <div className="w-16 h-16 mx-auto mb-4 bg-slate-100 rounded-full flex items-center justify-center">
                                <svg className="w-8 h-8 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5H7a2 2 0 00-2 2v10a2 2 0 002 2h8a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"></path>
                                </svg>
                            </div>
                            <p className="text-slate-500">Aucune mission trouvée</p>
                        </div>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="min-w-full divide-y divide-slate-200">
                                <thead className="bg-dark-azure-900 text-white font-bold">
                                    <tr>
                                        <th className="px-6 py-3 text-left text-xs uppercase tracking-wider">ID</th>
                                        <th className="px-6 py-3 text-left text-xs uppercase tracking-wider">Objet</th>
                                        <th className="px-6 py-3 text-left text-xs uppercase tracking-wider">Date Début</th>
                                        <th className="px-6 py-3 text-left text-xs uppercase tracking-wider">Date Fin</th>
                                        <th className="px-6 py-3 text-left text-xs uppercase tracking-wider">Statut</th>
                                        <th className="px-6 py-3 text-left text-xs uppercase tracking-wider">Actions</th>
                                    </tr>
                                </thead>
                                <tbody className="bg-white divide-y divide-slate-200">
                                    {missions.map((mission) => (
                                        <tr key={mission.id} className="hover:bg-slate-50 transition-colors">
                                            <td className="px-6 py-4 text-sm text-slate-500">{mission.id}</td>
                                            <td className="px-6 py-4 text-sm font-medium text-slate-900">{mission.objet}</td>
                                            <td className="px-6 py-4 text-sm text-slate-500">{moment(mission.dateDebut).format('DD/MM/YYYY')}</td>
                                            <td className="px-6 py-4 text-sm text-slate-500">{moment(mission.dateFin).format('DD/MM/YYYY')}</td>
                                            <td className="px-6 py-4">
                                                <span className={`inline-flex px-2 py-1 text-xs font-medium rounded-full ${getStatusBadgeColor(mission.statut)}`}>
                                                    {mission.statut?.replace('_', ' ')}
                                                </span>
                                            </td>
                                            <td className="px-6 py-4">
                                                <div className="flex items-center gap-2">
                                                    <button
                                                        onClick={() => fetchMissionDetails(mission.id)}
                                                        className="p-2 text-blue-600 hover:text-blue-900 hover:bg-blue-50 rounded-lg transition-colors"
                                                        title="Voir les détails"
                                                    >
                                                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"></path>
                                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"></path>
                                                        </svg>
                                                    </button>
                                                    <button
                                                        onClick={() => fetchMissionAffectation(mission.id)}
                                                        className="p-2 text-teal-600 hover:text-teal-900 hover:bg-teal-50 rounded-lg transition-colors"
                                                        title="Voir l'affectation"
                                                    >
                                                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"></path>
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

                {/* Pagination */}
                {totalPages > 1 && (
                    <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-4">
                                <button
                                    onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                                    disabled={currentPage === 1 || componentLoading}
                                    className="px-4 py-2 border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center gap-2"
                                >
                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 19l-7-7 7-7"></path>
                                    </svg>
                                    Précédent
                                </button>
                                <span className="text-sm text-slate-600">
                                    Page {currentPage} sur {totalPages} • {totalMissions} missions
                                </span>
                                <button
                                    onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                                    disabled={currentPage === totalPages || componentLoading}
                                    className="px-4 py-2 border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center gap-2"
                                >
                                    Suivant
                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7"></path>
                                    </svg>
                                </button>
                            </div>
                        </div>
                    </div>
                )}
            </div>

            {/* Modal Détails Mission */}
            {selectedMission && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
                    <div className="bg-white rounded-xl shadow-2xl w-full max-w-4xl max-h-[90vh] overflow-y-auto">
                        <div className="sticky top-0 bg-white border-b border-slate-200 p-6 flex items-center justify-between">
                            <h2 className="text-xl font-bold text-slate-800">Détails de la Mission</h2>
                            <button
                                onClick={() => setSelectedMission(null)}
                                className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
                            >
                                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path>
                                </svg>
                            </button>
                        </div>
                        
                        <div className="p-6 space-y-6">
                            {/* Informations principales */}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div className="space-y-4">
                                    <div>
                                        <h3 className="text-lg font-semibold text-slate-800 mb-3">Informations Générales</h3>
                                        <div className="space-y-3">
                                            <div className="bg-slate-50 rounded-lg p-3">
                                                <p className="text-sm text-slate-500">ID Mission</p>
                                                <p className="font-medium text-slate-900">{selectedMission.id}</p>
                                            </div>
                                            <div className="bg-slate-50 rounded-lg p-3">
                                                <p className="text-sm text-slate-500">Objet</p>
                                                <p className="font-medium text-slate-900">{selectedMission.objet}</p>
                                            </div>
                                            <div className="bg-slate-50 rounded-lg p-3">
                                                <p className="text-sm text-slate-500">Statut</p>
                                                <span className={`inline-flex px-2 py-1 text-xs font-medium rounded-full ${getStatusBadgeColor(selectedMission.statut)}`}>
                                                    {selectedMission.statut?.replace('_', ' ')}
                                                </span>
                                            </div>
                                            <div className="bg-slate-50 rounded-lg p-3">
                                                <p className="text-sm text-slate-500">Moyen de Transport</p>
                                                <p className="font-medium text-slate-900">{selectedMission.moyenTransport || 'Non spécifié'}</p>
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                <div className="space-y-4">
                                    <div>
                                        <h3 className="text-lg font-semibold text-slate-800 mb-3">Dates et Horaires</h3>
                                        <div className="space-y-3">
                                            <div className="bg-slate-50 rounded-lg p-3">
                                                <p className="text-sm text-slate-500">Date de Début</p>
                                                <p className="font-medium text-slate-900">{moment(selectedMission.dateDebut).format('DD/MM/YYYY HH:mm')}</p>
                                            </div>
                                            <div className="bg-slate-50 rounded-lg p-3">
                                                <p className="text-sm text-slate-500">Date de Fin</p>
                                                <p className="font-medium text-slate-900">{moment(selectedMission.dateFin).format('DD/MM/YYYY HH:mm')}</p>
                                            </div>
                                            <div className="bg-slate-50 rounded-lg p-3">
                                                <p className="text-sm text-slate-500">Créée le</p>
                                                <p className="font-medium text-slate-900">{moment(selectedMission.created_at).format('DD/MM/YYYY HH:mm')}</p>
                                            </div>
                                            <div className="bg-slate-50 rounded-lg p-3">
                                                <p className="text-sm text-slate-500">Mise à jour le</p>
                                                <p className="font-medium text-slate-900">{moment(selectedMission.updated_at).format('DD/MM/YYYY HH:mm')}</p>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Directeur */}
                            <div className="bg-blue-50 rounded-lg p-4">
                                <h3 className="text-lg font-semibold text-slate-800 mb-3 flex items-center gap-2">
                                    <svg className="w-5 h-5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"></path>
                                    </svg>
                                    Directeur
                                </h3>
                                <p className="font-medium text-slate-900">{selectedMission.directeur.nom} {selectedMission.directeur.prenom}</p>
                            </div>

                            {/* Véhicule */}
                            {selectedMission.vehicule && (
                                <div className="bg-emerald-50 rounded-lg p-4">
                                    <h3 className="text-lg font-semibold text-slate-800 mb-3 flex items-center gap-2">
                                        <svg className="w-5 h-5 text-emerald-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7v8a2 2 0 002 2h6M8 7V5a2 2 0 012-2h4.586a1 1 0 01.707.293l4.414 4.414a1 1 0 01.293.707V15a2 2 0 01-2 2v0a2 2 0 01-2 2H8a2 2 0 01-2-2v0a2 2 0 01-2-2V9a2 2 0 012-2h2.586a1 1 0 01.707.293l4.414 4.414z"></path>
                                        </svg>
                                        Véhicule
                                    </h3>
                                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                                        <div>
                                            <p className="text-sm text-slate-500">Immatriculation</p>
                                            <p className="font-medium text-slate-900">{selectedMission.vehicule.immatriculation}</p>
                                        </div>
                                        <div>
                                            <p className="text-sm text-slate-500">Marque</p>
                                            <p className="font-medium text-slate-900">{selectedMission.vehicule.marque}</p>
                                        </div>
                                        <div>
                                            <p className="text-sm text-slate-500">Modèle</p>
                                            <p className="font-medium text-slate-900">{selectedMission.vehicule.modele || 'Non spécifié'}</p>
                                        </div>
                                    </div>
                                </div>
                            )}

                            {/* Affectation */}
                            {selectedMission.affectation && (
                                <div className="bg-purple-50 rounded-lg p-4">
                                    <h3 className="text-lg font-semibold text-slate-800 mb-3 flex items-center gap-2">
                                        <svg className="w-5 h-5 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"></path>
                                        </svg>
                                        Affectation
                                    </h3>
                                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
                                        <div>
                                            <p className="text-sm text-slate-500">Déjeuner</p>
                                            <p className="font-medium text-slate-900">{selectedMission.affectation.dejeuner}</p>
                                        </div>
                                        <div>
                                            <p className="text-sm text-slate-500">Dîner</p>
                                            <p className="font-medium text-slate-900">{selectedMission.affectation.dinner}</p>
                                        </div>
                                        <div>
                                            <p className="text-sm text-slate-500">Accouchement</p>
                                            <p className="font-medium text-slate-900">{selectedMission.affectation.accouchement}</p>
                                        </div>
                                        <div>
                                            <p className="text-sm text-slate-500">Montant Calculé</p>
                                            <p className="font-medium text-emerald-600">{parseFloat(selectedMission.affectation.montantCalcule).toFixed(2)} DH</p>
                                        </div>
                                    </div>
                                </div>
                            )}

                            {/* Trajets */}
                            <div className="bg-slate-50 rounded-lg p-4">
                                <h3 className="text-lg font-semibold text-slate-800 mb-3 flex items-center gap-2">
                                    <svg className="w-5 h-5 text-slate-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"></path>
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"></path>
                                    </svg>
                                    Trajets ({selectedMission.trajets.length})
                                </h3>
                                {selectedMission.trajets.length > 0 ? (
                                    <div className="max-h-40 overflow-y-auto space-y-2">
                                        {selectedMission.trajets.map(trajet => (
                                            <div key={trajet.id} className="bg-white rounded p-3 text-sm">
                                                <div className="flex justify-between items-center">
                                                    <span className="font-medium">{moment(trajet.timestamp).format('DD/MM/YYYY HH:mm:ss')}</span>
                                                    <span className="text-blue-600 font-medium">{parseFloat(trajet.vitesse).toFixed(2)} km/h</span>
                                                </div>
                                                <p className="text-slate-500 mt-1">Lat: {trajet.latitude}, Lng: {trajet.longitude}</p>
                                            </div>
                                        ))}
                                    </div>
                                ) : (
                                    <p className="text-slate-500">Aucun trajet enregistré</p>
                                )}
                            </div>

                            {/* Anomalies */}
                            <div className="bg-red-50 rounded-lg p-4">
                                <h3 className="text-lg font-semibold text-slate-800 mb-3 flex items-center gap-2">
                                    <svg className="w-5 h-5 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z"></path>
                                    </svg>
                                    Anomalies ({selectedMission.anomalies.length})
                                </h3>
                                {selectedMission.anomalies.length > 0 ? (
                                    <div className="space-y-2">
                                        {selectedMission.anomalies.map(anomaly => (
                                            <div key={anomaly.id} className="bg-white rounded p-3">
                                                <div className="flex justify-between items-start">
                                                    <div>
                                                        <span className="inline-flex px-2 py-1 text-xs font-medium rounded-full bg-red-100 text-red-800">
                                                            {anomaly.type}
                                                        </span>
                                                        <p className="text-sm text-slate-600 mt-1">{anomaly.description || 'Aucune description'}</p>
                                                    </div>
                                                    <span className="text-xs text-slate-400">{moment(anomaly.dateDetection).format('DD/MM/YYYY HH:mm')}</span>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                ) : (
                                    <p className="text-slate-500">Aucune anomalie détectée</p>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Modal Affectation */}
            {selectedMissionAffectation && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
                    <div className="bg-white rounded-xl shadow-2xl w-full max-w-2xl">
                        <div className="border-b border-slate-200 p-6 flex items-center justify-between">
                            <h2 className="text-xl font-bold text-slate-800">Détails de l'Affectation</h2>
                            <button
                                onClick={() => setSelectedMissionAffectation(null)}
                                className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
                            >
                                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path>
                                </svg>
                            </button>
                        </div>
                        
                        <div className="p-6 space-y-4">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div className="bg-slate-50 rounded-lg p-4">
                                    <p className="text-sm text-slate-500 mb-1">ID Affectation</p>
                                    <p className="font-medium text-slate-900">{selectedMissionAffectation.id}</p>
                                </div>
                                <div className="bg-slate-50 rounded-lg p-4">
                                    <p className="text-sm text-slate-500 mb-1">Montant Calculé</p>
                                    <p className="font-medium text-emerald-600 text-lg">{parseFloat(selectedMissionAffectation.montantCalcule).toFixed(2)} DH</p>
                                </div>
                                <div className="bg-slate-50 rounded-lg p-4">
                                    <p className="text-sm text-slate-500 mb-1">Déjeuner</p>
                                    <p className="font-medium text-slate-900">{selectedMissionAffectation.dejeuner}</p>
                                </div>
                                <div className="bg-slate-50 rounded-lg p-4">
                                    <p className="text-sm text-slate-500 mb-1">Dîner</p>
                                    <p className="font-medium text-slate-900">{selectedMissionAffectation.dinner}</p>
                                </div>
                                <div className="bg-slate-50 rounded-lg p-4">
                                    <p className="text-sm text-slate-500 mb-1">Accouchement</p>
                                    <p className="font-medium text-slate-900">{selectedMissionAffectation.accouchement}</p>
                                </div>
                                <div className="bg-slate-50 rounded-lg p-4">
                                    <p className="text-sm text-slate-500 mb-1">Créée le</p>
                                    <p className="font-medium text-slate-900">{moment(selectedMissionAffectation.created_at).format('DD/MM/YYYY HH:mm')}</p>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default CollaborateurMissions;