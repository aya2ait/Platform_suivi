# app/api/routes/taux_indemnite_routes.py
from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session
from typing import Annotated, Optional, List
from app.core.database import get_db
from app.core.auth_dependencies import get_current_directeur, check_rate_limit
from app.models.models import Directeur
from app.services.taux_indemnite_service import TauxIndemniteService
from app.schemas.taux_indemnite_schemas import (
    TauxIndemniteCreate,
    TauxIndemniteUpdate,
    TauxIndemniteResponse,
    TauxIndemniteListResponse,
    TauxIndemniteDetailResponse
)
from app.core.exceptions import NotFoundError, ValidationError

router = APIRouter(
    prefix="/taux-indemnites",
    tags=["Taux Indemnités"],
    dependencies=[Depends(check_rate_limit)]
)

@router.post(
    "/",
    response_model=TauxIndemniteResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Créer un taux d'indemnité",
    description="Créer un nouveau taux d'indemnité pour un type de collaborateur"
)
async def create_taux_indemnite(
    taux_data: TauxIndemniteCreate,
    db: Annotated[Session, Depends(get_db)],
    current_directeur: Annotated[Directeur, Depends(get_current_directeur)]
):
    """
    Créer un nouveau taux d'indemnité.
    
    - **type_collaborateur_id**: ID du type de collaborateur (obligatoire)
    - **tauxDejeuner**: Taux pour le déjeuner (défaut: 0.00)
    - **tauxDinner**: Taux pour le dîner (défaut: 0.00)
    - **tauxAccouchement**: Taux d'hébergement (défaut: 0.00)
    """
    try:
        return TauxIndemniteService.create_taux_indemnite(db, taux_data, current_directeur)
    except NotFoundError as e:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(e))
    except ValidationError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))

@router.get(
    "/",
    response_model=TauxIndemniteListResponse,
    summary="Lister les taux d'indemnités",
    description="Récupérer la liste paginée des taux d'indemnités"
)
async def get_taux_indemnites(
    db: Annotated[Session, Depends(get_db)],
    current_directeur: Annotated[Directeur, Depends(get_current_directeur)],
    skip: int = Query(0, ge=0, description="Nombre d'éléments à ignorer"),
    limit: int = Query(100, ge=1, le=200, description="Nombre maximum d'éléments à retourner"),
    type_collaborateur_id: Optional[int] = Query(None, description="Filtrer par type de collaborateur")
):
    """
    Récupérer la liste des taux d'indemnités avec pagination.
    
    - **skip**: Nombre d'éléments à ignorer (pagination)
    - **limit**: Nombre maximum d'éléments à retourner
    - **type_collaborateur_id**: Filtrer par type de collaborateur (optionnel)
    """
    return TauxIndemniteService.get_taux_indemnites(
        db, current_directeur, skip, limit, type_collaborateur_id
    )

@router.get(
    "/{taux_id}",
    response_model=TauxIndemniteDetailResponse,
    summary="Récupérer un taux d'indemnité",
    description="Récupérer les détails d'un taux d'indemnité spécifique"
)
async def get_taux_indemnite(
    taux_id: int,
    db: Annotated[Session, Depends(get_db)],
    current_directeur: Annotated[Directeur, Depends(get_current_directeur)]
):
    """
    Récupérer les détails d'un taux d'indemnité par son ID.
    
    - **taux_id**: ID du taux d'indemnité
    """
    try:
        return TauxIndemniteService.get_taux_indemnite_by_id(db, taux_id, current_directeur)
    except NotFoundError as e:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(e))

@router.put(
    "/{taux_id}",
    response_model=TauxIndemniteResponse,
    summary="Mettre à jour un taux d'indemnité",
    description="Mettre à jour un taux d'indemnité existant"
)
async def update_taux_indemnite(
    taux_id: int,
    taux_data: TauxIndemniteUpdate,
    db: Annotated[Session, Depends(get_db)],
    current_directeur: Annotated[Directeur, Depends(get_current_directeur)]
):
    """
    Mettre à jour un taux d'indemnité existant.
    
    - **taux_id**: ID du taux d'indemnité à modifier
    - **taux_data**: Données à mettre à jour (tous les champs sont optionnels)
    """
    try:
        return TauxIndemniteService.update_taux_indemnite(db, taux_id, taux_data, current_directeur)
    except NotFoundError as e:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(e))
    except ValidationError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))

@router.delete(
    "/{taux_id}",
    summary="Supprimer un taux d'indemnité",
    description="Supprimer un taux d'indemnité (seulement s'il n'est pas utilisé)"
)
async def delete_taux_indemnite(
    taux_id: int,
    db: Annotated[Session, Depends(get_db)],
    current_directeur: Annotated[Directeur, Depends(get_current_directeur)]
):
    """
    Supprimer un taux d'indemnité.
    
    - **taux_id**: ID du taux d'indemnité à supprimer
    
    Note: La suppression n'est possible que si aucun collaborateur n'utilise ce taux.
    """
    try:
        return TauxIndemniteService.delete_taux_indemnite(db, taux_id, current_directeur)
    except NotFoundError as e:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(e))
    except ValidationError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))

@router.get(
    "/types-collaborateurs/options",
    response_model=List[dict],
    summary="Types de collaborateurs disponibles",
    description="Récupérer la liste des types de collaborateurs pour les formulaires"
)
async def get_types_collaborateurs_options(
    db: Annotated[Session, Depends(get_db)],
    current_directeur: Annotated[Directeur, Depends(get_current_directeur)]
):
    """
    Récupérer la liste des types de collaborateurs disponibles.
    Utile pour populer les formulaires de création/modification.
    """
    return TauxIndemniteService.get_types_collaborateurs(db)