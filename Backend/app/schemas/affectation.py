# app/schemas/affectation.py
from pydantic import BaseModel, Field
from typing import Optional
from datetime import datetime
from decimal import Decimal

class AffectationValidationRequest(BaseModel):
    """Schéma pour la validation d'une affectation par le directeur"""
    affectation_id: int = Field(..., description="ID de l'affectation à valider")
    montant_valide: Optional[Decimal] = Field(None, description="Montant validé par le directeur (optionnel)")
    commentaire_validation: Optional[str] = Field(None, max_length=500, description="Commentaire du directeur")

class AffectationValidationResponse(BaseModel):
    """Réponse après validation d'une affectation"""
    success: bool
    message: str
    affectation_id: int
    remboursement_id: Optional[int] = None
    montant_valide: Decimal

