# app/schemas/collaborateur_gestion.py
from pydantic import BaseModel, validator, Field
from typing import Optional
from datetime import datetime

# ====================================================================
# Schémas de base
# ====================================================================

class CollaborateurBase(BaseModel):
    nom: str = Field(..., min_length=1, max_length=100, description="Nom du collaborateur")
    matricule: str = Field(..., min_length=1, max_length=50, description="Matricule unique du collaborateur")
    type_collaborateur_id: int = Field(..., gt=0, description="ID du type de collaborateur")
    taux_indemnite_id: int = Field(..., gt=0, description="ID du taux d'indemnité")
    disponible: bool = Field(default=True, description="Disponibilité du collaborateur")
    
    @validator('nom')
    def validate_nom(cls, v):
        if not v or v.strip() == "":
            raise ValueError('Le nom ne peut pas être vide')
        return v.strip().title()
    
    @validator('matricule')
    def validate_matricule(cls, v):
        if not v or v.strip() == "":
            raise ValueError('Le matricule ne peut pas être vide')
        # Vous pouvez ajouter d'autres validations de format ici
        return v.strip().upper()

class CollaborateurCreate(CollaborateurBase):
    """Schéma pour créer un collaborateur"""
    # Données utilisateur
    login: str = Field(..., min_length=3, max_length=100, description="Login de l'utilisateur")
    mot_de_passe: str = Field(..., min_length=6, max_length=255, description="Mot de passe de l'utilisateur")
    role: str = Field(default="COLLABORATEUR", description="Rôle de l'utilisateur")
    
    @validator('login')
    def validate_login(cls, v):
        if not v or v.strip() == "":
            raise ValueError('Le login ne peut pas être vide')
        # Le login peut être basé sur le matricule ou être différent
        return v.strip().lower()
    
    @validator('mot_de_passe')
    def validate_mot_de_passe(cls, v):
        if not v or len(v) < 6:
            raise ValueError('Le mot de passe doit contenir au moins 6 caractères')
        return v
    
    @validator('role')
    def validate_role(cls, v):
        allowed_roles = ["COLLABORATEUR", "ADMIN", "DIRECTEUR"]
        if v not in allowed_roles:
            raise ValueError(f'Le rôle doit être un de: {", ".join(allowed_roles)}')
        return v

class CollaborateurUpdate(BaseModel):
    """Schéma pour mettre à jour un collaborateur"""
    nom: Optional[str] = Field(None, min_length=1, max_length=100)
    matricule: Optional[str] = Field(None, min_length=1, max_length=50)
    type_collaborateur_id: Optional[int] = Field(None, gt=0)
    taux_indemnite_id: Optional[int] = Field(None, gt=0)
    disponible: Optional[bool] = None
    
    # Données utilisateur optionnelles
    login: Optional[str] = Field(None, min_length=3, max_length=100)
    mot_de_passe: Optional[str] = Field(None, min_length=6, max_length=255)
    role: Optional[str] = None
    
    @validator('nom')
    def validate_nom(cls, v):
        if v is not None:
            if not v or v.strip() == "":
                raise ValueError('Le nom ne peut pas être vide')
            return v.strip().title()
        return v
    
    @validator('matricule')
    def validate_matricule(cls, v):
        if v is not None:
            if not v or v.strip() == "":
                raise ValueError('Le matricule ne peut pas être vide')
            return v.strip().upper()
        return v
    
    @validator('login')
    def validate_login(cls, v):
        if v is not None:
            if not v or v.strip() == "":
                raise ValueError('Le login ne peut pas être vide')
            return v.strip().lower()
        return v
    
    @validator('mot_de_passe')
    def validate_mot_de_passe(cls, v):
        if v is not None:
            if len(v) < 6:
                raise ValueError('Le mot de passe doit contenir au moins 6 caractères')
        return v
    
    @validator('role')
    def validate_role(cls, v):
        if v is not None:
            allowed_roles = ["COLLABORATEUR", "ADMIN", "DIRECTEUR"]
            if v not in allowed_roles:
                raise ValueError(f'Le rôle doit être un de: {", ".join(allowed_roles)}')
        return v

# ====================================================================
# Schémas de réponse
# ====================================================================

class UtilisateurResponse(BaseModel):
    """Schéma de réponse pour l'utilisateur"""
    id: int
    login: str
    role: str
    
    class Config:
        from_attributes = True

class TypeCollaborateurResponse(BaseModel):
    """Schéma de réponse pour le type de collaborateur"""
    id: int
    nom: str
    
    class Config:
        from_attributes = True

class TauxIndemniteResponse(BaseModel):
    """Schéma de réponse pour le taux d'indemnité"""
    id: int
    tauxDejeuner: float
    tauxDinner: float
    tauxAccouchement: float
    
    class Config:
        from_attributes = True

class DirectionResponse(BaseModel):
    """Schéma de réponse pour la direction"""
    id: int
    nom: str
    
    class Config:
        from_attributes = True

class CollaborateurResponse(BaseModel):
    """Schéma de réponse pour un collaborateur"""
    id: int
    nom: str
    matricule: str
    type_collaborateur_id: int
    direction_id: int
    taux_indemnite_id: int
    utilisateur_id: Optional[int] = None
    disponible: bool
    created_at: datetime
    updated_at: datetime
    
    # Relations
    utilisateur_rel: Optional[UtilisateurResponse] = None
    type_collaborateur_rel: Optional[TypeCollaborateurResponse] = None
    direction_rel: Optional[DirectionResponse] = None
    taux_indemnite_rel: Optional[TauxIndemniteResponse] = None
    
    class Config:
        from_attributes = True

class CollaborateurListResponse(BaseModel):
    """Schéma de réponse pour la liste des collaborateurs"""
    collaborateurs: list[CollaborateurResponse]
    total: int
    page: int
    size: int
    pages: int

# ====================================================================
# Schémas pour les filtres et recherche
# ====================================================================

class CollaborateurFilter(BaseModel):
    """Schéma pour filtrer les collaborateurs"""
    nom: Optional[str] = None
    matricule: Optional[str] = None
    type_collaborateur_id: Optional[int] = None
    disponible: Optional[bool] = None
    search: Optional[str] = Field(None, description="Recherche globale dans nom et matricule")

# ====================================================================
# Schémas de réponse pour les sélections
# ====================================================================

class CollaborateurSelectOption(BaseModel):
    """Schéma pour les options de sélection"""
    id: int
    nom: str
    matricule: str
    disponible: bool
    
    class Config:
        from_attributes = True

class TypeCollaborateurSelectOption(BaseModel):
    """Options pour les types de collaborateurs"""
    id: int
    nom: str
    
    class Config:
        from_attributes = True

class TauxIndemniteSelectOption(BaseModel):
    """Options pour les taux d'indemnités"""
    id: int
    type_collaborateur_nom: str
    tauxDejeuner: float
    tauxDinner: float
    tauxAccouchement: float
    
    class Config:
        from_attributes = True

# ====================================================================
# Schémas de statistiques
# ====================================================================

class CollaborateurStats(BaseModel):
    """Statistiques des collaborateurs d'une direction"""
    total_collaborateurs: int
    collaborateurs_disponibles: int
    collaborateurs_indisponibles: int
    repartition_par_type: dict[str, int]
    
    class Config:
        from_attributes = True