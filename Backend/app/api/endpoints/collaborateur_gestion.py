# app/routes/collaborateur_routes.py
from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session
from typing import Annotated, Optional
import math

from app.core.database import get_db
from app.core.auth_dependencies import get_current_directeur, can_read_mission
from app.models.models import Directeur
from app.services.collaborateur_gestion import CollaborateurService
from app.schemas.collaborateur_gestion import (
    CollaborateurCreate, CollaborateurUpdate, CollaborateurResponse,
    CollaborateurListResponse, CollaborateurFilter, CollaborateurStats,
    TypeCollaborateurSelectOption, TauxIndemniteSelectOption,
    CollaborateurSelectOption
)

router = APIRouter(prefix="/collaborateurs/gestion", tags=["Collaborateurs"])

# ====================================================================
# Endpoints CRUD principaux
# ====================================================================

@router.get("/", response_model=CollaborateurListResponse)
async def get_collaborateurs(
    page: int = Query(1, ge=1, description="Numéro de page"),
    size: int = Query(10, ge=1, le=100, description="Taille de la page"),
    nom: Optional[str] = Query(None, description="Filtrer par nom"),
    matricule: Optional[str] = Query(None, description="Filtrer par matricule"),
    type_collaborateur_id: Optional[int] = Query(None, description="Filtrer par type"),
    disponible: Optional[bool] = Query(None, description="Filtrer par disponibilité"),
    search: Optional[str] = Query(None, description="Recherche globale"),
    directeur: Annotated[Directeur, Depends(get_current_directeur)] = None,
    db: Annotated[Session, Depends(get_db)] = None
):
    """Obtenir la liste des collaborateurs de la direction du directeur connecté"""
    try:
        service = CollaborateurService(db)
        
        # Construire les filtres
        filters = CollaborateurFilter(
            nom=nom,
            matricule=matricule,
            type_collaborateur_id=type_collaborateur_id,
            disponible=disponible,
            search=search
        )
        
        collaborateurs, total = service.get_collaborateurs_by_direction(
            directeur, filters, page, size
        )
        
        # Calculer le nombre de pages
        pages = math.ceil(total / size) if total > 0 else 1
        
        return CollaborateurListResponse(
            collaborateurs=collaborateurs,
            total=total,
            page=page,
            size=size,
            pages=pages
        )
        
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Erreur lors de la récupération des collaborateurs: {str(e)}"
        )

@router.post("/", response_model=CollaborateurResponse, status_code=status.HTTP_201_CREATED)
async def create_collaborateur(
    collaborateur_data: CollaborateurCreate,
    directeur: Annotated[Directeur, Depends(get_current_directeur)] = None,
    db: Annotated[Session, Depends(get_db)] = None
):
    """Créer un nouveau collaborateur dans la direction du directeur connecté"""
    try:
        service = CollaborateurService(db)
        collaborateur = service.create_collaborateur(collaborateur_data, directeur)
        return collaborateur
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Erreur lors de la création du collaborateur: {str(e)}"
        )

@router.get("/{collaborateur_id}", response_model=CollaborateurResponse)
async def get_collaborateur(
    collaborateur_id: int,
    directeur: Annotated[Directeur, Depends(get_current_directeur)] = None,
    db: Annotated[Session, Depends(get_db)] = None
):
    """Obtenir un collaborateur par son ID"""
    try:
        service = CollaborateurService(db)
        collaborateur = service.get_collaborateur_by_id(collaborateur_id, directeur)
        return collaborateur
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Erreur lors de la récupération du collaborateur: {str(e)}"
        )

@router.put("/{collaborateur_id}", response_model=CollaborateurResponse)
async def update_collaborateur(
    collaborateur_id: int,
    collaborateur_data: CollaborateurUpdate,
    directeur: Annotated[Directeur, Depends(get_current_directeur)] = None,
    db: Annotated[Session, Depends(get_db)] = None
):
    """Mettre à jour un collaborateur"""
    try:
        service = CollaborateurService(db)
        collaborateur = service.update_collaborateur(collaborateur_id, collaborateur_data, directeur)
        return collaborateur
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Erreur lors de la mise à jour du collaborateur: {str(e)}"
        )

