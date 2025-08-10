from typing import List, Optional
from datetime import datetime
from decimal import Decimal
from pydantic import BaseModel, Field, validator

class BudgetMensuelCreate(BaseModel):
    direction_id: int = Field(..., description="ID de la direction")
    mois: int = Field(..., ge=1, le=12, description="Mois (1-12)")
    annee: int = Field(..., ge=2020, le=2030, description="Année")
    montantAlloue: Decimal = Field(..., gt=0, description="Montant alloué")

class BudgetMensuelUpdate(BaseModel):
    """
    Schéma pour la mise à jour d'un budget par un directeur.
    Seul le montant alloué peut être modifié.
    Le montant consommé est géré automatiquement par le système.
    """
    montantAlloue: Optional[Decimal] = Field(
        None, 
        gt=0, 
        description="Nouveau montant alloué (doit être supérieur à 0 et au montant déjà consommé)"
    )

    @validator('montantAlloue')
    def validate_montant_alloue(cls, v):
        if v is not None and v <= 0:
            raise ValueError('Le montant alloué doit être supérieur à 0')
        return v

    class Config:
        json_encoders = {
            Decimal: lambda v: float(v)
        }
        schema_extra = {
            "example": {
                "montantAlloue": 150000.00
            }
        }

class BudgetMensuelResponse(BaseModel):
    id: int
    direction_id: int
    direction_nom: str
    mois: int
    mois_nom: str
    annee: int
    montantAlloue: Decimal
    montantConsomme: Decimal
    pourcentage_utilise: float
    budget_restant: Decimal
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True
        json_encoders = {
            Decimal: lambda v: float(v)
        }

class StatistiquesBudget(BaseModel):
    total_alloue: Decimal
    total_consomme: Decimal
    budget_restant: Decimal
    pourcentage_utilise: float
    nombre_budgets: int
    moyenne_mensuelle: Decimal

    class Config:
        json_encoders = {
            Decimal: lambda v: float(v)
        }

class ConsommationMission(BaseModel):
    mission_id: int
    objet: str
    date_debut: datetime
    date_fin: datetime
    montant_total: Decimal
    nombre_collaborateurs: int
    statut: str

    class Config:
        json_encoders = {
            Decimal: lambda v: float(v)
        }

class BudgetModificationRights(BaseModel):
    """
    Schéma pour vérifier les droits de modification d'un budget
    """
    can_modify: bool
    reason: str
    budget_id: int
    direction_id: int

class BudgetUpdateSuccess(BaseModel):
    """
    Schéma de réponse pour une mise à jour réussie
    """
    message: str
    budget: BudgetMensuelResponse
    ancien_montant: Decimal
    nouveau_montant: Decimal
    
    class Config:
        json_encoders = {
            Decimal: lambda v: float(v)
        }