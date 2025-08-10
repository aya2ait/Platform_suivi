// src/components/missions/MissionDetails.jsx
import React, { useState, useEffect } from 'react';
import { Users, X, Calendar, MapPin, Car, User } from 'lucide-react';
import ApiService from '../../api/apiService';
import { StatusColors, MissionStatus } from '../../constants';

const MissionDetails = ({ mission, onClose }) => {
  const [collaborators, setCollaborators] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchCollaborators = async () => {
      if (!mission?.id) {
        setLoading(false);
        return;
      }
      setLoading(true);
      setError(null);
      try {
        const data = await ApiService.getMissionCollaborators(mission.id);
        setCollaborators(data);
      } catch (err) {
        console.error('Erreur lors du chargement des collaborateurs:', err);
        setError('Impossible de charger les collaborateurs.');
      } finally {
        setLoading(false);
      }
    };

    fetchCollaborators();
  }, [mission?.id]);

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    try {
      return new Date(dateString).toLocaleDateString('fr-FR', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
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
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-slate-200 bg-slate-50">
          <h2 className="text-2xl font-bold text-slate-800">Détails de la Mission</h2>
          <button
            onClick={onClose}
            className="p-2 hover:bg-slate-200 rounded-lg transition-colors"
          >
            <X className="w-6 h-6 text-slate-600" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto max-h-[calc(90vh-140px)]">
          <div className="space-y-8">
            {/* Informations générales */}
            <div>
              <h3 className="text-lg font-semibold text-slate-800 mb-4 flex items-center gap-2">
                <MapPin className="w-5 h-5 text-blue-600" />
                Informations générales
              </h3>
              <div className="bg-slate-50 p-6 rounded-xl border border-slate-200 space-y-6">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">Objet de la mission</label>
                  <p className="text-slate-900 bg-white p-3 rounded-lg border border-slate-200">{mission.objet}</p>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2 flex items-center gap-2">
                      <Calendar className="w-4 h-4" />
                      Date de début
                    </label>
                    <p className="text-slate-900 bg-white p-3 rounded-lg border border-slate-200">
                      {formatDate(mission.dateDebut)}
                    </p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2 flex items-center gap-2">
                      <Calendar className="w-4 h-4" />
                      Date de fin
                    </label>
                    <p className="text-slate-900 bg-white p-3 rounded-lg border border-slate-200">
                      {formatDate(mission.dateFin)}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">Statut</label>
                    <span className={`inline-flex px-3 py-2 text-sm font-medium rounded-lg ${getStatusBadgeColor(mission.statut)}`}>
                      {mission.statut || 'N/A'}
                    </span>
                  </div>
                  {mission.moyenTransport && (
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-2 flex items-center gap-2">
                        <Car className="w-4 h-4" />
                        Moyen de transport
                      </label>
                      <p className="text-slate-900 bg-white p-3 rounded-lg border border-slate-200">
                        {mission.moyenTransport}
                      </p>
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2 flex items-center gap-2">
                      <User className="w-4 h-4" />
                      ID Directeur
                    </label>
                    <p className="text-slate-900 bg-white p-3 rounded-lg border border-slate-200">
                      {mission.directeur_id}
                    </p>
                  </div>
                  {mission.vehicule_id && (
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-2 flex items-center gap-2">
                        <Car className="w-4 h-4" />
                        ID Véhicule
                      </label>
                      <p className="text-slate-900 bg-white p-3 rounded-lg border border-slate-200">
                        {mission.vehicule_id}
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Collaborateurs affectés */}
            <div>
              <h3 className="text-lg font-semibold text-slate-800 mb-4 flex items-center gap-2">
                <Users className="w-5 h-5 text-emerald-600" />
                Collaborateurs affectés
              </h3>
              <div className="bg-slate-50 p-6 rounded-xl border border-slate-200">
                {loading ? (
                  <div className="flex items-center justify-center py-8">
                    <div className="animate-spin rounded-full h-8 w-8 border-2 border-slate-200 border-t-blue-600 mr-3"></div>
                    <p className="text-slate-600">Chargement des collaborateurs...</p>
                  </div>
                ) : error ? (
                  <div className="text-center py-8">
                    <div className="w-12 h-12 mx-auto mb-4 bg-red-100 rounded-full flex items-center justify-center">
                      <X className="w-6 h-6 text-red-600" />
                    </div>
                    <p className="text-red-600 font-medium">{error}</p>
                  </div>
                ) : collaborators.length > 0 ? (
                  <div className="space-y-3">
                    {collaborators.map((affectation) => (
                      <div key={affectation.collaborateur_id} className="bg-white p-4 rounded-lg border border-slate-200 flex items-center justify-between hover:shadow-sm transition-shadow">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 bg-emerald-100 rounded-full flex items-center justify-center">
                            <Users className="w-5 h-5 text-emerald-600" />
                          </div>
                          <div>
                            <p className="font-medium text-slate-900">
                              Collaborateur #{affectation.collaborateur_id}
                            </p>
                            {affectation.montantCalcule !== undefined && (
                              <p className="text-sm text-slate-600">
                                Montant calculé: {affectation.montantCalcule}€
                              </p>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <div className="w-12 h-12 mx-auto mb-4 bg-slate-100 rounded-full flex items-center justify-center">
                      <Users className="w-6 h-6 text-slate-400" />
                    </div>
                    <p className="text-slate-500">Aucun collaborateur affecté à cette mission</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
};

export default MissionDetails;