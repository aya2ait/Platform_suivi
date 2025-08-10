# app/schemas/collaborateur_frais.py
from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime
from decimal import Decimal

# Suppression du schéma FraisSaisieRequest car plus nécessaire

class FraisCalculResponse(BaseModel):
    """Schéma de réponse pour les frais calculés automatiquement"""
    affectation_id: int
    mission_id: int
    collaborateur_id: int
    dejeuner: int
    dinner: int
    accouchement: int
    montant_calcule: Decimal
    duree_mission_jours: int
    calcul_automatique: bool = True
    message: str
    
    class Config:
        from_attributes = True

class MissionCollaborateurInfo(BaseModel):
    """Informations sur une mission pour un collaborateur"""
    mission_id: int
    objet: str
    date_debut: datetime
    date_fin: datetime
    statut: str
    moyen_transport: Optional[str]
    affectation_id: int
    frais_saisis: bool  # Renommé en frais_calcules si vous préférez
    dejeuner: int
    dinner: int
    accouchement: int
    montant_calcule: Decimal
    duree_jours: Optional[int] = None  # Ajout de la durée pour information
    
    class Config:
        from_attributes = True

class CollaborateurMissionsListResponse(BaseModel):
    """Liste des missions d'un collaborateur"""
    missions: List[MissionCollaborateurInfo]
    total_missions: int
    missions_avec_frais: int
    montant_total: Decimal
    note: str = "Frais calculés automatiquement selon la durée des missions"

class TauxIndemniteInfo(BaseModel):
    """Informations sur les taux d'indemnité"""
    taux_dejeuner: Decimal
    taux_dinner: Decimal
    taux_accouchement: Decimal
    type_collaborateur: str
    
    class Config:
        from_attributes = True

class FraisStatistiques(BaseModel):
    """Statistiques détaillées des frais"""
    total_missions: int
    missions_avec_frais: int
    montant_total: Decimal
    total_dejeuners: int
    total_dinners: int
    total_accouchements: int
    missions_en_attente: int
    moyenne_frais_par_mission: Optional[Decimal] = None
    note: str = "Calculs automatiques basés sur la durée des missions"