# app/schemas/taux_indemnite_schemas.py
from pydantic import BaseModel, Field, validator
from typing import Optional
from datetime import datetime
from decimal import Decimal

class TauxIndemniteBase(BaseModel):
    """Schéma de base pour TauxIndemnite"""
    type_collaborateur_id: int = Field(..., description="ID du type de collaborateur")
    tauxDejeuner: Decimal = Field(default=0.00, ge=0, description="Taux pour le déjeuner")
    tauxDinner: Decimal = Field(default=0.00, ge=0, description="Taux pour le dîner") 
    tauxAccouchement: Decimal = Field(default=0.00, ge=0, description="Taux d'hébergement")

    @validator('tauxDejeuner', 'tauxDinner', 'tauxAccouchement')
    def validate_positive_amounts(cls, v):
        if v < 0:
            raise ValueError('Les montants doivent être positifs')
        return round(v, 2)

class TauxIndemniteCreate(TauxIndemniteBase):
    """Schéma pour la création d'un taux d'indemnité"""
    pass

class TauxIndemniteUpdate(BaseModel):
    """Schéma pour la mise à jour d'un taux d'indemnité"""
    type_collaborateur_id: Optional[int] = Field(None, description="ID du type de collaborateur")
    tauxDejeuner: Optional[Decimal] = Field(None, ge=0, description="Taux pour le déjeuner")
    tauxDinner: Optional[Decimal] = Field(None, ge=0, description="Taux pour le dîner")
    tauxAccouchement: Optional[Decimal] = Field(None, ge=0, description="Taux d'hébergement")

    @validator('tauxDejeuner', 'tauxDinner', 'tauxAccouchement')
    def validate_positive_amounts(cls, v):
        if v is not None and v < 0:
            raise ValueError('Les montants doivent être positifs')
        if v is not None:
            return round(v, 2)
        return v

class TauxIndemniteResponse(TauxIndemniteBase):
    """Schéma pour la réponse d'un taux d'indemnité"""
    id: int
    created_at: datetime
    updated_at: datetime
    
    # Relations
    type_collaborateur_nom: Optional[str] = Field(None, description="Nom du type de collaborateur")

    class Config:
        from_attributes = True

class TauxIndemniteListResponse(BaseModel):
    """Schéma pour la liste des taux d'indemnités"""
    items: list[TauxIndemniteResponse]
    total: int
    page: int
    size: int
    pages: int

class TauxIndemniteDetailResponse(TauxIndemniteResponse):
    """Schéma détaillé pour un taux d'indemnité avec relations"""
    collaborateurs_count: int = Field(0, description="Nombre de collaborateurs utilisant ce taux")
    
    class Config:
        from_attributes = True