// src/components/missions/MissionCard.jsx

import React from 'react';
import { Calendar, Car, Users, Edit, Trash2, Eye, UserPlus, MapPin } from 'lucide-react';
import { StatusColors, MissionStatus } from '../../constants';

const MissionCard = ({ mission, onEdit, onDelete, onViewDetails, onManageCollaborators }) => {
    const formatDate = (dateString) => {
        if (!dateString) return 'N/A';
        try {
            return new Date(dateString).toLocaleDateString('fr-FR', {
                year: 'numeric',
                month: 'short',
                day: 'numeric'
            });
        } catch (e) {
            console.error("Invalid date string for formatting:", dateString, e);
            return 'Invalid Date';
        }
    };

    const getStatusBadgeColor = (status) => {
        switch (status) {
            case MissionStatus.CREEE:
                return 'bg-blue-100 text-blue-800';
            case MissionStatus.EN_COURS:
                return 'bg-amber-100 text-amber-800';
            case MissionStatus.TERMINEE:
                return 'bg-emerald-100 text-emerald-800';
            case MissionStatus.ANNULEE:
                return 'bg-red-100 text-red-800';
            default:
                return 'bg-slate-100 text-slate-800';
        }
    };

    return (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm hover:shadow-md transition-all duration-200 overflow-hidden">
            {/* Header avec titre et statut */}
            <div className="p-6 border-b border-slate-100">
                <div className="flex items-start justify-between gap-4">
                    <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-3 mb-2">
                            <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center">
                                <MapPin className="w-4 h-4 text-blue-600" />
                            </div>
                            <h3 className="text-lg font-semibold text-slate-900 truncate">
                                {mission.objet}
                            </h3>
                        </div>
                        <span className={`inline-flex px-3 py-1 text-sm font-medium rounded-full ${getStatusBadgeColor(mission.statut)}`}>
                            {mission.statut || 'N/A'}
                        </span>
                    </div>
                </div>
            </div>

            {/* Contenu principal */}
            <div className="p-6 space-y-4">
                {/* Dates */}
                <div className="space-y-2">
                    <div className="flex items-center gap-3 text-sm text-slate-600">
                        <Calendar className="w-4 h-4 text-slate-400" />
                        <span>
                            <span className="font-medium">Du:</span> {formatDate(mission.dateDebut)}
                        </span>
                    </div>
                    <div className="flex items-center gap-3 text-sm text-slate-600">
                        <Calendar className="w-4 h-4 text-slate-400" />
                        <span>
                            <span className="font-medium">Au:</span> {formatDate(mission.dateFin)}
                        </span>
                    </div>
                </div>

                {/* Transport */}
                {mission.moyenTransport && (
                    <div className="flex items-center gap-3 text-sm text-slate-600">
                        <Car className="w-4 h-4 text-slate-400" />
                        <span>
                            <span className="font-medium">Transport:</span> {mission.moyenTransport}
                        </span>
                    </div>
                )}

                {/* Directeur */}
                <div className="flex items-center gap-3 text-sm text-slate-600">
                    <Users className="w-4 h-4 text-slate-400" />
                    <span>
                        <span className="font-medium">Directeur:</span> {' '}
                        {mission.directeur ? 
                            `${mission.directeur.nom} ${mission.directeur.prenom}` : 
                            `ID ${mission.directeur_id}`
                        }
                    </span>
                </div>

                {/* Collaborateurs */}
                {mission.affectations && mission.affectations.length > 0 && (
                    <div className="flex items-center gap-3 text-sm text-slate-600">
                        <Users className="w-4 h-4 text-emerald-500" />
                        <span>
                            <span className="font-medium">Collaborateurs:</span> {mission.affectations.length}
                        </span>
                    </div>
                )}

                {/* Véhicule */}
                {mission.vehicule && (
                    <div className="flex items-center gap-3 text-sm text-slate-600">
                        <Car className="w-4 h-4 text-blue-500" />
                        <span>
                            <span className="font-medium">Véhicule:</span> {mission.vehicule.modele} ({mission.vehicule.immatriculation})
                        </span>
                    </div>
                )}
            </div>

            {/* Actions */}
            <div className="p-6 pt-0">
                <div className="grid grid-cols-2 gap-2">
                    <button
                        onClick={() => onViewDetails(mission)}
                        className="flex items-center justify-center gap-2 px-3 py-2 text-sm font-medium text-blue-600 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors"
                        title="Voir les détails"
                    >
                        <Eye className="w-4 h-4" />
                        Détails
                    </button>
                    <button
                        onClick={() => onEdit(mission)}
                        className="flex items-center justify-center gap-2 px-3 py-2 text-sm font-medium text-emerald-600 bg-emerald-50 hover:bg-emerald-100 rounded-lg transition-colors"
                        title="Modifier la mission"
                    >
                        <Edit className="w-4 h-4" />
                        Modifier
                    </button>
                    <button
                        onClick={() => onManageCollaborators(mission.id)}
                        className="flex items-center justify-center gap-2 px-3 py-2 text-sm font-medium text-purple-600 bg-purple-50 hover:bg-purple-100 rounded-lg transition-colors"
                        title="Gérer les collaborateurs"
                    >
                        <UserPlus className="w-4 h-4" />
                        Équipe
                    </button>
                    <button
                        onClick={() => onDelete(mission.id)}
                        className="flex items-center justify-center gap-2 px-3 py-2 text-sm font-medium text-red-600 bg-red-50 hover:bg-red-100 rounded-lg transition-colors"
                        title="Supprimer la mission"
                    >
                        <Trash2 className="w-4 h-4" />
                        Supprimer
                    </button>
                </div>
            </div>
        </div>
    );
};

export default MissionCard;