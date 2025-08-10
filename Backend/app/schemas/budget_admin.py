# app/schemas/budget_admin.py
from pydantic import BaseModel, Field
from typing import Optional
from datetime import datetime
from decimal import Decimal

class BudgetMensuelBase(BaseModel):
    direction_id: int = Field(..., description="ID de la direction")
    mois: int = Field(..., ge=1, le=12, description="Mois (1-12)")
    annee: int = Field(..., ge=2020, description="Année")
    montantAlloue: Decimal = Field(..., ge=0, description="Montant alloué")

class BudgetMensuelCreate(BudgetMensuelBase):
    pass

class BudgetMensuelUpdate(BaseModel):
    montantAlloue: Optional[Decimal] = Field(None, ge=0, description="Nouveau montant alloué")
    montantConsomme: Optional[Decimal] = Field(None, ge=0, description="Montant consommé")

class BudgetMensuelResponse(BudgetMensuelBase):
    id: int
    montantConsomme: Decimal
    montantDisponible: Decimal
    pourcentageConsomme: float
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None
    
    # Relations
    direction_nom: str
    
    class Config:
        from_attributes = True

class BudgetMensuelListResponse(BaseModel):
    budgets: list[BudgetMensuelResponse]
    total: int
    page: int
    per_page: int

class BudgetStatsResponse(BaseModel):
    total_alloue: Decimal
    total_consomme: Decimal
    total_disponible: Decimal
    pourcentage_global: float
    nombre_directions: int