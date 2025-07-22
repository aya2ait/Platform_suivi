# app/routers/validation.py
from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session
from typing import List, Optional
from app.core.database import get_db
from app.core.auth_dependencies import get_current_directeur
from app.services.validation_service import ValidationService
from app.schemas.affectation import AffectationValidationRequest, AffectationValidationResponse
from app.models.models import Directeur
from app.core.exceptions import BusinessException

router = APIRouter(prefix="/validation", tags=["Validation"])

@router.post("/valider", response_model=AffectationValidationResponse)
async def valider_affectation(
    request: AffectationValidationRequest,
    directeur: Directeur = Depends(get_current_directeur),
    db: Session = Depends(get_db)
):
    """Valider une affectation et créer le remboursement"""
    try:
        result = ValidationService.valider_affectation(
            db=db,
            affectation_id=request.affectation_id,
            directeur=directeur,
            montant_valide=request.montant_valide,
            commentaire_validation=request.commentaire_validation
        )
        
        return AffectationValidationResponse(**result)
        
    except BusinessException as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e)
        )

@router.post("/rejeter/{affectation_id}")
async def rejeter_affectation(
    affectation_id: int,
    motif_rejet: str,
    directeur: Directeur = Depends(get_current_directeur),
    db: Session = Depends(get_db)
):
    """Rejeter une affectation"""
    try:
        result = ValidationService.rejeter_affectation(
            db=db,
            affectation_id=affectation_id,
            directeur=directeur,
            motif_rejet=motif_rejet
        )
        
        return result
        
    except BusinessException as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e)
        )

@router.get("/en-attente")
async def get_affectations_en_attente(
    directeur: Directeur = Depends(get_current_directeur),
    db: Session = Depends(get_db),
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=1000)
):
    """Récupérer les affectations en attente de validation"""
    try:
        affectations = ValidationService.get_affectations_en_attente(
            db=db,
            directeur=directeur,
            skip=skip,
            limit=limit
        )
        
        return {
            "affectations": affectations,
            "total": len(affectations)
        }
        
    except BusinessException as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e)
        )
