# app/schemas/type_collaborateur_schemas.py
from pydantic import BaseModel, Field, validator
from datetime import datetime
from typing import Optional, List

class TypeCollaborateurBase(BaseModel):
    """Schéma de base pour TypeCollaborateur"""
    nom: str = Field(..., min_length=1, max_length=50, description="Nom du type de collaborateur")

    @validator('nom')
    def validate_nom(cls, v):
        if not v or not v.strip():
            raise ValueError("Le nom ne peut pas être vide")
        return v.strip().upper()  # Standardiser en majuscules

class TypeCollaborateurCreate(TypeCollaborateurBase):
    """Schéma pour la création d'un TypeCollaborateur"""
    pass

class TypeCollaborateurUpdate(BaseModel):
    """Schéma pour la mise à jour d'un TypeCollaborateur"""
    nom: Optional[str] = Field(None, min_length=1, max_length=50, description="Nom du type de collaborateur")

    @validator('nom', pre=True)
    def validate_nom(cls, v):
        if v is not None:
            if not v or not v.strip():
                raise ValueError("Le nom ne peut pas être vide")
            return v.strip().upper()
        return v

class TypeCollaborateurResponse(TypeCollaborateurBase):
    """Schéma de réponse pour TypeCollaborateur"""
    id: int
    created_at: datetime
    updated_at: datetime
    nombre_collaborateurs: Optional[int] = Field(None, description="Nombre de collaborateurs de ce type")

    class Config:
        from_attributes = True

class TypeCollaborateurList(BaseModel):
    """Schéma pour la liste paginée des types de collaborateurs"""
    items: List[TypeCollaborateurResponse]
    total: int
    page: int
    size: int
    total_pages: int

class TypeCollaborateurStats(BaseModel):
    """Schéma pour les statistiques des types de collaborateurs"""
    total_types: int
    types_avec_collaborateurs: int
    types_sans_collaborateurs: int
    type_le_plus_utilise: Optional[str] = None
    nombre_max_collaborateurs: Optional[int] = None

# Schémas pour les réponses d'erreur
class ErrorResponse(BaseModel):
    """Schéma pour les réponses d'erreur"""
    detail: str
    code: Optional[str] = None

class ValidationErrorResponse(BaseModel):
    """Schéma pour les erreurs de validation"""
    detail: str
    errors: List[dict]