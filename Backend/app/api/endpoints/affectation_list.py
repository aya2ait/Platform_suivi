# app/routers/affectation_list.py
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from typing import List, Optional, Annotated
import math

from app.core.database import get_db
from app.core.auth_dependencies import get_current_directeur
from app.models.models import Directeur, Collaborateur, Mission
from app.schemas.affectation_list import (
    AffectationResponse,
    AffectationListResponse,
    AffectationFilters,
    ValidationAffectation,
    CollaborateurInAffectation,
    MissionInAffectation
)
from app.services.affectation_list import AffectationService

# Changed prefix to avoid conflict
router = APIRouter(prefix="/api/affectations", tags=["affectations"])

@router.get("/list/statistics")
async def get_affectations_statistics(
    current_directeur: Annotated[Directeur, Depends(get_current_directeur)] = None,
    db: Annotated[Session, Depends(get_db)] = None
):
    """
    Obtenir les statistiques des affectations pour le directeur connecté
    """
    stats = AffectationService.get_affectations_statistics(
        db=db,
        directeur_id=current_directeur.id
    )
    
    return {
        "message": "Statistiques des affectations récupérées avec succès",
        "data": stats
    }

@router.get("/list/collaborateurs", response_model=List[CollaborateurInAffectation])
async def get_collaborateurs_with_affectations(
    current_directeur: Annotated[Directeur, Depends(get_current_directeur)] = None,
    db: Annotated[Session, Depends(get_db)] = None
):
    """
    Récupérer la liste des collaborateurs ayant des affectations 
    pour les missions du directeur
    """
    collaborateurs = AffectationService.get_collaborateurs_by_directeur(
        db=db,
        directeur_id=current_directeur.id
    )
    
    return collaborateurs

@router.get("/list/missions", response_model=List[MissionInAffectation])
async def get_missions_with_affectations(
    current_directeur: Annotated[Directeur, Depends(get_current_directeur)] = None,
    db: Annotated[Session, Depends(get_db)] = None
):
    """
    Récupérer les missions du directeur qui ont des affectations
    """
    missions = AffectationService.get_missions_by_directeur(
        db=db,
        directeur_id=current_directeur.id
    )
    
    return missions

# Main list route - now explicit path
@router.get("/liste", response_model=AffectationListResponse)
async def get_affectations(
    page: int = Query(1, ge=1, description="Numéro de page"),
    size: int = Query(20, ge=1, le=100, description="Nombre d'éléments par page"),
    statut_validation: Optional[str] = Query(None, description="Filtrer par statut de validation"),
    date_debut: Optional[str] = Query(None, description="Date de début (YYYY-MM-DD)"),
    date_fin: Optional[str] = Query(None, description="Date de fin (YYYY-MM-DD)"),
    collaborateur_id: Optional[int] = Query(None, description="ID du collaborateur"),
    mission_id: Optional[int] = Query(None, description="ID de la mission"),
    current_directeur: Annotated[Directeur, Depends(get_current_directeur)] = None,
    db: Annotated[Session, Depends(get_db)] = None
):
    """
    Récupérer les affectations pour les missions du directeur connecté
    """
    # Construire les filtres
    filters = AffectationFilters(
        statut_validation=statut_validation,
        collaborateur_id=collaborateur_id,
        mission_id=mission_id
    )
    
    # Conversion des dates si fournies
    if date_debut:
        try:
            from datetime import datetime
            filters.date_debut = datetime.fromisoformat(date_debut)
        except ValueError:
            raise HTTPException(
                status_code=400,
                detail="Format de date_debut invalide. Utilisez YYYY-MM-DD"
            )
    
    if date_fin:
        try:
            from datetime import datetime
            filters.date_fin = datetime.fromisoformat(date_fin)
        except ValueError:
            raise HTTPException(
                status_code=400,
                detail="Format de date_fin invalide. Utilisez YYYY-MM-DD"
            )
    
    # Récupérer les affectations
    affectations, total = AffectationService.get_affectations_by_directeur(
        db=db,
        directeur_id=current_directeur.id,
        page=page,
        size=size,
        filters=filters
    )
    
    # Calculer le nombre total de pages
    total_pages = math.ceil(total / size) if total > 0 else 0
    
    return AffectationListResponse(
        affectations=affectations,
        total=total,
        page=page,
        size=size,
        total_pages=total_pages
    )

# Parameterized route - now clearly separated
@router.get("/{affectation_id}", response_model=AffectationResponse)
async def get_affectation_by_id(
    affectation_id: int,
    current_directeur: Annotated[Directeur, Depends(get_current_directeur)] = None,
    db: Annotated[Session, Depends(get_db)] = None
):
    """
    Récupérer une affectation spécifique
    """
    affectation = AffectationService.get_affectation_by_id(
        db=db,
        affectation_id=affectation_id,
        directeur_id=current_directeur.id
    )
    
    if not affectation:
        raise HTTPException(
            status_code=404,
            detail="Affectation non trouvée ou vous n'avez pas l'autorisation de la consulter"
        )
    
    return affectation