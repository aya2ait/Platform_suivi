# app/schemas/anomalie_gestion.py
from pydantic import BaseModel, Field, validator
from datetime import datetime
from typing import Optional, List
from enum import Enum

class TypeAnomalie(str, Enum):
    """Types d'anomalies possibles"""
    RETARD = "RETARD"
    VITESSE_EXCESSIVE = "VITESSE_EXCESSIVE"
    ARRET_PROLONGE = "ARRET_PROLONGE"
    DEVIATION_TRAJET = "DEVIATION_TRAJET"
    CONSOMMATION_EXCESSIVE = "CONSOMMATION_EXCESSIVE"
    AUTRE = "AUTRE"

class StatutAnomalie(str, Enum):
    """Statuts possibles d'une anomalie"""
    NOUVELLE = "NOUVELLE"
    VUE = "VUE"
    EN_COURS = "EN_COURS"
    RESOLUE = "RESOLUE"
    IGNOREE = "IGNOREE"

class PrioriteAnomalie(str, Enum):
    """Niveaux de priorité"""
    BASSE = "BASSE"
    MOYENNE = "MOYENNE"
    HAUTE = "HAUTE"
    CRITIQUE = "CRITIQUE"

# Schémas de base
class AnomalieBase(BaseModel):
    """Schéma de base pour les anomalies"""
    type: str = Field(..., description="Type d'anomalie")
    description: Optional[str] = Field(None, description="Description détaillée")
    priorite: PrioriteAnomalie = Field(PrioriteAnomalie.MOYENNE, description="Niveau de priorité")
    
    @validator('type')
    def validate_type(cls, v):
        if v not in [t.value for t in TypeAnomalie]:
            raise ValueError(f"Type d'anomalie invalide. Types autorisés: {', '.join([t.value for t in TypeAnomalie])}")
        return v

class AnomalieCreate(AnomalieBase):
    """Schéma pour créer une anomalie"""
    mission_id: int = Field(..., description="ID de la mission")
    dateDetection: Optional[datetime] = Field(None, description="Date de détection")
    # AJOUT: Possibilité de définir le statut et commentaire dès la création
    statut: Optional[StatutAnomalie] = Field(StatutAnomalie.NOUVELLE, description="Statut initial")
    commentaire_directeur: Optional[str] = Field(None, description="Commentaire initial du directeur")

class AnomalieUpdate(BaseModel):
    """Schéma pour mettre à jour une anomalie"""
    type: Optional[str] = Field(None, description="Type d'anomalie")
    description: Optional[str] = Field(None, description="Description détaillée")
    statut: Optional[StatutAnomalie] = Field(None, description="Statut de l'anomalie")
    priorite: Optional[PrioriteAnomalie] = Field(None, description="Niveau de priorité")
    commentaire_directeur: Optional[str] = Field(None, description="Commentaire du directeur")
    dateDetection: Optional[datetime] = Field(None, description="Date de détection")
    
    @validator('type')
    def validate_type(cls, v):
        if v and v not in [t.value for t in TypeAnomalie]:
            raise ValueError(f"Type d'anomalie invalide. Types autorisés: {', '.join([t.value for t in TypeAnomalie])}")
        return v

class AnomalieMarquerVue(BaseModel):
    """Schéma pour marquer une anomalie comme vue"""
    commentaire: Optional[str] = Field(None, description="Commentaire optionnel")

class AnomalieAction(BaseModel):
    """Schéma pour les actions sur les anomalies"""
    action: str = Field(..., description="Action à effectuer")
    commentaire: Optional[str] = Field(None, description="Commentaire")
    
    @validator('action')
    def validate_action(cls, v):
        actions_valides = ['marquer_vue', 'resoudre', 'ignorer', 'escalader']
        if v not in actions_valides:
            raise ValueError(f"Action invalide. Actions autorisées: {', '.join(actions_valides)}")
        return v

# Schémas de réponse
class MissionMinimal(BaseModel):
    """Informations minimales sur une mission"""
    id: int
    objet: str
    dateDebut: datetime
    dateFin: datetime
    statut: str
    
    class Config:
        from_attributes = True

class CollaborateurMinimal(BaseModel):
    """Informations minimales sur un collaborateur"""
    id: int
    nom: str
    matricule: str
    
    class Config:
        from_attributes = True

class AnomalieResponse(BaseModel):
    """Schéma de réponse pour une anomalie"""
    id: int
    mission_id: int
    type: str
    description: Optional[str]
    dateDetection: datetime
    statut: StatutAnomalie = StatutAnomalie.NOUVELLE
    priorite: PrioriteAnomalie = PrioriteAnomalie.MOYENNE
    commentaire_directeur: Optional[str] = None
    date_vue: Optional[datetime] = None
    date_resolution: Optional[datetime] = None
    created_at: datetime
    updated_at: Optional[datetime] = None  # AJOUT: Champ manquant
    
    # Relations
    mission: Optional[MissionMinimal] = None
    
    class Config:
        from_attributes = True

class AnomalieDetailResponse(AnomalieResponse):
    """Schéma détaillé pour une anomalie avec informations complètes"""
    collaborateurs: List[CollaborateurMinimal] = []
    historique_actions: List[dict] = []

class AnomalieListResponse(BaseModel):
    """Schéma pour la liste des anomalies"""
    anomalies: List[AnomalieResponse]
    total: int
    page: int
    per_page: int
    total_pages: int

class AnomalieCommentaire(BaseModel):
    """Schéma pour ajouter un commentaire à une anomalie"""
    commentaire: str = Field(..., min_length=1, max_length=1000, description="Commentaire du directeur")


class AnomalieStatsResponse(BaseModel):
    """Schéma pour les statistiques des anomalies"""
    total_anomalies: int
    nouvelles: int
    vues: int
    en_cours: int
    resolues: int
    ignorees: int
    par_type: dict
    par_priorite: dict
    par_mois: dict

class AnomalieFilters(BaseModel):
    """Schéma pour les filtres de recherche"""
    type: Optional[str] = None
    statut: Optional[StatutAnomalie] = None
    priorite: Optional[PrioriteAnomalie] = None
    mission_id: Optional[int] = None
    date_debut: Optional[datetime] = None
    date_fin: Optional[datetime] = None
    
    @validator('type')
    def validate_type(cls, v):
        if v and v not in [t.value for t in TypeAnomalie]:
            raise ValueError(f"Type d'anomalie invalide")
        return v

# Schémas pour les actions en lot
class AnomaliesBulkAction(BaseModel):
    """Schéma pour les actions en lot"""
    anomalie_ids: List[int] = Field(..., description="Liste des IDs d'anomalies")
    action: str = Field(..., description="Action à effectuer")
    commentaire: Optional[str] = Field(None, description="Commentaire")
    
    @validator('action')
    def validate_action(cls, v):
        actions_valides = ['marquer_vues', 'resoudre_toutes', 'ignorer_toutes']
        if v not in actions_valides:
            raise ValueError(f"Action invalide pour traitement en lot")
        return v

class AnomaliesBulkResponse(BaseModel):
    """Schéma de réponse pour les actions en lot"""
    success_count: int
    error_count: int
    errors: List[str] = []
    message: str