# app/routes/anomalie_routes.py
from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session
from typing import List, Optional, Annotated
import math
from typing import Dict, Any
from datetime import datetime
from app.core.database import get_db
from app.core.auth_dependencies import get_current_directeur
from app.models.models import Directeur
from app.services.anomaly_gestion import AnomalieService
from app.schemas.anomaly_gestion import (
    AnomalieResponse,
    AnomalieDetailResponse,
    AnomalieCreate,
    AnomalieUpdate,
    AnomalieMarquerVue,
    AnomalieAction,
    AnomalieListResponse,
    AnomalieStatsResponse,
    AnomalieFilters,
    AnomaliesBulkAction,
    AnomaliesBulkResponse,
    StatutAnomalie,
    PrioriteAnomalie,
    TypeAnomalie,
    AnomalieCommentaire
)

router = APIRouter(
    prefix="/anomalies/gestion",
    tags=["Anomalies"],
    responses={404: {"description": "Not found"}},
)

# IMPORTANT: Specific routes must come BEFORE parameterized routes

@router.get("/stats", response_model=AnomalieStatsResponse)
async def get_anomalies_stats(
    db: Annotated[Session, Depends(get_db)],
    directeur: Annotated[Directeur, Depends(get_current_directeur)]
):
    """
    Obtenir les statistiques des anomalies
    """
    try:
        service = AnomalieService(db)
        stats = service.get_anomalies_stats(directeur.id)
        
        return AnomalieStatsResponse(**stats)
        
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Erreur lors de la récupération des statistiques: {str(e)}"
        )

@router.get("/recentes", response_model=List[AnomalieResponse])
async def get_anomalies_recentes(
    db: Annotated[Session, Depends(get_db)],
    directeur: Annotated[Directeur, Depends(get_current_directeur)],
    limit: int = Query(10, ge=1, le=50, description="Nombre d'anomalies à récupérer")
):
    """
    Récupérer les anomalies les plus récentes
    """
    try:
        service = AnomalieService(db)
        anomalies = service.get_anomalies_recentes(directeur.id, limit)
        
        return [AnomalieResponse.from_orm(anomalie) for anomalie in anomalies]
        
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Erreur lors de la récupération des anomalies récentes: {str(e)}"
        )

@router.get("/critiques", response_model=List[AnomalieResponse])
async def get_anomalies_critiques(
    db: Annotated[Session, Depends(get_db)],
    directeur: Annotated[Directeur, Depends(get_current_directeur)]
):
    """
    Récupérer les anomalies critiques non résolues
    """
    try:
        service = AnomalieService(db)
        anomalies = service.get_anomalies_critiques(directeur.id)
        
        return [AnomalieResponse.from_orm(anomalie) for anomalie in anomalies]
        
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Erreur lors de la récupération des anomalies critiques: {str(e)}"
        )

@router.get("/types/list")
async def get_types_anomalies():
    """
    Récupérer la liste des types d'anomalies disponibles
    """
    return {
        "types": [
            {"value": type_anomalie.value, "label": type_anomalie.value.replace("_", " ").title()}
            for type_anomalie in TypeAnomalie
        ]
    }

@router.get("/statuts/list")
async def get_statuts_anomalies():
    """
    Récupérer la liste des statuts d'anomalies disponibles
    """
    return {
        "statuts": [
            {"value": statut.value, "label": statut.value.replace("_", " ").title()}
            for statut in StatutAnomalie
        ]
    }

@router.get("/priorites/list")
async def get_priorites_anomalies():
    """
    Récupérer la liste des priorités d'anomalies disponibles
    """
    return {
        "priorites": [
            {"value": priorite.value, "label": priorite.value.replace("_", " ").title()}
            for priorite in PrioriteAnomalie
        ]
    }

@router.post("/bulk-action", response_model=AnomaliesBulkResponse)
async def bulk_action_anomalies(
    action_data: AnomaliesBulkAction,
    db: Annotated[Session, Depends(get_db)],
    directeur: Annotated[Directeur, Depends(get_current_directeur)]
):
    """
    Effectuer une action en lot sur plusieurs anomalies
    """
    try:
        service = AnomalieService(db)
        result = service.bulk_action(action_data, directeur.id)
        
        return AnomaliesBulkResponse(**result)
        
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Erreur lors de l'action en lot: {str(e)}"
        )

