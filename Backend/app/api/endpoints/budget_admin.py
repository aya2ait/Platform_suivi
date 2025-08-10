# app/routes/budget_admin.py
from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session
from typing import Annotated, Optional
from app.core.database import get_db
from app.core.auth_dependencies import require_role, RolePermissions, get_current_active_user
from app.models.models import Utilisateur
from app.services.budget_admin import BudgetService
from app.schemas.budget_admin import (
    BudgetMensuelCreate,
    BudgetMensuelUpdate, 
    BudgetMensuelResponse,
    BudgetMensuelListResponse,
    BudgetStatsResponse
)

router = APIRouter(prefix="/budgets", tags=["Budget Mensuel"])

# Dépendance pour s'assurer que seuls les admins accèdent aux routes
RequireAdmin = Annotated[Utilisateur, Depends(require_role(RolePermissions.ADMIN))]

@router.post("/", response_model=BudgetMensuelResponse, status_code=status.HTTP_201_CREATED)
async def create_budget(
    budget_data: BudgetMensuelCreate,
    db: Annotated[Session, Depends(get_db)],
    current_user: RequireAdmin
):
    """Créer un nouveau budget mensuel (Admin uniquement)"""
    budget = BudgetService.create_budget(db, budget_data)
    return BudgetService.format_budget_response(budget)

@router.get("/", response_model=BudgetMensuelListResponse)
async def get_budgets(
    db: Annotated[Session, Depends(get_db)],
    current_user: RequireAdmin,
    page: int = Query(1, ge=1, description="Numéro de page"),
    per_page: int = Query(20, ge=1, le=100, description="Éléments par page"),
    direction_id: Optional[int] = Query(None, description="Filtrer par direction"),
    mois: Optional[int] = Query(None, ge=1, le=12, description="Filtrer par mois"),
    annee: Optional[int] = Query(None, ge=2020, description="Filtrer par année")
):
    """Récupérer la liste des budgets mensuels avec pagination (Admin uniquement)"""
    budgets, total = BudgetService.get_budgets_paginated(
        db, page, per_page, direction_id, mois, annee
    )
    
    budget_responses = [
        BudgetService.format_budget_response(budget) for budget in budgets
    ]
    
    return BudgetMensuelListResponse(
        budgets=budget_responses,
        total=total,
        page=page,
        per_page=per_page
    )

@router.get("/stats", response_model=BudgetStatsResponse)
async def get_budget_stats(
    db: Annotated[Session, Depends(get_db)],
    current_user: RequireAdmin,
    annee: Optional[int] = Query(None, ge=2020, description="Statistiques pour une année spécifique")
):
    """Obtenir les statistiques globales des budgets (Admin uniquement)"""
    return BudgetService.get_budget_stats(db, annee)

@router.get("/{budget_id}", response_model=BudgetMensuelResponse)
async def get_budget(
    budget_id: int,
    db: Annotated[Session, Depends(get_db)],
    current_user: RequireAdmin
):
    """Récupérer un budget spécifique (Admin uniquement)"""
    budget = BudgetService.get_budget_by_id(db, budget_id)
    if not budget:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Budget non trouvé"
        )
    
    return BudgetService.format_budget_response(budget)

@router.put("/{budget_id}", response_model=BudgetMensuelResponse)
async def update_budget(
    budget_id: int,
    budget_update: BudgetMensuelUpdate,
    db: Annotated[Session, Depends(get_db)],
    current_user: RequireAdmin
):
    """Mettre à jour un budget mensuel (Admin uniquement)"""
    budget = BudgetService.update_budget(db, budget_id, budget_update)
    return BudgetService.format_budget_response(budget)

@router.delete("/{budget_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_budget(
    budget_id: int,
    db: Annotated[Session, Depends(get_db)],
    current_user: RequireAdmin
):
    """Supprimer un budget mensuel (Admin uniquement)"""
    BudgetService.delete_budget(db, budget_id)
    return None