@router.delete("/{collaborateur_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_collaborateur(
    collaborateur_id: int,
    directeur: Annotated[Directeur, Depends(get_current_directeur)] = None,
    db: Annotated[Session, Depends(get_db)] = None
):
    """Supprimer un collaborateur"""
    try:
        service = CollaborateurService(db)
        service.delete_collaborateur(collaborateur_id, directeur)
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Erreur lors de la suppression du collaborateur: {str(e)}"
        )

# ====================================================================
# Endpoints utilitaires
# ====================================================================

@router.patch("/{collaborateur_id}/toggle-availability", response_model=CollaborateurResponse)
async def toggle_collaborateur_availability(
    collaborateur_id: int,
    directeur: Annotated[Directeur, Depends(get_current_directeur)] = None,
    db: Annotated[Session, Depends(get_db)] = None
):
    """Basculer la disponibilité d'un collaborateur"""
    try:
        service = CollaborateurService(db)
        collaborateur = service.toggle_availability(collaborateur_id, directeur)
        return collaborateur
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Erreur lors de la modification de la disponibilité: {str(e)}"
        )

@router.get("/disponibles/list", response_model=list[CollaborateurSelectOption])
async def get_collaborateurs_disponibles(
    directeur: Annotated[Directeur, Depends(get_current_directeur)] = None,
    db: Annotated[Session, Depends(get_db)] = None
):
    """Obtenir la liste des collaborateurs disponibles pour les sélections"""
    try:
        service = CollaborateurService(db)
        collaborateurs = service.get_collaborateurs_disponibles(directeur)
        
        return [
            CollaborateurSelectOption(
                id=c.id,
                nom=c.nom,
                matricule=c.matricule,
                disponible=c.disponible
            ) for c in collaborateurs
        ]
        
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Erreur lors de la récupération des collaborateurs disponibles: {str(e)}"
        )

# ====================================================================
# Endpoint de statistiques
# ====================================================================

@router.get("/analytics/stats", response_model=CollaborateurStats)
async def get_collaborateur_stats(
    directeur: Annotated[Directeur, Depends(get_current_directeur)] = None,
    db: Annotated[Session, Depends(get_db)] = None
):
    """Obtenir les statistiques des collaborateurs de la direction"""
    try:
        service = CollaborateurService(db)
        stats = service.get_collaborateur_stats(directeur)
        
        return CollaborateurStats(**stats)
        
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Erreur lors de la récupération des statistiques: {str(e)}"
        )

# ====================================================================
# Endpoints pour les données de référence
# ====================================================================

@router.get("/reference/types-collaborateur", response_model=list[TypeCollaborateurSelectOption])
async def get_types_collaborateur(
    directeur: Annotated[Directeur, Depends(get_current_directeur)] = None,
    db: Annotated[Session, Depends(get_db)] = None
):
    """Obtenir la liste des types de collaborateurs"""
    try:
        service = CollaborateurService(db)
        types = service.get_types_collaborateur()
        
        return [
            TypeCollaborateurSelectOption(
                id=t.id,
                nom=t.nom
            ) for t in types
        ]
        
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Erreur lors de la récupération des types de collaborateurs: {str(e)}"
        )

@router.get("/reference/taux-indemnites", response_model=list[TauxIndemniteSelectOption])
async def get_taux_indemnites(
    type_collaborateur_id: Optional[int] = Query(None, description="Filtrer par type de collaborateur"),
    directeur: Annotated[Directeur, Depends(get_current_directeur)] = None,
    db: Annotated[Session, Depends(get_db)] = None
):
    """Obtenir la liste des taux d'indemnités"""
    try:
        service = CollaborateurService(db)
        taux = service.get_taux_indemnites_by_type(type_collaborateur_id)
        
        return [
            TauxIndemniteSelectOption(
                id=t.id,
                type_collaborateur_nom=t.type_collaborateur_rel.nom,
                tauxDejeuner=float(t.tauxDejeuner),
                tauxDinner=float(t.tauxDinner),
                tauxAccouchement=float(t.tauxAccouchement)
            ) for t in taux
        ]
        
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Erreur lors de la récupération des taux d'indemnités: {str(e)}"
        )