@router.get("/", response_model=AnomalieListResponse)
async def get_anomalies(
    db: Annotated[Session, Depends(get_db)],
    directeur: Annotated[Directeur, Depends(get_current_directeur)],
    page: int = Query(1, ge=1, description="Numéro de page"),
    per_page: int = Query(20, ge=1, le=100, description="Nombre d'éléments par page"),
    sort_by: str = Query("dateDetection", description="Champ de tri"),
    sort_order: str = Query("desc", regex="^(asc|desc)$", description="Ordre de tri"),
    type: Optional[str] = Query(None, description="Filtrer par type"),
    statut: Optional[StatutAnomalie] = Query(None, description="Filtrer par statut"),
    priorite: Optional[PrioriteAnomalie] = Query(None, description="Filtrer par priorité"),
    mission_id: Optional[int] = Query(None, description="Filtrer par mission"),
    date_debut: Optional[str] = Query(None, description="Date de début (YYYY-MM-DD)"),
    date_fin: Optional[str] = Query(None, description="Date de fin (YYYY-MM-DD)")
):
    """
    Récupérer la liste des anomalies pour le directeur connecté
    """
    try:
        # Créer le service
        service = AnomalieService(db)
        
        # Construire les filtres
        filters = AnomalieFilters(
            type=type,
            statut=statut,
            priorite=priorite,
            mission_id=mission_id,
            date_debut=date_debut,
            date_fin=date_fin
        )
        
        # Récupérer les anomalies
        anomalies, total = service.get_anomalies_by_directeur(
            directeur_id=directeur.id,
            filters=filters,
            page=page,
            per_page=per_page,
            sort_by=sort_by,
            sort_order=sort_order
        )
        
        # Calculer les informations de pagination
        total_pages = math.ceil(total / per_page)
        
        return AnomalieListResponse(
            anomalies=[AnomalieResponse.from_orm(anomalie) for anomalie in anomalies],
            total=total,
            page=page,
            per_page=per_page,
            total_pages=total_pages
        )
        
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Erreur lors de la récupération des anomalies: {str(e)}"
        )

@router.post("/", response_model=AnomalieResponse, status_code=status.HTTP_201_CREATED)
async def create_anomalie(
    anomalie_data: AnomalieCreate,
    db: Annotated[Session, Depends(get_db)],
    directeur: Annotated[Directeur, Depends(get_current_directeur)]
):
    """
    Créer une nouvelle anomalie
    """
    try:
        service = AnomalieService(db)
        anomalie = service.create_anomalie(anomalie_data, directeur.id)
        
        return AnomalieResponse.from_orm(anomalie)
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Erreur lors de la création de l'anomalie: {str(e)}"
        )

# NOW the parameterized routes can go here

@router.get("/{anomalie_id}", response_model=AnomalieDetailResponse)
async def get_anomalie_detail(
    anomalie_id: int,
    db: Annotated[Session, Depends(get_db)],
    directeur: Annotated[Directeur, Depends(get_current_directeur)]
):
    """
    Récupérer les détails d'une anomalie spécifique
    """
    try:
        service = AnomalieService(db)
        anomalie = service.get_anomalie_by_id(anomalie_id, directeur.id)
        
        if not anomalie:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Anomalie non trouvée"
            )
        
        return AnomalieDetailResponse.from_orm(anomalie)
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Erreur lors de la récupération de l'anomalie: {str(e)}"
        )

@router.put("/{anomalie_id}", response_model=AnomalieResponse)
async def update_anomalie(
    anomalie_id: int,
    update_data: AnomalieUpdate,
    db: Annotated[Session, Depends(get_db)],
    directeur: Annotated[Directeur, Depends(get_current_directeur)]
):
    """
    Mettre à jour une anomalie
    """
    try:
        service = AnomalieService(db)
        anomalie = service.update_anomalie(anomalie_id, update_data, directeur.id)
        
        return AnomalieResponse.from_orm(anomalie)
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Erreur lors de la mise à jour de l'anomalie: {str(e)}"
        )

