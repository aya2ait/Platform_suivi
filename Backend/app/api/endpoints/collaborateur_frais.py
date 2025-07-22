# app/routers/collaborateur_frais.py
from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session
from typing import Annotated, Optional
from app.core.database import get_db
from app.core.collaborateur_auth import get_current_collaborateur, can_read_own_missions
from app.models.models import Collaborateur, Utilisateur
from app.schemas.collaborateur_frais import (
    FraisSaisieRequest, FraisSaisieResponse,
    CollaborateurMissionsListResponse, MissionCollaborateurInfo,
    TauxIndemniteInfo
)
from app.services.collaborateur_frais_service import CollaborateurFraisService

router = APIRouter(prefix="/api/collaborateur/frais", tags=["Collaborateur - Frais"])

@router.get("/mes-missions", response_model=CollaborateurMissionsListResponse)
async def get_mes_missions(
    db: Annotated[Session, Depends(get_db)],
    current_collaborateur: Annotated[Collaborateur, Depends(get_current_collaborateur)],
    statut: Optional[str] = Query(None, description="Filtrer par statut de mission")
):
    """
    Récupère la liste des missions du collaborateur connecté
    """
    return CollaborateurFraisService.get_collaborateur_missions(
        db, current_collaborateur, statut
    )

@router.get("/mission/{mission_id}", response_model=MissionCollaborateurInfo)
async def get_mission_details(
    mission_id: int,
    db: Annotated[Session, Depends(get_db)],
    current_collaborateur: Annotated[Collaborateur, Depends(get_current_collaborateur)]
):
    """
    Récupère les détails d'une mission spécifique pour le collaborateur
    """
    return CollaborateurFraisService.get_mission_details_for_collaborateur(
        db, mission_id, current_collaborateur
    )

@router.get("/mes-taux-indemnite", response_model=TauxIndemniteInfo)
async def get_mes_taux_indemnite(
    db: Annotated[Session, Depends(get_db)],
    current_collaborateur: Annotated[Collaborateur, Depends(get_current_collaborateur)]
):
    """
    Récupère les taux d'indemnité du collaborateur connecté
    """
    return CollaborateurFraisService.get_taux_indemnite_collaborateur(
        db, current_collaborateur
    )

@router.post("/mission/{mission_id}/saisir", response_model=FraisSaisieResponse)
async def saisir_frais_mission(
    mission_id: int,
    frais_data: FraisSaisieRequest,
    db: Annotated[Session, Depends(get_db)],
    current_collaborateur: Annotated[Collaborateur, Depends(get_current_collaborateur)]
):
    """
    Saisie des frais pour une mission terminée
    """
    return CollaborateurFraisService.saisir_frais_mission(
        db, mission_id, current_collaborateur, frais_data
    )

@router.put("/mission/{mission_id}/modifier", response_model=FraisSaisieResponse)
async def modifier_frais_mission(
    mission_id: int,
    frais_data: FraisSaisieRequest,
    db: Annotated[Session, Depends(get_db)],
    current_collaborateur: Annotated[Collaborateur, Depends(get_current_collaborateur)]
):
    """
    Modifie les frais déjà saisis pour une mission
    """
    return CollaborateurFraisService.saisir_frais_mission(
        db, mission_id, current_collaborateur, frais_data
    )

@router.get("/missions/terminées", response_model=CollaborateurMissionsListResponse)
async def get_missions_terminees(
    db: Annotated[Session, Depends(get_db)],
    current_collaborateur: Annotated[Collaborateur, Depends(get_current_collaborateur)]
):
    """
    Récupère uniquement les missions terminées (statut != "CREEE")
    """
    # Récupérer toutes les missions et filtrer celles qui ne sont pas "CREEE"
    all_missions = CollaborateurFraisService.get_collaborateur_missions(db, current_collaborateur)
    
    # Filtrer les missions terminées
    missions_terminees = [
        mission for mission in all_missions.missions 
        if mission.statut != "CREEE"
    ]
    
    # Recalculer les totaux
    missions_avec_frais = sum(1 for mission in missions_terminees if mission.frais_saisis)
    montant_total = sum(mission.montant_calcule for mission in missions_terminees)
    
    return CollaborateurMissionsListResponse(
        missions=missions_terminees,
        total_missions=len(missions_terminees),
        missions_avec_frais=missions_avec_frais,
        montant_total=montant_total
    )

@router.get("/statistiques")
async def get_statistiques_frais(
    db: Annotated[Session, Depends(get_db)],
    current_collaborateur: Annotated[Collaborateur, Depends(get_current_collaborateur)]
):
    """
    Récupère les statistiques des frais du collaborateur
    """
    missions_data = CollaborateurFraisService.get_collaborateur_missions(db, current_collaborateur)
    
    total_dejeuners = sum(mission.dejeuner for mission in missions_data.missions)
    total_dinners = sum(mission.dinner for mission in missions_data.missions)
    total_accouchements = sum(mission.accouchement for mission in missions_data.missions)
    
    return {
        "total_missions": missions_data.total_missions,
        "missions_avec_frais": missions_data.missions_avec_frais,
        "montant_total": missions_data.montant_total,
        "total_dejeuners": total_dejeuners,
        "total_dinners": total_dinners,
        "total_accouchements": total_accouchements,
        "missions_en_attente": missions_data.total_missions - missions_data.missions_avec_frais
    }