# app/schemas/collaborateur_frais.py
from pydantic import BaseModel, Field, validator
from typing import Optional, List
from datetime import datetime
from decimal import Decimal

class FraisSaisieRequest(BaseModel):
    """Schéma pour la saisie des frais par un collaborateur"""
    dejeuner: int = Field(default=0, ge=0, description="Nombre de déjeuners")
    dinner: int = Field(default=0, ge=0, description="Nombre de dîners")
    accouchement: int = Field(default=0, ge=0, description="Nombre de nuitées/hébergements")
    
    @validator('dejeuner', 'dinner', 'accouchement')
    def validate_positive_values(cls, v):
        if v < 0:
            raise ValueError('Les valeurs doivent être positives')
        return v

class FraisSaisieResponse(BaseModel):
    """Schéma de réponse après saisie des frais"""
    affectation_id: int
    mission_id: int
    collaborateur_id: int
    dejeuner: int
    dinner: int
    accouchement: int
    montant_calcule: Decimal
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
    frais_saisis: bool
    dejeuner: int
    dinner: int
    accouchement: int
    montant_calcule: Decimal
    
    class Config:
        from_attributes = True

class CollaborateurMissionsListResponse(BaseModel):
    """Liste des missions d'un collaborateur"""
    missions: List[MissionCollaborateurInfo]
    total_missions: int
    missions_avec_frais: int
    montant_total: Decimal

class TauxIndemniteInfo(BaseModel):
    """Informations sur les taux d'indemnité"""
    taux_dejeuner: Decimal
    taux_dinner: Decimal
    taux_accouchement: Decimal
    type_collaborateur: str
    
    class Config:
        from_attributes = True