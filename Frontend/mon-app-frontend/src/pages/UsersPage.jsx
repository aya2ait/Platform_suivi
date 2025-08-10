// src/pages/UsersPage.jsx
import React, { useState, useEffect, useCallback } from 'react';
import { axiosInstance, useAuth } from '../contexts/AuthContext';

const UsersPage = () => {
    const { hasPermission } = useAuth();
    const [users, setUsers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [page, setPage] = useState(1);
    const [size, setSize] = useState(10);
    const [totalItems, setTotalItems] = useState(0);
    const [totalPages, setTotalPages] = useState(0);
    const [filters, setFilters] = useState({ login: '', role: '' });
    const [showForm, setShowForm] = useState(false);
    const [editingUser, setEditingUser] = useState(null);

    const [formData, setFormData] = useState({
        login: '',
        motDePasse: '',
        role: ''
    });

    const loadUsers = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            if (!hasPermission('user:read')) {
                throw new Error("Vous n'avez pas la permission de consulter les utilisateurs.");
            }

            const params = new URLSearchParams({
                page: page.toString(),
                size: size.toString(),
            });

            if (filters.login) params.append('login', filters.login);
            if (filters.role) params.append('role', filters.role);

            const response = await axiosInstance.get(`/admin/users?${params.toString()}`);
            const data = response.data;
            setUsers(data.items);
            setTotalItems(data.total);
            setTotalPages(data.pages);
        } catch (err) {
            console.error("Erreur lors du chargement des utilisateurs:", err.response?.data || err.message);
            setError(err.response?.data?.detail || err.message || 'Erreur lors du chargement des utilisateurs');
        } finally {
            setLoading(false);
        }
    }, [page, size, filters, hasPermission]);

    useEffect(() => {
        loadUsers();
    }, [loadUsers]);

    const handleFilterChange = (e) => {
        const { name, value } = e.target;
        setFilters(prevFilters => ({ ...prevFilters, [name]: value }));
    };

    const applyFilters = () => {
        setPage(1);
    };

    const handleFormChange = (e) => {
        const { name, value } = e.target;
        setFormData(prevData => ({ ...prevData, [name]: value }));
    };

    const handleFormSubmit = async (e) => {
        e.preventDefault();
        setError(null);
        setLoading(true);
        try {
            if (editingUser) {
                if (!hasPermission('user:update')) {
                    throw new Error('Vous n\'avez pas la permission de modifier un utilisateur.');
                }
                const dataToUpdate = { login: formData.login, role: formData.role };
                if (formData.motDePasse) {
                    dataToUpdate.motDePasse = formData.motDePasse;
                }

                await axiosInstance.put(`/admin/users/${editingUser.id}`, dataToUpdate);
                alert('Utilisateur mis à jour avec succès !');
            } else {
                if (!hasPermission('user:create')) {
                    throw new Error('Vous n\'avez pas la permission de créer un utilisateur.');
                }
                await axiosInstance.post('/admin/users', formData);
                alert('Utilisateur créé avec succès !');
            }
            setShowForm(false);
            setEditingUser(null);
            setFormData({ login: '', motDePasse: '', role: '' });
            loadUsers();
        } catch (err) {
            console.error("Erreur soumission formulaire:", err.response?.data || err.message);

            let errorMessage = 'Erreur lors de la soumission du formulaire.';

            if (err.response?.data) {
                if (typeof err.response.data === 'string') {
                    errorMessage = err.response.data;
                } else if (err.response.data.detail) {
                    if (typeof err.response.data.detail === 'string') {
                        errorMessage = err.response.data.detail;
                    } else if (Array.isArray(err.response.data.detail)) {
                        errorMessage = err.response.data.detail.map(error =>
                            typeof error === 'string' ? error : error.msg || JSON.stringify(error)
                        ).join(', ');
                    } else {
                        errorMessage = err.response.data.detail.msg || JSON.stringify(err.response.data.detail);
                    }
                } else if (err.response.data.message) {
                    errorMessage = err.response.data.message;
                }
            } else if (err.message) {
                errorMessage = err.message;
            }

            setError(errorMessage);
        } finally {
            setLoading(false);
        }
    };

    const handleEditClick = (user) => {
        if (!hasPermission('user:update')) {
            alert('Vous n\'avez pas la permission de modifier un utilisateur.');
            return;
        }
        setEditingUser(user);
        setFormData({ login: user.login, motDePasse: '', role: user.role });
        setShowForm(true);
    };

    const handleDelete = async (id) => {
        if (!hasPermission('user:delete')) {
            alert('Vous n\'avez pas la permission de supprimer un utilisateur.');
            return;
        }
        if (window.confirm('Êtes-vous sûr de vouloir supprimer cet utilisateur ? Cette action est irréversible.')) {
            setLoading(true);
            setError(null);
            try {
                await axiosInstance.delete(`/admin/users/${id}`);
                alert('Utilisateur supprimé avec succès !');
                loadUsers();
            } catch (err) {
                console.error("Erreur suppression utilisateur:", err.response?.data || err.message);
                setError(err.response?.data?.detail || err.message || 'Erreur lors de la suppression.');
            } finally {
                setLoading(false);
            }
        }
    };

    const getRoleBadgeColor = (role) => {
        switch (role?.toLowerCase()) {
            case 'admin':
                return 'bg-red-100 text-red-800';
            case 'directeur':
                return 'bg-purple-100 text-purple-800';
            case 'controleur':
                return 'bg-blue-100 text-blue-800';
            case 'collaborateur':
                return 'bg-emerald-100 text-emerald-800';
            default:
                return 'bg-slate-100 text-slate-800';
        }
    };

    // Affiche un message d'erreur spécifique si la permission de lecture est manquante
    if (error && error.includes("Vous n'avez pas la permission de consulter les utilisateurs.")) {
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
                    <h1 className="text-3xl font-bold text-slate-800 mb-2">Gestion des Utilisateurs</h1>
                    <p className="text-slate-600">Gérez les utilisateurs et leurs permissions</p>
                </div>

                {/* Filtres */}
                <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
                        <div>
                            <label htmlFor="filterLogin" className="block text-sm font-medium mb-2 text-slate-700">Login</label>
                            <input
                                type="text"
                                name="login"
                                id="filterLogin"
                                placeholder="Rechercher par login..."
                                value={filters.login}
                                onChange={handleFilterChange}
                                className="w-full px-4 py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors text-sm"
                            />
                        </div>
                        <div>
                            <label htmlFor="filterRole" className="block text-sm font-medium mb-2 text-slate-700">Rôle</label>
                            <select
                                name="role"
                                id="filterRole"
                                value={filters.role}
                                onChange={handleFilterChange}
                                className="w-full px-4 py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors text-sm"
                            >
                                <option value="">Tous les rôles</option>
                                <option value="admin">ADMIN</option>
                                <option value="directeur">DIRECTEUR</option>
                                <option value="controleur">CONTRÔLEUR</option>
                                <option value="collaborateur">COLLABORATEUR</option>
                            </select>
                        </div>
                        <div>
                            <button 
                                onClick={applyFilters} 
                                className="w-full px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg transition-colors flex items-center justify-center gap-2"
                            >
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"></path>
                                </svg>
                                Rechercher
                            </button>
                        </div>
                    </div>
                </div>

                {/* Formulaire */}
                <div className="bg-white rounded-xl shadow-sm border border-slate-200">
                    <div className="p-6 border-b border-slate-200">
                        <div className="flex items-center justify-between">
                            <h2 className="text-lg font-semibold text-slate-800">
                                {showForm ? (editingUser ? 'Modifier l\'Utilisateur' : 'Nouvel Utilisateur') : 'Actions'}
                            </h2>
                            {(hasPermission('user:create') || hasPermission('user:update')) && (
                                <button
                                    onClick={() => {
                                        setShowForm(!showForm);
                                        setEditingUser(null);
                                        setFormData({ login: '', motDePasse: '', role: '' });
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
                            <form onSubmit={handleFormSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div>
                                    <label htmlFor="login" className="block text-sm font-medium mb-2 text-slate-700">Login</label>
                                    <input 
                                        type="text" 
                                        name="login" 
                                        id="login" 
                                        value={formData.login} 
                                        onChange={handleFormChange} 
                                        required 
                                        className="w-full px-4 py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                                        placeholder="Entrez le login..."
                                    />
                                </div>
                                <div>
                                    <label htmlFor="motDePasse" className="block text-sm font-medium mb-2 text-slate-700">Mot de passe</label>
                                    <input 
                                        type="password" 
                                        name="motDePasse" 
                                        id="motDePasse" 
                                        value={formData.motDePasse} 
                                        onChange={handleFormChange} 
                                        required={!editingUser} 
                                        className="w-full px-4 py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                                        placeholder={editingUser ? "Laisser vide pour ne pas changer" : "Entrez le mot de passe..."}
                                    />
                                    {editingUser && (
                                        <p className="text-xs text-slate-500 mt-1">Laissez vide pour ne pas changer le mot de passe</p>
                                    )}
                                </div>
                                <div>
                                    <label htmlFor="role" className="block text-sm font-medium mb-2 text-slate-700">Rôle</label>
                                    <select 
                                        name="role" 
                                        id="role" 
                                        value={formData.role} 
                                        onChange={handleFormChange} 
                                        required
                                        className="w-full px-4 py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                                    >
                                        <option value="">Sélectionner un rôle</option>
                                        <option value="admin">ADMIN</option>
                                        <option value="directeur">DIRECTEUR</option>
                                        <option value="controleur">CONTRÔLEUR</option>
                                        <option value="collaborateur">COLLABORATEUR</option>
                                    </select>
                                </div>

                                <div className="md:col-span-2 flex gap-3 pt-4">
                                    <button 
                                        type="submit" 
                                        className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg transition-colors flex items-center gap-2 disabled:opacity-50" 
                                        disabled={loading}
                                    >
                                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"></path>
                                        </svg>
                                        {editingUser ? 'Mettre à jour' : 'Créer'}
                                    </button>
                                </div>
                            </form>
                        </div>
                    )}
                </div>

                {/* Tableau */}
                <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
                    {users.length === 0 ? (
                        <div className="text-center py-16">
                            <div className="w-16 h-16 mx-auto mb-4 bg-slate-100 rounded-full flex items-center justify-center">
                                <svg className="w-8 h-8 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197m13.5-9a2.5 2.5 0 11-5 0 2.5 2.5 0 015 0z"></path>
                                </svg>
                            </div>
                            <p className="text-slate-500">Aucun utilisateur trouvé</p>
                        </div>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="min-w-full divide-y divide-slate-200">
                                <thead className="bg-dark-azure-900 text-white font-bold">
                                    <tr>
                                        <th className="px-6 py-3 text-left text-xs uppercase tracking-wider">ID</th>
                                        <th className="px-6 py-3 text-left text-xs uppercase tracking-wider">Login</th>
                                        <th className="px-6 py-3 text-left text-xs uppercase tracking-wider">Rôle</th>
                                        <th className="px-6 py-3 text-left text-xs uppercase tracking-wider">Actions</th>
                                    </tr>
                                </thead>
                                <tbody className="bg-white divide-y divide-slate-200">
                                    {users.map((user) => (
                                        <tr key={user.id} className="hover:bg-slate-50 transition-colors">
                                            <td className="px-6 py-4 text-sm text-slate-500">{user.id}</td>
                                            <td className="px-6 py-4 text-sm font-medium text-slate-900">{user.login}</td>
                                            <td className="px-6 py-4">
                                                <span className={`inline-flex px-2 py-1 text-xs font-medium rounded-full ${getRoleBadgeColor(user.role)}`}>
                                                    {user.role?.toUpperCase()}
                                                </span>
                                            </td>
                                            <td className="px-6 py-4">
                                                <div className="flex items-center gap-2">
                                                    {hasPermission('user:update') && (
                                                        <button 
                                                            onClick={() => handleEditClick(user)} 
                                                            className="p-2 text-blue-600 hover:text-blue-900 hover:bg-blue-50 rounded-lg transition-colors"
                                                            title="Modifier"
                                                        >
                                                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"></path>
                                                            </svg>
                                                        </button>
                                                    )}
                                                    {hasPermission('user:delete') && (
                                                        <button 
                                                            onClick={() => handleDelete(user.id)} 
                                                            className="p-2 text-red-600 hover:text-red-900 hover:bg-red-50 rounded-lg transition-colors"
                                                            title="Supprimer"
                                                        >
                                                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path>
                                                            </svg>
                                                        </button>
                                                    )}
                                                    {!(hasPermission('user:update') || hasPermission('user:delete')) && (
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

export default UsersPage;