@router.delete("/{anomalie_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_anomalie(
    anomalie_id: int,
    db: Annotated[Session, Depends(get_db)],
    directeur: Annotated[Directeur, Depends(get_current_directeur)]
):
    """
    Supprimer une anomalie
    """
    try:
        service = AnomalieService(db)
        service.delete_anomalie(anomalie_id, directeur.id)
        
        return None
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Erreur lors de la suppression de l'anomalie: {str(e)}"
        )

@router.post("/{anomalie_id}/marquer-vue", response_model=AnomalieResponse)
async def marquer_anomalie_vue(
    anomalie_id: int,
    data: AnomalieMarquerVue,
    db: Annotated[Session, Depends(get_db)],
    directeur: Annotated[Directeur, Depends(get_current_directeur)]
):
    """
    Marquer une anomalie comme vue
    """
    try:
        service = AnomalieService(db)
        anomalie = service.marquer_comme_vue(anomalie_id, directeur.id, data.commentaire)
        
        return AnomalieResponse.from_orm(anomalie)
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Erreur lors du marquage de l'anomalie: {str(e)}"
        )

@router.post("/{anomalie_id}/resoudre", response_model=AnomalieResponse)
async def resoudre_anomalie(
    anomalie_id: int,
    data: AnomalieAction,
    db: Annotated[Session, Depends(get_db)],
    directeur: Annotated[Directeur, Depends(get_current_directeur)]
):
    """
    Marquer une anomalie comme résolue
    """
    try:
        service = AnomalieService(db)
        anomalie = service.resoudre_anomalie(anomalie_id, directeur.id, data.commentaire)
        
        return AnomalieResponse.from_orm(anomalie)
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Erreur lors de la résolution de l'anomalie: {str(e)}"
        )

@router.post("/{anomalie_id}/ignorer", response_model=AnomalieResponse)
async def ignorer_anomalie(
    anomalie_id: int,
    data: AnomalieAction,
    db: Annotated[Session, Depends(get_db)],
    directeur: Annotated[Directeur, Depends(get_current_directeur)]
):
    """
    Marquer une anomalie comme ignorée
    """
    try:
        service = AnomalieService(db)
        anomalie = service.ignorer_anomalie(anomalie_id, directeur.id, data.commentaire)
        
        return AnomalieResponse.from_orm(anomalie)
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Erreur lors de l'ignorance de l'anomalie: {str(e)}"
        )

@router.put("/{anomalie_id}/priorite", response_model=AnomalieResponse)
async def changer_priorite_anomalie(
    anomalie_id: int,
    priorite_data: Dict[str, Any],  # {"priorite": "CRITIQUE", "commentaire": "..."}
    db: Annotated[Session, Depends(get_db)],
    directeur: Annotated[Directeur, Depends(get_current_directeur)]
):
    """
    Changer la priorité d'une anomalie
    """
    try:
        service = AnomalieService(db)
        
        # Validation de la priorité
        try:
            nouvelle_priorite = PrioriteAnomalie(priorite_data["priorite"])
        except (KeyError, ValueError):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Priorité invalide"
            )
        
        anomalie = service.changer_priorite(
            anomalie_id, 
            directeur.id, 
            nouvelle_priorite,
            priorite_data.get("commentaire")
        )
        
        return AnomalieResponse.from_orm(anomalie)
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Erreur lors du changement de priorité: {str(e)}"
        )

@router.post("/{anomalie_id}/commentaire", response_model=AnomalieResponse)
async def ajouter_commentaire(
    anomalie_id: int,
    commentaire_data: AnomalieCommentaire,
    db: Annotated[Session, Depends(get_db)],
    directeur: Annotated[Directeur, Depends(get_current_directeur)]
):
    """
    Ajouter un commentaire à une anomalie
    """
    try:
        service = AnomalieService(db)
        anomalie = service.ajouter_commentaire(
            anomalie_id, 
            directeur.id, 
            commentaire_data.commentaire
        )
        
        return AnomalieResponse.from_orm(anomalie)
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Erreur lors de l'ajout du commentaire: {str(e)}"
        )