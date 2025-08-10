// src/pages/DirectionsPage.jsx
import React, { useState, useEffect, useCallback } from 'react';
import { axiosInstance, useAuth } from '../contexts/AuthContext';

const DirectionsPage = () => {
    const { hasPermission } = useAuth();
    const [directions, setDirections] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [page, setPage] = useState(1);
    const [size, setSize] = useState(10);
    const [totalItems, setTotalItems] = useState(0);
    const [totalPages, setTotalPages] = useState(0);
    const [filters, setFilters] = useState({ nom: '' });
    const [showForm, setShowForm] = useState(false);
    const [editingDirection, setEditingDirection] = useState(null);
    const [selectedDirections, setSelectedDirections] = useState([]);

    const [formData, setFormData] = useState({
        nom: ''
    });

    const loadDirections = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            if (!hasPermission('direction:read')) {
                setError("Vous n'avez pas la permission de consulter les directions.");
                setLoading(false);
                return;
            }

            const params = new URLSearchParams({
                page: page.toString(),
                size: size.toString(),
            });

            if (filters.nom) params.append('nom', filters.nom);

            const response = await axiosInstance.get(`/admin/directions?${params.toString()}`);
            const data = response.data;
            setDirections(data.items);
            setTotalItems(data.total);
            setTotalPages(data.pages);
        } catch (err) {
            console.error("Erreur lors du chargement des directions:", err.response?.data || err.message);
            setError(err.response?.data?.detail || err.message || 'Erreur lors du chargement des directions');
        } finally {
            setLoading(false);
        }
    }, [page, size, filters, hasPermission]);

    useEffect(() => {
        loadDirections();
    }, [loadDirections]);

    const handleFilterChange = (e) => {
        const { name, value } = e.target;
        setFilters(prevFilters => ({
            ...prevFilters,
            [name]: value
        }));
    };

    const applyFilters = () => {
        setPage(1);
    };

    const handleFormChange = (e) => {
        const { name, value } = e.target;
        setFormData(prevData => ({
            ...prevData,
            [name]: value
        }));
    };

    const handleFormSubmit = async (e) => {
        e.preventDefault();
        setError(null);
        setLoading(true);
        try {
            const dataToSend = {
                nom: formData.nom.trim()
            };

            if (editingDirection) {
                if (!hasPermission('direction:update')) {
                    throw new Error('Vous n\'avez pas la permission de modifier une direction.');
                }
                await axiosInstance.put(`/admin/directions/${editingDirection.id}`, dataToSend);
                alert('Direction mise à jour avec succès !');
            } else {
                if (!hasPermission('direction:create')) {
                    throw new Error('Vous n\'avez pas la permission de créer une direction.');
                }
                await axiosInstance.post('/admin/directions', dataToSend);
                alert('Direction créée avec succès !');
            }
            setShowForm(false);
            setEditingDirection(null);
            setFormData({ nom: '' });
            loadDirections();
        } catch (err) {
            console.error("Erreur soumission formulaire:", err.response?.data || err.message);
            setError(err.response?.data?.detail || err.message || 'Erreur lors de la soumission du formulaire.');
        } finally {
            setLoading(false);
        }
    };

    const handleEditClick = (direction) => {
        if (!hasPermission('direction:update')) {
            alert('Vous n\'avez pas la permission de modifier une direction.');
            return;
        }
        setEditingDirection(direction);
        setFormData({
            nom: direction.nom
        });
        setShowForm(true);
    };

    const handleDelete = async (id) => {
        if (!hasPermission('direction:delete')) {
            alert('Vous n\'avez pas la permission de supprimer une direction.');
            return;
        }

        if (window.confirm('Êtes-vous sûr de vouloir supprimer cette direction ? Cette action est irréversible.')) {
            setLoading(true);
            setError(null);
            try {
                await axiosInstance.delete(`/admin/directions/${id}`);
                alert('Direction supprimée avec succès !');
                loadDirections();
            } catch (err) {
                console.error("Erreur suppression direction:", err.response?.data || err.message);
                setError(err.response?.data?.detail || err.message || 'Erreur lors de la suppression.');
            } finally {
                setLoading(false);
            }
        }
    };

    const handleSelectDirection = (id) => {
        setSelectedDirections(prevSelected =>
            prevSelected.includes(id)
                ? prevSelected.filter(itemId => itemId !== id)
                : [...prevSelected, id]
        );
    };

    const handleSelectAll = (e) => {
        if (e.target.checked) {
            setSelectedDirections(directions.map(d => d.id));
        } else {
            setSelectedDirections([]);
        }
    };

    const handleBulkDelete = async () => {
        if (!hasPermission('direction:delete')) {
            alert('Vous n\'avez pas la permission de supprimer plusieurs directions.');
            return;
        }

        if (selectedDirections.length === 0) {
            alert('Veuillez sélectionner au moins une direction à supprimer.');
            return;
        }
        if (window.confirm(`Êtes-vous sûr de vouloir supprimer les ${selectedDirections.length} directions sélectionnées ? Cette action est irréversible.`)) {
            setLoading(true);
            setError(null);
            try {
                const response = await axiosInstance.post('/admin/directions/bulk-delete', { ids: selectedDirections });
                const result = response.data;
                alert(`${result.deleted_count} directions supprimées. ${result.failed_ids.length > 0 ? `Échec pour les IDs : ${result.failed_ids.join(', ')}` : ''}`);
                setSelectedDirections([]);
                loadDirections();
            } catch (err) {
                console.error("Erreur suppression en masse:", err.response?.data || err.message);
                setError(err.response?.data?.detail || err.message || 'Erreur lors de la suppression en masse.');
            } finally {
                setLoading(false);
            }
        }
    };

    // Fonction pour formater les montants
    const formatAmount = (amount) => {
        if (!amount || isNaN(amount)) return '0.00';
        return parseFloat(amount).toFixed(2);
    };

    // Affiche un message d'erreur spécifique si la permission de lecture est manquante
    if (error && error.includes("Vous n'avez pas la permission de consulter les directions.")) {
        return (
            <div className="min-h-screen flex items-center justify-center p-4 bg-slate-50">
                <div className="text-center p-8 rounded-2xl shadow-xl bg-white border border-slate-100 max-w-md">
                    <div className="w-16 h-16 mx-auto mb-4 bg-red-100 rounded-full flex items-center justify-center">
                        <svg className="w-8 h-8 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z"></path>
                        </svg>
                    </div>
                    <h3 className="text-xl font-semibold mb-2 text-slate-800">Accès Refusé</h3>
                    <p className="text-slate-600">Vous n'êtes pas autorisé à consulter cette page.</p>
                </div>
            </div>
        );
    }

    if (loading) return (
        <div className="min-h-screen flex items-center justify-center p-4 bg-slate-50">
            <div className="flex flex-col items-center p-8 rounded-2xl shadow-xl bg-white border border-slate-100">
                <div className="animate-spin rounded-full h-12 w-12 border-2 border-slate-200 border-t-blue-600 mb-4"></div>
                <p className="text-lg font-medium text-slate-700">Chargement...</p>
            </div>
        </div>
    );

    if (error) return (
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

    return (
        <div className="min-h-screen bg-slate-50 p-6">
            <div className="max-w-7xl mx-auto space-y-6">
                {/* Header */}
                <div className="text-center mb-8">
                    <h1 className="text-3xl font-bold text-slate-800 mb-2">Gestion des Directions</h1>
                    <p className="text-slate-600">Gérez et organisez vos directions</p>
                </div>

                {/* Filtres */}
                <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
                    <div className="flex items-center gap-4">
                        <div className="flex-1">
                            <input
                                type="text"
                                name="nom"
                                placeholder="Rechercher par nom de direction..."
                                value={filters.nom}
                                onChange={handleFilterChange}
                                className="w-full px-4 py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors text-sm"
                            />
                        </div>
                        <button 
                            onClick={applyFilters} 
                            className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg transition-colors flex items-center gap-2"
                        >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"></path>
                            </svg>
                            Rechercher
                        </button>
                    </div>
                </div>

                {/* Formulaire */}
                <div className="bg-white rounded-xl shadow-sm border border-slate-200">
                    <div className="p-6 border-b border-slate-200">
                        <div className="flex items-center justify-between">
                            <h2 className="text-lg font-semibold text-slate-800">
                                {showForm ? (editingDirection ? 'Modifier la Direction' : 'Nouvelle Direction') : 'Actions'}
                            </h2>
                            {(hasPermission('direction:create') || hasPermission('direction:update')) && (
                                <button
                                    onClick={() => {
                                        setShowForm(!showForm);
                                        setEditingDirection(null);
                                        setFormData({ nom: '' });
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
                            )}
                        </div>
                    </div>

                    {showForm && (
                        <div className="p-6 bg-slate-50">
                            <form onSubmit={handleFormSubmit} className="max-w-md">
                                <div className="mb-4">
                                    <label htmlFor="formNom" className="block text-sm font-medium mb-2 text-slate-700">
                                        Nom de la Direction
                                    </label>
                                    <input 
                                        type="text" 
                                        name="nom" 
                                        id="formNom" 
                                        value={formData.nom} 
                                        onChange={handleFormChange} 
                                        required 
                                        className="w-full px-4 py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                                        placeholder="Entrez le nom de la direction..."
                                    />
                                </div>
                                <div className="flex gap-3">
                                    <button 
                                        type="submit" 
                                        className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg transition-colors flex items-center gap-2 disabled:opacity-50" 
                                        disabled={loading}
                                    >
                                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"></path>
                                        </svg>
                                        {editingDirection ? 'Mettre à jour' : 'Créer'}
                                    </button>
                                </div>
                            </form>
                        </div>
                    )}
                </div>

                {/* Actions en masse */}
                {hasPermission('direction:delete') && selectedDirections.length > 0 && (
                    <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4">
                        <button
                            onClick={handleBulkDelete}
                            disabled={loading}
                            className="px-4 py-2 bg-red-600 hover:bg-red-700 disabled:bg-red-300 text-white font-medium rounded-lg transition-colors flex items-center gap-2"
                        >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path>
                            </svg>
                            Supprimer ({selectedDirections.length})
                        </button>
                    </div>
                )}

                {/* Tableau */}
                <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
                    {directions.length === 0 ? (
                        <div className="text-center py-16">
                            <div className="w-16 h-16 mx-auto mb-4 bg-slate-100 rounded-full flex items-center justify-center">
                                <svg className="w-8 h-8 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10"></path>
                                </svg>
                            </div>
                            <p className="text-slate-500">Aucune direction trouvée</p>
                        </div>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="min-w-full divide-y divide-slate-200">
                                <thead className="bg-dark-azure-900 text-white font-bold">
                                    <tr>
                                        <th className="w-12 px-6 py-3">
                                            <input
                                                type="checkbox"
                                                onChange={handleSelectAll}
                                                checked={selectedDirections.length === directions.length && directions.length > 0}
                                                className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-slate-300 rounded"
                                            />
                                        </th>
                                        <th className="px-6 py-3 text-left text-xs uppercase tracking-wider">ID</th>
                                        <th className="px-6 py-3 text-left text-xs uppercase tracking-wider">Nom</th>
                                        <th className="px-6 py-3 text-left text-xs uppercase tracking-wider">Directeurs</th>
                                        <th className="px-6 py-3 text-left text-xs uppercase tracking-wider">Collaborateurs</th>
                                        <th className="px-6 py-3 text-left text-xs uppercase tracking-wider">Missions</th>
                                        <th className="px-6 py-3 text-left text-xs uppercase tracking-wider">Budget Alloué</th>
                                        <th className="px-6 py-3 text-left text-xs uppercase tracking-wider">Budget Consommé</th>
                                        <th className="px-6 py-3 text-left text-xs uppercase tracking-wider">Budget Restant</th>
                                        <th className="px-6 py-3 text-left text-xs uppercase tracking-wider">Créé le</th>
                                        <th className="px-6 py-3 text-left text-xs uppercase tracking-wider">Actions</th>
                                    </tr>
                                </thead>
                                <tbody className="bg-white divide-y divide-slate-200">
                                    {directions.map((direction) => (
                                        <tr key={direction.id} className="hover:bg-slate-50 transition-colors">
                                            <td className="px-6 py-4">
                                                <input
                                                    type="checkbox"
                                                    checked={selectedDirections.includes(direction.id)}
                                                    onChange={() => handleSelectDirection(direction.id)}
                                                    className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-slate-300 rounded"
                                                />
                                            </td>
                                            <td className="px-6 py-4 text-sm text-slate-500">{direction.id}</td>
                                            <td className="px-6 py-4 text-sm font-medium text-slate-900">{direction.nom}</td>
                                            <td className="px-6 py-4">
                                                <span className="inline-flex px-2 py-1 text-xs font-medium bg-blue-100 text-blue-800 rounded-full">
                                                    {direction.nombre_directeurs || 0}
                                                </span>
                                            </td>
                                            <td className="px-6 py-4">
                                                <span className="inline-flex px-2 py-1 text-xs font-medium bg-emerald-100 text-emerald-800 rounded-full">
                                                    {direction.nombre_collaborateurs || 0}
                                                </span>
                                            </td>
                                            <td className="px-6 py-4">
                                                <span className="inline-flex px-2 py-1 text-xs font-medium bg-purple-100 text-purple-800 rounded-full">
                                                    {direction.nombre_missions || 0}
                                                </span>
                                            </td>
                                            <td className="px-6 py-4 text-sm text-slate-900 font-medium">
                                                {formatAmount(direction.budget_total_alloue)} DH
                                            </td>
                                            <td className="px-6 py-4 text-sm text-slate-900 font-medium">
                                                {formatAmount(direction.budget_total_consomme)} DH
                                            </td>
                                            <td className="px-6 py-4 text-sm font-bold">
                                                <span className={direction.budget_restant && parseFloat(direction.budget_restant) < 0 ? 'text-red-600' : 'text-emerald-600'}>
                                                    {formatAmount(direction.budget_restant)} DH
                                                </span>
                                            </td>
                                            <td className="px-6 py-4 text-sm text-slate-500">
                                                {direction.created_at ? new Date(direction.created_at).toLocaleDateString('fr-FR') : '-'}
                                            </td>
                                            <td className="px-6 py-4">
                                                <div className="flex items-center gap-2">
                                                    {hasPermission('direction:update') && (
                                                        <button 
                                                            onClick={() => handleEditClick(direction)} 
                                                            className="p-2 text-blue-600 hover:text-blue-900 hover:bg-blue-50 rounded-lg transition-colors"
                                                            title="Modifier"
                                                        >
                                                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"></path>
                                                            </svg>
                                                        </button>
                                                    )}
                                                    {hasPermission('direction:delete') && (
                                                        <button 
                                                            onClick={() => handleDelete(direction.id)} 
                                                            className="p-2 text-red-600 hover:text-red-900 hover:bg-red-50 rounded-lg transition-colors"
                                                            title="Supprimer"
                                                        >
                                                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path>
                                                            </svg>
                                                        </button>
                                                    )}
                                                    {!(hasPermission('direction:update') || hasPermission('direction:delete')) && (
                                                        <span className="text-slate-400 text-xs">Aucune action</span>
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

                {/* Pagination */}
                {totalPages > 1 && (
                    <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-4">
                                <button
                                    onClick={() => setPage(prev => Math.max(prev - 1, 1))}
                                    disabled={page === 1 || loading}
                                    className="px-4 py-2 border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center gap-2"
                                >
                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 19l-7-7 7-7"></path>
                                    </svg>
                                    Précédent
                                </button>
                                <span className="text-sm text-slate-600">
                                    Page {page} sur {totalPages} • {totalItems} éléments
                                </span>
                                <button
                                    onClick={() => setPage(prev => Math.min(prev + 1, totalPages))}
                                    disabled={page === totalPages || loading}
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
        </div>
    );
};

export default DirectionsPage;