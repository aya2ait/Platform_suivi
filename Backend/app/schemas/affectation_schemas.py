# app/schemas/affectation_schemas.py
from typing import Optional
from pydantic import BaseModel, Field, validator
from decimal import Decimal
from datetime import datetime

class AffectationUpdateRequest(BaseModel):
    """Schéma pour la mise à jour d'une affectation par un directeur"""
    dejeuner: Optional[int] = Field(ge=0, description="Nombre de déjeuners")
    dinner: Optional[int] = Field(ge=0, description="Nombre de dîners") 
    accouchement: Optional[int] = Field(ge=0, description="Nombre d'hébergements")
    
    @validator('dejeuner', 'dinner', 'accouchement', pre=True)
    def validate_positive_integers(cls, v):
        if v is not None and v < 0:
            raise ValueError('Les valeurs doivent être positives ou nulles')
        return v

    class Config:
        from_attributes = True
        json_encoders = {
            Decimal: float
        }

class AffectationResponse(BaseModel):
    """Schéma de réponse pour une affectation"""
    id: int
    mission_id: int
    collaborateur_id: int
    dejeuner: int
    dinner: int
    accouchement: int
    montantCalcule: Decimal
    created_at: datetime
    updated_at: datetime
    
    # Relations optionnelles
    collaborateur_nom: Optional[str] = None
    collaborateur_matricule: Optional[str] = None
    mission_objet: Optional[str] = None
    
    class Config:
        from_attributes = True
        json_encoders = {
            Decimal: float
        }

class AffectationDetailResponse(AffectationResponse):
    """Schéma détaillé avec informations des relations"""
    # Informations du collaborateur
    collaborateur: Optional[dict] = None
    
    # Informations de la mission
    mission: Optional[dict] = None
    
    # Taux appliqués pour le calcul
    taux_dejeuner: Optional[Decimal] = None
    taux_dinner: Optional[Decimal] = None
    taux_accouchement: Optional[Decimal] = None

class AffectationUpdateResponse(BaseModel):
    """Schéma de réponse après mise à jour"""
    success: bool = True
    message: str = "Affectation mise à jour avec succès"
    affectation: AffectationResponse
    ancien_montant: Decimal
    nouveau_montant: Decimal
    difference: Decimal
    
    class Config:
        json_encoders = {
            Decimal: float
        }