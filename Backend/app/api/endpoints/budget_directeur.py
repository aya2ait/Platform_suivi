from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.auth_dependencies import get_current_directeur
from app.models.models import Directeur
from app.services import budget_directeur
from app.schemas.budget_directeur import (
    BudgetMensuelResponse, 
    StatistiquesBudget, 
    ConsommationMission,
    BudgetMensuelUpdate
)

router = APIRouter(prefix="/budget-directeur", tags=["Budget Directeur"])

# ====================================================================
# Endpoints - LECTURE pour les directeurs
# ====================================================================

@router.get("/", response_model=List[BudgetMensuelResponse])
async def get_budgets_directeur(
    annee: Optional[int] = Query(None, description="Filtrer par année"),
    mois: Optional[int] = Query(None, ge=1, le=12, description="Filtrer par mois"),
    current_directeur: Directeur = Depends(get_current_directeur),
    db: Session = Depends(get_db)
):
    """
    Récupérer tous les budgets mensuels de la direction du directeur connecté
    """
    return budget_directeur.get_budgets_by_direction(
        db,
        current_directeur.direction_id,
        annee,
        mois
    )

@router.get("/statistiques", response_model=StatistiquesBudget)
async def get_statistiques_budget(
    annee: Optional[int] = Query(None, description="Année pour les statistiques"),
    current_directeur: Directeur = Depends(get_current_directeur),
    db: Session = Depends(get_db)
):
    """
    Obtenir les statistiques globales du budget de la direction
    """
    return budget_directeur.get_budget_statistics_by_direction(
        db,
        current_directeur.direction_id,
        annee
    )

@router.get("/{budget_id}", response_model=BudgetMensuelResponse)
async def get_budget_detail(
    budget_id: int,
    current_directeur: Directeur = Depends(get_current_directeur),
    db: Session = Depends(get_db)
):
    """
    Obtenir le détail d'un budget mensuel spécifique
    """
    budget = budget_directeur.get_budget_detail_by_id(
        db,
        budget_id,
        current_directeur.direction_id
    )
    if not budget:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Budget mensuel non trouvé"
        )
    return budget

@router.get("/{budget_id}/consommations", response_model=List[ConsommationMission])
async def get_consommations_budget(
    budget_id: int,
    current_directeur: Directeur = Depends(get_current_directeur),
    db: Session = Depends(get_db)
):
    """
    Obtenir le détail des consommations d'un budget mensuel
    """
    consumptions = budget_directeur.get_budget_consumptions(
        db,
        budget_id,
        current_directeur.id
    )
    if consumptions is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Budget mensuel non trouvé"
        )
    return consumptions

# ====================================================================
# Endpoints - MODIFICATION pour les directeurs
# ====================================================================

@router.put("/{budget_id}", response_model=BudgetMensuelResponse)
async def update_budget_initial(
    budget_id: int,
    budget_update: BudgetMensuelUpdate,
    current_directeur: Directeur = Depends(get_current_directeur),
    db: Session = Depends(get_db)
):
    """
    Modifier le montant alloué d'un budget mensuel.
    Seul le directeur de la direction peut modifier le montant alloué initial.
    Le montant consommé ne peut pas être modifié directement (il est calculé automatiquement).
    """
    # Vérifier si le budget peut être modifié
    can_modify, reason = budget_directeur.can_modify_budget(
        db, 
        budget_id, 
        current_directeur.direction_id
    )
    
    if not can_modify:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=reason
        )

    try:
        # Effectuer la mise à jour
        updated_budget = budget_directeur.update_budget_initial(
            db,
            budget_id,
            current_directeur.direction_id,
            budget_update
        )
        
        if not updated_budget:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Budget mensuel non trouvé"
            )
        
        return updated_budget
    
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e)
        )
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Erreur lors de la mise à jour du budget"
        )

@router.get("/{budget_id}/can-modify")
async def check_budget_modification_rights(
    budget_id: int,
    current_directeur: Directeur = Depends(get_current_directeur),
    db: Session = Depends(get_db)
):
    """
    Vérifier si le directeur peut modifier ce budget
    """
    can_modify, reason = budget_directeur.can_modify_budget(
        db, 
        budget_id, 
        current_directeur.direction_id
    )
    
    return {
        "can_modify": can_modify,
        "reason": reason,
        "budget_id": budget_id,
        "direction_id": current_directeur.direction_id
    }