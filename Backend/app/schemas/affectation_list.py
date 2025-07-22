# app/schemas/affectation_list.py
from pydantic import BaseModel, Field, ConfigDict
from typing import Optional, List
from datetime import datetime
from decimal import Decimal

class CollaborateurBase(BaseModel):
    """Schéma de base pour un collaborateur"""
    nom: str
    matricule: str

class CollaborateurInAffectation(CollaborateurBase):
    """Schéma collaborateur pour les affectations"""
    id: int
    
    model_config = ConfigDict(from_attributes=True)

class MissionBase(BaseModel):
    """Schéma de base pour une mission"""
    objet: str
    date_debut: datetime = Field(alias="dateDebut")
    date_fin: datetime = Field(alias="dateFin")
    statut: str

class MissionInAffectation(MissionBase):
    """Schéma mission pour les affectations"""
    id: int
    
    model_config = ConfigDict(from_attributes=True, populate_by_name=True)

class AffectationBase(BaseModel):
    """Schéma de base pour une affectation"""
    dejeuner: int = 0
    dinner: int = 0
    accouchement: int = 0  # Logement/hébergement
    montant_calcule: Decimal = Field(alias="montantCalcule", default=Decimal("0.00"))
    statut_validation: str = "EN_ATTENTE"
    montant_valide: Optional[Decimal] = None
    commentaire_validation: Optional[str] = None

class AffectationResponse(AffectationBase):
    """Schéma de réponse pour une affectation"""
    id: int
    mission_id: int
    collaborateur_id: int
    date_validation: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime
    
    # Relations - using the actual relationship names from your service
    collaborateur: CollaborateurInAffectation = Field(alias="collaborateur_rel")
    mission: MissionInAffectation = Field(alias="mission_rel")
    
    model_config = ConfigDict(from_attributes=True, populate_by_name=True)

class AffectationListResponse(BaseModel):
    """Schéma pour la liste des affectations avec pagination"""
    affectations: List[AffectationResponse]
    total: int
    page: int
    size: int
    total_pages: int

class AffectationFilters(BaseModel):
    """Filtres pour les affectations"""
    statut_validation: Optional[str] = None
    date_debut: Optional[datetime] = None
    date_fin: Optional[datetime] = None
    collaborateur_id: Optional[int] = None
    mission_id: Optional[int] = None

class ValidationAffectation(BaseModel):
    """Schéma pour valider une affectation"""
    statut_validation: str = Field(..., pattern="^(VALIDEE|REJETEE)$")
    montant_valide: Optional[Decimal] = None
    commentaire_validation: Optional[str] = None