# app/schemas/dashboard_schemas.py
from pydantic import BaseModel, Field
from typing import List, Dict, Optional
from datetime import datetime, date
from decimal import Decimal

# ====================================================================
# Schémas pour les statistiques du directeur
# ====================================================================

class MissionStatsSchema(BaseModel):
    """Statistiques des missions"""
    total_missions: int = Field(..., description="Nombre total de missions")
    missions_en_cours: int = Field(..., description="Missions en cours")
    missions_terminees: int = Field(..., description="Missions terminées")
    missions_creees: int = Field(..., description="Missions créées")
    missions_validees: int = Field(..., description="Missions validées")
    pourcentage_completion: float = Field(..., description="Pourcentage de completion")

class BudgetStatsSchema(BaseModel):
    """Statistiques budgétaires"""
    budget_total_alloue: Decimal = Field(..., description="Budget total alloué")
    budget_consomme: Decimal = Field(..., description="Budget consommé")
    budget_restant: Decimal = Field(..., description="Budget restant")
    pourcentage_consommation: float = Field(..., description="Pourcentage de consommation")
    montant_en_attente_validation: Decimal = Field(..., description="Montant en attente de validation")

class CollaborateurStatsSchema(BaseModel):
    """Statistiques des collaborateurs"""
    total_collaborateurs: int = Field(..., description="Nombre total de collaborateurs")
    collaborateurs_disponibles: int = Field(..., description="Collaborateurs disponibles")
    collaborateurs_en_mission: int = Field(..., description="Collaborateurs en mission")
    taux_occupation: float = Field(..., description="Taux d'occupation en %")

class VehiculeStatsSchema(BaseModel):
    """Statistiques des véhicules"""
    total_vehicules: int = Field(..., description="Nombre total de véhicules")
    vehicules_disponibles: int = Field(..., description="Véhicules disponibles")
    vehicules_en_mission: int = Field(..., description="Véhicules en mission")
    taux_utilisation: float = Field(..., description="Taux d'utilisation en %")

class AnomalieStatsSchema(BaseModel):
    """Statistiques des anomalies"""
    total_anomalies: int = Field(..., description="Nombre total d'anomalies")
    anomalies_nouvelles: int = Field(..., description="Nouvelles anomalies")
    anomalies_en_cours: int = Field(..., description="Anomalies en cours")
    anomalies_resolues: int = Field(..., description="Anomalies résolues")
    anomalies_critiques: int = Field(..., description="Anomalies critiques")

class MissionMensuelleSchema(BaseModel):
    """Données mensuelles des missions"""
    mois: int = Field(..., description="Numéro du mois")
    nom_mois: str = Field(..., description="Nom du mois")
    nombre_missions: int = Field(..., description="Nombre de missions")
    budget_consomme: Decimal = Field(..., description="Budget consommé")

class TopCollaborateurSchema(BaseModel):
    """Top collaborateurs par nombre de missions"""
    nom: str = Field(..., description="Nom du collaborateur")
    prenom: str = Field(..., description="Prénom du collaborateur") 
    matricule: str = Field(..., description="Matricule")
    nombre_missions: int = Field(..., description="Nombre de missions")
    montant_total: Decimal = Field(..., description="Montant total des indemnités")

class AffectationValidationSchema(BaseModel):
    """Statistiques des validations d'affectation"""
    total_affectations: int = Field(..., description="Total des affectations")
    en_attente_validation: int = Field(..., description="En attente de validation")
    validees: int = Field(..., description="Validées")
    rejetees: int = Field(..., description="Rejetées")
    montant_en_attente: Decimal = Field(..., description="Montant en attente de validation")

class KPISchema(BaseModel):
    """Indicateurs clés de performance"""
    temps_moyen_validation: float = Field(..., description="Temps moyen de validation en jours")
    taux_validation: float = Field(..., description="Taux de validation en %")
    cout_moyen_mission: Decimal = Field(..., description="Coût moyen par mission")
    economie_budget: Decimal = Field(..., description="Économie réalisée")

class DashboardStatsSchema(BaseModel):
    """Schéma principal pour le tableau de bord du directeur"""
    missions: MissionStatsSchema
    budget: BudgetStatsSchema
    collaborateurs: CollaborateurStatsSchema
    vehicules: VehiculeStatsSchema
    anomalies: AnomalieStatsSchema
    affectations: AffectationValidationSchema
    kpis: KPISchema
    missions_mensuelles: List[MissionMensuelleSchema]
    top_collaborateurs: List[TopCollaborateurSchema]
    derniere_mise_a_jour: datetime = Field(default_factory=datetime.now)

class AlerteSchema(BaseModel):
    """Schéma pour les alertes du tableau de bord"""
    type: str = Field(..., description="Type d'alerte")
    severite: str = Field(..., description="Sévérité (INFO, WARNING, ERROR)")
    titre: str = Field(..., description="Titre de l'alerte")
    message: str = Field(..., description="Message détaillé")
    date: datetime = Field(default_factory=datetime.now)
    lien: Optional[str] = Field(None, description="Lien vers l'action")

class PeriodeStatsSchema(BaseModel):
    """Schéma pour filtrer les statistiques par période"""
    date_debut: date = Field(..., description="Date de début")
    date_fin: date = Field(..., description="Date de fin")

class ExportStatsSchema(BaseModel):
    """Schéma pour l'export des statistiques"""
    format: str = Field(..., description="Format d'export (PDF, EXCEL)")
    periode: PeriodeStatsSchema
    inclure_graphiques: bool = Field(default=True, description="Inclure les graphiques")
    
class BudgetMensuelDetailSchema(BaseModel):
    """Détail du budget mensuel"""
    mois: int = Field(..., description="Mois")
    annee: int = Field(..., description="Année")
    nom_mois: str = Field(..., description="Nom du mois")
    montant_alloue: Decimal = Field(..., description="Montant alloué")
    montant_consomme: Decimal = Field(..., description="Montant consommé")
    montant_restant: Decimal = Field(..., description="Montant restant")
    pourcentage_consommation: float = Field(..., description="Pourcentage de consommation")
    nombre_missions: int = Field(..., description="Nombre de missions")

class DirectionStatsSchema(BaseModel):
    """Statistiques complètes de la direction"""
    nom_direction: str = Field(..., description="Nom de la direction")
    directeur_nom: str = Field(..., description="Nom du directeur")
    periode: PeriodeStatsSchema
    stats_generales: DashboardStatsSchema
    budget_mensuel: List[BudgetMensuelDetailSchema]
    alertes: List[AlerteSchema]