// src/pages/DirecteursPage.jsx
import React, { useState, useEffect, useCallback } from 'react';
import { axiosInstance, useAuth } from '../contexts/AuthContext';

const DirecteursPage = () => {
    const { hasPermission } = useAuth();
    const [directeurs, setDirecteurs] = useState([]);
    const [directions, setDirections] = useState([]);
    const [utilisateurs, setUtilisateurs] = useState([]); // Pour la liste des utilisateurs existants
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [page, setPage] = useState(1);
    const [size, setSize] = useState(10);
    const [totalItems, setTotalItems] = useState(0);
    const [totalPages, setTotalPages] = useState(0);
    const [filters, setFilters] = useState({ nom: '', prenom: '', direction_id: '' });
    const [showForm, setShowForm] = useState(false);
    const [editingDirecteur, setEditingDirecteur] = useState(null);
    const [submitting, setSubmitting] = useState(false);
    const [createNewUser, setCreateNewUser] = useState(true); // Toggle pour créer un nouvel utilisateur ou utiliser un existant

    const [formData, setFormData] = useState({
        nom: '',
        prenom: '',
        direction_id: '',
        // Pour utiliser un utilisateur existant
        utilisateur_id: '',
        // Pour créer un nouvel utilisateur
        login: '',
        motDePasse: ''
    });

    // Charger la liste des directions
    const loadDirectionsList = useCallback(async () => {
        try {
            if (!hasPermission('direction:read')) {
                console.warn("Permission manquante pour charger la liste des directions (direction:read)");
                return;
            }
            const response = await axiosInstance.get('/admin/directions?skip=0&limit=1000');
            setDirections(response.data.items);
        } catch (err) {
            console.error("Erreur lors du chargement des directions pour le select:", err.response?.data || err.message);
        }
    }, [hasPermission]);

    // Charger la liste des utilisateurs existants
    const loadUtilisateursList = useCallback(async () => {
        try {
            if (!hasPermission('user:read')) {
                console.warn("Permission manquante pour charger la liste des utilisateurs (user:read)");
                return;
            }
            const response = await axiosInstance.get('/admin/users?skip=0&limit=1000');
            setUtilisateurs(response.data.items || response.data);
        } catch (err) {
            console.error("Erreur lors du chargement des utilisateurs:", err.response?.data || err.message);
        }
    }, [hasPermission]);

    const loadDirecteurs = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            if (!hasPermission('directeur:read')) {
                throw new Error("Vous n'avez pas la permission de consulter les directeurs.");
            }

            const params = new URLSearchParams({
                skip: ((page - 1) * size).toString(),
                limit: size.toString(),
            });

            if (filters.nom) params.append('nom', filters.nom);
            if (filters.prenom) params.append('prenom', filters.prenom);
            if (filters.direction_id) params.append('direction_id', filters.direction_id);

            const response = await axiosInstance.get(`/admin/directeurs?${params.toString()}`);
            const data = response.data;
            setDirecteurs(data.items);
            setTotalItems(data.total);
            setTotalPages(data.pages);
        } catch (err) {
            console.error("Erreur lors du chargement des directeurs:", err.response?.data || err.message);
            setError(err.response?.data?.detail || err.message || 'Erreur lors du chargement des directeurs');
        } finally {
            setLoading(false);
        }
    }, [page, size, filters, hasPermission]);

    useEffect(() => {
        loadDirecteurs();
        loadDirectionsList();
        loadUtilisateursList();
    }, [loadDirecteurs, loadDirectionsList, loadUtilisateursList]);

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
        setSubmitting(true);
        try {
            let dataToSend = {};
            let endpoint = '';

            if (editingDirecteur) {
                // Mode modification
                if (!hasPermission('directeur:update')) {
                    throw new Error('Vous n\'avez pas la permission de modifier un directeur.');
                }
                dataToSend = {
                    nom: formData.nom,
                    prenom: formData.prenom,
                    direction_id: formData.direction_id ? parseInt(formData.direction_id) : null
                };
                endpoint = `/admin/directeurs/${editingDirecteur.id}`;
                await axiosInstance.put(endpoint, dataToSend);
                alert('Directeur mis à jour avec succès !');
            } else {
                // Mode création
                if (!hasPermission('directeur:create')) {
                    throw new Error('Vous n\'avez pas la permission de créer un directeur.');
                }

                if (createNewUser) {
                    // Créer un directeur avec un nouvel utilisateur
                    dataToSend = {
                        login: formData.login,
                        motDePasse: formData.motDePasse,
                        nom: formData.nom,
                        prenom: formData.prenom,
                        direction_id: formData.direction_id ? parseInt(formData.direction_id) : null
                    };
                    endpoint = '/admin/directeurs/with-user';
                } else {
                    // Créer un directeur avec un utilisateur existant
                    dataToSend = {
                        utilisateur_id: parseInt(formData.utilisateur_id),
                        nom: formData.nom,
                        prenom: formData.prenom,
                        direction_id: formData.direction_id ? parseInt(formData.direction_id) : null
                    };
                    endpoint = '/admin/directeurs';
                }

                await axiosInstance.post(endpoint, dataToSend);
                alert('Directeur créé avec succès !');
            }

            setShowForm(false);
            setEditingDirecteur(null);
            resetForm();
            loadDirecteurs();
        } catch (err) {
            console.error("Erreur soumission formulaire:", err.response?.data || err.message);
            setError(err.response?.data?.detail || err.message || 'Erreur lors de la soumission du formulaire.');
        } finally {
            setSubmitting(false);
        }
    };

    const resetForm = () => {
        setFormData({
            nom: '',
            prenom: '',
            direction_id: '',
            utilisateur_id: '',
            login: '',
            motDePasse: ''
        });
        setCreateNewUser(true);
    };

    const handleEditClick = (directeur) => {
        if (!hasPermission('directeur:update')) {
            alert('Vous n\'avez pas la permission de modifier un directeur.');
            return;
        }
        setEditingDirecteur(directeur);
        setFormData({
            nom: directeur.nom,
            prenom: directeur.prenom,
            direction_id: directeur.direction_id || '',
            utilisateur_id: '',
            login: '',
            motDePasse: ''
        });
        setShowForm(true);
    };

    const handleDelete = async (id) => {
        if (!hasPermission('directeur:delete')) {
            alert('Vous n\'avez pas la permission de supprimer un directeur.');
            return;
        }
        if (window.confirm('Êtes-vous sûr de vouloir supprimer ce directeur ?')) {
            setLoading(true);
            setError(null);
            try {
                await axiosInstance.delete(`/admin/directeurs/${id}`);
                alert('Directeur supprimé avec succès !');
                loadDirecteurs();
            } catch (err) {
                console.error("Erreur suppression directeur:", err.response?.data || err.message);
                setError(err.response?.data?.detail || err.message || 'Erreur lors de la suppression.');
            } finally {
                setLoading(false);
            }
        }
    };

    const handleCloseForm = () => {
        setShowForm(false);
        setEditingDirecteur(null);
        resetForm();
        setError(null);
    };

    // Affiche un message d'erreur spécifique si la permission de lecture est manquante
    if (error && error.includes("Vous n'avez pas la permission de consulter les directeurs.")) {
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
                    <h1 className="text-3xl font-bold text-slate-800 mb-2">Gestion des Directeurs</h1>
                    <p className="text-slate-600">Gérez les directeurs et leurs directions</p>
                </div>

                {/* Filtres */}
                <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
                        <div>
                            <label htmlFor="filterNom" className="block text-sm font-medium mb-2 text-slate-700">Nom</label>
                            <input
                                type="text"
                                name="nom"
                                id="filterNom"
                                placeholder="Rechercher par nom..."
                                value={filters.nom}
                                onChange={handleFilterChange}
                                className="w-full px-4 py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors text-sm"
                            />
                        </div>
                        <div>
                            <label htmlFor="filterPrenom" className="block text-sm font-medium mb-2 text-slate-700">Prénom</label>
                            <input
                                type="text"
                                name="prenom"
                                id="filterPrenom"
                                placeholder="Rechercher par prénom..."
                                value={filters.prenom}
                                onChange={handleFilterChange}
                                className="w-full px-4 py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors text-sm"
                            />
                        </div>
                        <div>
                            <label htmlFor="filterDirection" className="block text-sm font-medium mb-2 text-slate-700">Direction</label>
                            <select
                                name="direction_id"
                                id="filterDirection"
                                value={filters.direction_id}
                                onChange={handleFilterChange}
                                className="w-full px-4 py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors text-sm"
                            >
                                <option value="">Toutes les directions</option>
                                {directions.map(dir => (
                                    <option key={dir.id} value={dir.id}>{dir.nom}</option>
                                ))}
                            </select>
                        </div>
                        <div>
                            <button 
                                onClick={applyFilters} 
                                disabled={loading}
                                className="w-full px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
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
                                {showForm ? (editingDirecteur ? 'Modifier le Directeur' : 'Nouveau Directeur') : 'Actions'}
                            </h2>
                            {(hasPermission('directeur:create') || hasPermission('directeur:update')) && (
                                <button
                                    onClick={() => {
                                        setShowForm(!showForm);
                                        setEditingDirecteur(null);
                                        resetForm();
                                        setError(null);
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
                            {/* Toggle pour créer un nouvel utilisateur ou utiliser un existant (seulement en mode création) */}
                            {!editingDirecteur && (
                                <div className="mb-6 p-4 bg-white rounded-lg border border-slate-200">
                                    <h3 className="text-sm font-medium text-slate-700 mb-3">Type d'utilisateur</h3>
                                    <div className="flex gap-4">
                                        <label className="flex items-center space-x-2 cursor-pointer">
                                            <input
                                                type="radio"
                                                name="userType"
                                                checked={createNewUser}
                                                onChange={() => setCreateNewUser(true)}
                                                className="text-blue-600 focus:ring-blue-500"
                                            />
                                            <span className="text-sm text-slate-700">Créer un nouvel utilisateur</span>
                                        </label>
                                        <label className="flex items-center space-x-2 cursor-pointer">
                                            <input
                                                type="radio"
                                                name="userType"
                                                checked={!createNewUser}
                                                onChange={() => setCreateNewUser(false)}
                                                className="text-blue-600 focus:ring-blue-500"
                                            />
                                            <span className="text-sm text-slate-700">Utiliser un utilisateur existant</span>
                                        </label>
                                    </div>
                                </div>
                            )}

                            <form onSubmit={handleFormSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div>
                                    <label htmlFor="nom" className="block text-sm font-medium mb-2 text-slate-700">Nom *</label>
                                    <input 
                                        type="text" 
                                        name="nom" 
                                        id="nom" 
                                        value={formData.nom} 
                                        onChange={handleFormChange} 
                                        required 
                                        disabled={submitting}
                                        className="w-full px-4 py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors disabled:opacity-50"
                                        placeholder="Entrez le nom..."
                                    />
                                </div>
                                <div>
                                    <label htmlFor="prenom" className="block text-sm font-medium mb-2 text-slate-700">Prénom *</label>
                                    <input 
                                        type="text" 
                                        name="prenom" 
                                        id="prenom" 
                                        value={formData.prenom} 
                                        onChange={handleFormChange} 
                                        required 
                                        disabled={submitting}
                                        className="w-full px-4 py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors disabled:opacity-50"
                                        placeholder="Entrez le prénom..."
                                    />
                                </div>
                                
                                <div>
                                    <label htmlFor="direction_id" className="block text-sm font-medium mb-2 text-slate-700">Direction *</label>
                                    <select 
                                        name="direction_id" 
                                        id="direction_id" 
                                        value={formData.direction_id} 
                                        onChange={handleFormChange} 
                                        required 
                                        disabled={submitting}
                                        className="w-full px-4 py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors disabled:opacity-50"
                                    >
                                        <option value="">Sélectionner une direction</option>
                                        {directions.map(dir => (
                                            <option key={dir.id} value={dir.id}>{dir.nom}</option>
                                        ))}
                                    </select>
                                </div>

                                {/* Champs spécifiques selon le mode */}
                                {!editingDirecteur && (
                                    <>
                                        {createNewUser ? (
                                            // Champs pour créer un nouvel utilisateur
                                            <>
                                                <div>
                                                    <label htmlFor="login" className="block text-sm font-medium mb-2 text-slate-700">Login *</label>
                                                    <input 
                                                        type="text" 
                                                        name="login" 
                                                        id="login" 
                                                        value={formData.login} 
                                                        onChange={handleFormChange} 
                                                        required 
                                                        disabled={submitting}
                                                        className="w-full px-4 py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors disabled:opacity-50"
                                                        placeholder="Entrez le login..."
                                                    />
                                                </div>
                                                <div>
                                                    <label htmlFor="motDePasse" className="block text-sm font-medium mb-2 text-slate-700">Mot de passe *</label>
                                                    <input 
                                                        type="password" 
                                                        name="motDePasse" 
                                                        id="motDePasse" 
                                                        value={formData.motDePasse} 
                                                        onChange={handleFormChange} 
                                                        required 
                                                        disabled={submitting}
                                                        className="w-full px-4 py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors disabled:opacity-50"
                                                        placeholder="Entrez le mot de passe..."
                                                    />
                                                </div>
                                            </>
                                        ) : (
                                            // Champ pour sélectionner un utilisateur existant
                                            <div>
                                                <label htmlFor="utilisateur_id" className="block text-sm font-medium mb-2 text-slate-700">Utilisateur existant *</label>
                                                <select 
                                                    name="utilisateur_id" 
                                                    id="utilisateur_id" 
                                                    value={formData.utilisateur_id} 
                                                    onChange={handleFormChange} 
                                                    required 
                                                    disabled={submitting}
                                                    className="w-full px-4 py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors disabled:opacity-50"
                                                >
                                                    <option value="">Sélectionner un utilisateur</option>
                                                    {utilisateurs.map(user => (
                                                        <option key={user.id} value={user.id}>
                                                            {user.login} ({user.nom} {user.prenom})
                                                        </option>
                                                    ))}
                                                </select>
                                            </div>
                                        )}
                                    </>
                                )}

                                <div className="md:col-span-2 flex gap-3 pt-4">
                                    <button 
                                        type="submit" 
                                        disabled={submitting}
                                        className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg transition-colors flex items-center gap-2 disabled:opacity-50"
                                    >
                                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"></path>
                                        </svg>
                                        {submitting ? 'Enregistrement...' : (editingDirecteur ? 'Mettre à jour' : 'Créer')}
                                    </button>
                                </div>
                            </form>
                        </div>
                    )}
                </div>

                {/* Tableau */}
                <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
                    {directeurs.length === 0 ? (
                        <div className="text-center py-16">
                            <div className="w-16 h-16 mx-auto mb-4 bg-slate-100 rounded-full flex items-center justify-center">
                                <svg className="w-8 h-8 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"></path>
                                </svg>
                            </div>
                            <p className="text-slate-500">Aucun directeur trouvé</p>
                        </div>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="min-w-full divide-y divide-slate-200">
                                <thead className="bg-dark-azure-900 text-white font-bold">
                                    <tr>
                                        <th className="px-6 py-3 text-left text-xs uppercase tracking-wider">ID</th>
                                        <th className="px-6 py-3 text-left text-xs uppercase tracking-wider">Nom</th>
                                        <th className="px-6 py-3 text-left text-xs uppercase tracking-wider">Prénom</th>
                                        <th className="px-6 py-3 text-left text-xs uppercase tracking-wider">Direction</th>
                                        <th className="px-6 py-3 text-left text-xs uppercase tracking-wider">Login</th>
                                        <th className="px-6 py-3 text-left text-xs uppercase tracking-wider">Rôle</th>
                                        <th className="px-6 py-3 text-left text-xs uppercase tracking-wider">Missions</th>
                                        <th className="px-6 py-3 text-left text-xs uppercase tracking-wider">Date création</th>
                                        <th className="px-6 py-3 text-left text-xs uppercase tracking-wider">Actions</th>
                                    </tr>
                                </thead>
                                <tbody className="bg-white divide-y divide-slate-200">
                                    {directeurs.map((directeur) => (
                                        <tr key={directeur.id} className="hover:bg-slate-50 transition-colors">
                                            <td className="px-6 py-4 text-sm text-slate-500">{directeur.id}</td>
                                            <td className="px-6 py-4 text-sm font-medium text-slate-900">{directeur.nom}</td>
                                            <td className="px-6 py-4 text-sm font-medium text-slate-900">{directeur.prenom}</td>
                                            <td className="px-6 py-4 text-sm text-slate-500">{directeur.direction_nom || 'N/A'}</td>
                                            <td className="px-6 py-4 text-sm text-slate-500">{directeur.utilisateur_login || 'N/A'}</td>
                                            <td className="px-6 py-4">
                                                <span className="inline-flex px-2 py-1 text-xs font-medium rounded-full bg-purple-100 text-purple-800">
                                                    {directeur.utilisateur_role || 'N/A'}
                                                </span>
                                            </td>
                                            <td className="px-6 py-4">
                                                <span className="inline-flex px-2 py-1 text-xs font-medium rounded-full bg-green-100 text-green-800">
                                                    {directeur.nombre_missions || 0}
                                                </span>
                                            </td>
                                            <td className="px-6 py-4 text-sm text-slate-500">
                                                {directeur.created_at ? new Date(directeur.created_at).toLocaleDateString('fr-FR') : 'N/A'}
                                            </td>
                                            <td className="px-6 py-4">
                                                <div className="flex items-center gap-2">
                                                    {hasPermission('directeur:update') && (
                                                        <button 
                                                            onClick={() => handleEditClick(directeur)} 
                                                            disabled={loading}
                                                            className="p-2 text-blue-600 hover:text-blue-900 hover:bg-blue-50 rounded-lg transition-colors disabled:opacity-50"
                                                            title="Modifier"
                                                        >
                                                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"></path>
                                                            </svg>
                                                        </button>
                                                    )}
                                                    {hasPermission('directeur:delete') && (
                                                        <button 
                                                            onClick={() => handleDelete(directeur.id)} 
                                                            disabled={loading}
                                                            className="p-2 text-red-600 hover:text-red-900 hover:bg-red-50 rounded-lg transition-colors disabled:opacity-50"
                                                            title="Supprimer"
                                                        >
                                                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path>
                                                            </svg>
                                                        </button>
                                                    )}
                                                    {!(hasPermission('directeur:update') || hasPermission('directeur:delete')) && (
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

export default DirecteursPage;