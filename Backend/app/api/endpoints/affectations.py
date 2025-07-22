# app/api/routes/affectations.py
from typing import Annotated
from fastapi import APIRouter, Depends, HTTPException, status, Path, Query
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.auth_dependencies import get_current_directeur
from app.models.models import Directeur
from app.services.affectation_service import AffectationService
from app.schemas.affectation_schemas import (
    AffectationUpdateRequest,
    AffectationUpdateResponse,
    AffectationDetailResponse
)

router = APIRouter(
    prefix="/affectations",
    tags=["Affectations"],
    responses={404: {"description": "Not found"}}
)

@router.get(
    "/{affectation_id}",
    response_model=AffectationDetailResponse,
    summary="Récupérer les détails d'une affectation",
    description="Permet à un directeur de consulter les détails d'une affectation de ses missions"
)
async def get_affectation_details(
    affectation_id: Annotated[int, Path(description="ID de l'affectation", gt=0)],
    db: Annotated[Session, Depends(get_db)],
    current_directeur: Annotated[Directeur, Depends(get_current_directeur)]
) -> AffectationDetailResponse:
    """
    Récupérer les détails complets d'une affectation.
    
    **Permissions requises:** Rôle Directeur
    **Restrictions:** Le directeur ne peut consulter que les affectations des missions qu'il a créées
    
    **Retourne:**
    - Détails de l'affectation avec informations du collaborateur et de la mission
    - Taux d'indemnités appliqués
    - Calcul détaillé du montant
    """
    try:
        service = AffectationService(db)
        return service.get_affectation_details(affectation_id, current_directeur)
    
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Erreur inattendue: {str(e)}"
        )

@router.patch(
    "/{affectation_id}",
    response_model=AffectationUpdateResponse,
    summary="Modifier une affectation",
    description="Permet à un directeur de modifier les indemnités d'une affectation avec recalcul automatique"
)
async def update_affectation_directeur(
    affectation_id: Annotated[int, Path(description="ID de l'affectation", gt=0)],
    update_data: AffectationUpdateRequest,
    db: Annotated[Session, Depends(get_db)],
    current_directeur: Annotated[Directeur, Depends(get_current_directeur)]
) -> AffectationUpdateResponse:
    """
    Modifier les indemnités d'une affectation avec recalcul automatique du montant.
    
    **Champs modifiables:**
    - `dejeuner`: Nombre de déjeuners (entier positif)
    - `dinner`: Nombre de dîners (entier positif)
    - `accouchement`: Nombre d'hébergements (entier positif)
    
    **Calcul automatique:**
    Le montant total sera recalculé automatiquement en fonction des taux d'indemnités
    du type de collaborateur assigné.
    
    **Permissions requises:** Rôle Directeur
    **Restrictions:** Le directeur ne peut modifier que les affectations des missions qu'il a créées
    
    **Retourne:**
    - Données mises à jour de l'affectation
    - Ancien et nouveau montant
    - Différence calculée
    """
    try:
        service = AffectationService(db)
        return service.update_affectation_directeur(
            affectation_id, 
            update_data, 
            current_directeur
        )
    
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Erreur inattendue: {str(e)}"
        )

@router.get(
    "/{affectation_id}/calculate-preview",
    summary="Prévisualiser le calcul des indemnités",
    description="Permet de prévisualiser le montant calculé sans sauvegarder les modifications"
)
async def preview_affectation_calculation(
    affectation_id: Annotated[int, Path(description="ID de l'affectation", gt=0)],
    db: Annotated[Session, Depends(get_db)],
    current_directeur: Annotated[Directeur, Depends(get_current_directeur)],
    dejeuner: Annotated[int, Query(ge=0)] = 0,
    dinner: Annotated[int, Query(ge=0)] = 0,
    accouchement: Annotated[int, Query(ge=0)] = 0
) -> dict:
    """
    Prévisualiser le calcul du montant des indemnités sans sauvegarder.
    
    **Paramètres de requête:**
    - `dejeuner`: Nouveau nombre de déjeuners
    - `dinner`: Nouveau nombre de dîners  
    - `accouchement`: Nouveau nombre d'hébergements
    
    **Permissions requises:** Rôle Directeur
    **Restrictions:** Le directeur ne peut prévisualiser que les affectations des missions qu'il a créées
    
    **Retourne:**
    - Montant actuel
    - Nouveau montant calculé
    - Différence
    - Détail du calcul par type d'indemnité
    """
    try:
        service = AffectationService(db)
        
        # Récupérer l'affectation
        affectation = service.get_affectation_by_id(affectation_id)
        if not affectation:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Affectation non trouvée"
            )
        
        # Vérifier les permissions
        if not service.check_directeur_permission(affectation, current_directeur):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Vous n'avez pas l'autorisation d'accéder à cette affectation"
            )
        
        # Calculer le nouveau montant
        taux_indemnite = affectation.collaborateur_rel.taux_indemnite_rel
        nouveau_montant = service.calculate_montant(
            dejeuner, dinner, accouchement, taux_indemnite
        )
        
        # Détail du calcul
        detail_calcul = {
            "dejeuner": {
                "quantite": dejeuner,
                "taux": float(taux_indemnite.tauxDejeuner),
                "montant": float(dejeuner * taux_indemnite.tauxDejeuner)
            },
            "dinner": {
                "quantite": dinner,
                "taux": float(taux_indemnite.tauxDinner),
                "montant": float(dinner * taux_indemnite.tauxDinner)
            },
            "accouchement": {
                "quantite": accouchement,
                "taux": float(taux_indemnite.tauxAccouchement),
                "montant": float(accouchement * taux_indemnite.tauxAccouchement)
            }
        }
        
        return {
            "affectation_id": affectation_id,
            "montant_actuel": float(affectation.montantCalcule),
            "nouveau_montant": float(nouveau_montant),
            "difference": float(nouveau_montant - affectation.montantCalcule),
            "detail_calcul": detail_calcul,
            "preview": True
        }
    
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Erreur lors de la prévisualisation: {str(e)}"
        )