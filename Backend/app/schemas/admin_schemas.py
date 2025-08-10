from datetime import datetime
from typing import List, Optional
from pydantic import BaseModel, Field, field_validator # Assurez-vous que field_validator est importé
from decimal import Decimal

# ====================================================================
# Schémas pour Direction CRUD
# ====================================================================

class DirectionBase(BaseModel):
    nom: str = Field(..., min_length=1, max_length=100, description="Nom de la direction")

class DirectionCreate(DirectionBase):
    pass

class DirectionUpdate(BaseModel):
    nom: Optional[str] = Field(None, min_length=1, max_length=100)

class DirectionResponse(DirectionBase):
    id: int
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True

class DirectionWithStats(DirectionResponse):
    """Direction avec statistiques"""
    nombre_directeurs: int = 0
    nombre_collaborateurs: int = 0
    nombre_missions: int = 0
    budget_total_alloue: Decimal = Decimal("0.00")
    budget_total_consomme: Decimal = Decimal("0.00")
    budget_restant: Decimal = Decimal("0.00")

class DirectionFilter(BaseModel):
    """Filtres pour la recherche des directions"""
    nom: Optional[str] = None

class DirectionListResponse(BaseModel):
    """Réponse pour la liste paginée des directions"""
    items: List[DirectionWithStats]
    total: int
    page: int
    size: int
    pages: int

# ====================================================================
# Schémas pour Utilisateur CRUD
# ====================================================================

class UtilisateurBase(BaseModel):
    login: str = Field(..., min_length=3, max_length=100, description="Login utilisateur")
    role: str = Field(..., description="Rôle de l'utilisateur")

    @field_validator('role')
    def validate_role(cls, v):
        roles_valides = ['admin', 'directeur', 'controleur','collaborateur']
        if v not in roles_valides:
            raise ValueError(f'Rôle doit être un de: {roles_valides}')
        return v

class UtilisateurCreate(UtilisateurBase):
    motDePasse: str = Field(..., min_length=8, description="Mot de passe (min 8 caractères)")

    @field_validator('motDePasse')
    def validate_password(cls, v):
        if len(v) < 8:
            raise ValueError('Le mot de passe doit contenir au moins 8 caractères')
        # Optionnel: ajouter d'autres règles de complexité
        return v

class UtilisateurUpdate(BaseModel):
    login: Optional[str] = Field(None, min_length=3, max_length=100)
    motDePasse: Optional[str] = Field(None, min_length=8)
    role: Optional[str] = None

    @field_validator('role')
    def validate_role(cls, v):
        if v is not None:
            roles_valides = ['admin', 'directeur', 'controleur']
            if v not in roles_valides:
                raise ValueError(f'Rôle doit être un de: {roles_valides}')
        return v

    @field_validator('motDePasse')
    def validate_password(cls, v):
        if v is not None and len(v) < 8:
            raise ValueError('Le mot de passe doit contenir au moins 8 caractères')
        return v

class UtilisateurResponse(UtilisateurBase):
    id: int
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True

class ChangePasswordRequest(BaseModel):
    ancien_mot_de_passe: str = Field(..., description="Ancien mot de passe")
    nouveau_mot_de_passe: str = Field(..., min_length=8, description="Nouveau mot de passe")

    @field_validator('nouveau_mot_de_passe')
    def validate_new_password(cls, v):
        if len(v) < 8:
            raise ValueError('Le nouveau mot de passe doit contenir au moins 8 caractères')
        return v

# ====================================================================
# Schémas pour Directeur CRUD
# ====================================================================

class DirecteurBase(BaseModel):
    nom: str = Field(..., min_length=1, max_length=100, description="Nom du directeur")
    prenom: str = Field(..., min_length=1, max_length=100, description="Prénom du directeur")
    direction_id: int = Field(..., gt=0, description="ID de la direction")

class DirecteurCreate(DirecteurBase):
    utilisateur_id: int = Field(..., gt=0, description="ID de l'utilisateur associé")

class DirecteurUpdate(BaseModel):
    nom: Optional[str] = Field(None, min_length=1, max_length=100)
    prenom: Optional[str] = Field(None, min_length=1, max_length=100)
    direction_id: Optional[int] = Field(None, gt=0)
    utilisateur_id: Optional[int] = Field(None, gt=0)

class DirecteurResponse(DirecteurBase):
    id: int
    utilisateur_id: int
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True

class DirecteurWithDetails(DirecteurResponse):
    """Directeur avec détails de l'utilisateur et de la direction"""
    utilisateur_login: str
    utilisateur_role: str
    direction_nom: str
    nombre_missions: int = 0

class DirecteurCreateWithUser(BaseModel):
    """Schéma pour créer un directeur avec son utilisateur en une seule opération"""
    # Informations utilisateur
    login: str = Field(..., min_length=3, max_length=100)
    motDePasse: str = Field(..., min_length=8)

    # Informations directeur
    nom: str = Field(..., min_length=1, max_length=100)
    prenom: str = Field(..., min_length=1, max_length=100)
    direction_id: int = Field(..., gt=0)

    @field_validator('motDePasse')
    def validate_password(cls, v):
        if len(v) < 8:
            raise ValueError('Le mot de passe doit contenir au moins 8 caractères')
        return v

# ====================================================================
# Schémas pour les réponses de liste et pagination
# ====================================================================

class PaginationParams(BaseModel):
    page: int = Field(default=1, ge=1, description="Numéro de page")
    size: int = Field(default=10, ge=1, le=100, description="Nombre d'éléments par page")

class PaginatedResponse(BaseModel):
    items: List[BaseModel] # Note: Vous pourriez vouloir rendre ce type plus spécifique selon le contexte
    total: int
    page: int
    size: int
    pages: int

class DirectionListResponse(BaseModel):
    items: List[DirectionWithStats]
    total: int
    page: int
    size: int
    pages: int

class UtilisateurListResponse(BaseModel):
    items: List[UtilisateurResponse]
    total: int
    page: int
    size: int
    pages: int

class DirecteurListResponse(BaseModel):
    items: List[DirecteurWithDetails]
    total: int
    page: int
    size: int
    pages: int

# ====================================================================
# Schémas pour les filtres de recherche
# ====================================================================

class DirectionFilter(BaseModel):
    nom: Optional[str] = None
    annee: Optional[int] = None
    # --- CORRECTION ICI ---
    # `mois` doit être un int pour correspondre à la base de données et éviter les erreurs de type
    mois: Optional[int] = Field(None, ge=1, le=12)


class UtilisateurFilter(BaseModel):
    login: Optional[str] = None
    role: Optional[str] = None

class DirecteurFilter(BaseModel):
    nom: Optional[str] = None
    prenom: Optional[str] = None
    direction_id: Optional[int] = None

# ====================================================================
# Schémas pour les réponses d'erreur et de succès
# ====================================================================

class ErrorResponse(BaseModel):
    detail: str
    error_code: Optional[str] = None

class SuccessResponse(BaseModel):
    message: str
    data: Optional[dict] = None

class BulkDeleteRequest(BaseModel):
    ids: List[int] = Field(..., min_length=1, description="Liste des IDs à supprimer")

class BulkDeleteResponse(BaseModel):
    deleted_count: int
    failed_ids: List[int] = []
    errors: List[str] = []