# app/services/affectation_service.py
from typing import Optional, Dict, Any
from sqlalchemy.orm import Session, joinedload
from sqlalchemy.exc import SQLAlchemyError
from decimal import Decimal
from fastapi import HTTPException, status
import logging

from app.models.models import (
    Affectation, Mission, Collaborateur, TauxIndemnite, 
    Directeur, Direction
)
from app.schemas.affectation_schemas import (
    AffectationUpdateRequest, AffectationResponse, 
    AffectationDetailResponse, AffectationUpdateResponse,
    
)

logger = logging.getLogger(__name__)

class AffectationService:
    """Service pour la gestion des affectations"""
    
    def __init__(self, db: Session):
        self.db = db
    
    def calculate_montant(
        self, 
        dejeuner: int, 
        dinner: int, 
        accouchement: int,
        taux_indemnite: TauxIndemnite
    ) -> Decimal:
        """Calcul automatique du montant basé sur les taux"""
        try:
            montant_dejeuner = Decimal(str(dejeuner)) * taux_indemnite.tauxDejeuner
            montant_dinner = Decimal(str(dinner)) * taux_indemnite.tauxDinner
            montant_accouchement = Decimal(str(accouchement)) * taux_indemnite.tauxAccouchement
            
            total = montant_dejeuner + montant_dinner + montant_accouchement
            return total.quantize(Decimal('0.01'))  # Arrondir à 2 décimales
            
        except Exception as e:
            logger.error(f"Erreur lors du calcul du montant: {str(e)}")
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Erreur lors du calcul du montant"
            )
    
    def get_affectation_by_id(self, affectation_id: int) -> Optional[Affectation]:
        """Récupérer une affectation par ID avec ses relations"""
        try:
            return self.db.query(Affectation)\
                .options(
                    joinedload(Affectation.collaborateur_rel)
                    .joinedload(Collaborateur.taux_indemnite_rel),
                    joinedload(Affectation.mission_rel)
                    .joinedload(Mission.directeur_rel)
                )\
                .filter(Affectation.id == affectation_id)\
                .first()
        except SQLAlchemyError as e:
            logger.error(f"Erreur lors de la récupération de l'affectation {affectation_id}: {str(e)}")
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Erreur lors de la récupération de l'affectation"
            )
    
    def check_directeur_permission(
        self, 
        affectation: Affectation, 
        directeur: Directeur
    ) -> bool:
        """Vérifier si le directeur peut modifier cette affectation"""
        try:
            # Le directeur ne peut modifier que les affectations des missions qu'il a créées
            return affectation.mission_rel.directeur_id == directeur.id
        except AttributeError:
            return False
    
    def update_affectation_directeur(
        self, 
        affectation_id: int, 
        update_data: AffectationUpdateRequest,
        directeur: Directeur
    ) -> AffectationUpdateResponse:
        """Mise à jour d'une affectation par un directeur"""
        try:
            # Récupérer l'affectation
            affectation = self.get_affectation_by_id(affectation_id)
            if not affectation:
                raise HTTPException(
                    status_code=status.HTTP_404_NOT_FOUND,
                    detail="Affectation non trouvée"
                )
            
            # Vérifier les permissions
            if not self.check_directeur_permission(affectation, directeur):
                raise HTTPException(
                    status_code=status.HTTP_403_FORBIDDEN,
                    detail="Vous n'avez pas l'autorisation de modifier cette affectation"
                )
            
            # Sauvegarder l'ancien montant
            ancien_montant = affectation.montantCalcule
            
            # Mettre à jour uniquement les champs autorisés
            if update_data.dejeuner is not None:
                affectation.dejeuner = update_data.dejeuner
            if update_data.dinner is not None:
                affectation.dinner = update_data.dinner
            if update_data.accouchement is not None:
                affectation.accouchement = update_data.accouchement
            
            # Recalculer automatiquement le montant
            taux_indemnite = affectation.collaborateur_rel.taux_indemnite_rel
            nouveau_montant = self.calculate_montant(
                affectation.dejeuner,
                affectation.dinner, 
                affectation.accouchement,
                taux_indemnite
            )
            affectation.montantCalcule = nouveau_montant
            
            # Sauvegarder les changements
            self.db.commit()
            self.db.refresh(affectation)
            
            # Calculer la différence
            difference = nouveau_montant - ancien_montant
            
            # Créer la réponse
            affectation_response = AffectationResponse(
                id=affectation.id,
                mission_id=affectation.mission_id,
                collaborateur_id=affectation.collaborateur_id,
                dejeuner=affectation.dejeuner,
                dinner=affectation.dinner,
                accouchement=affectation.accouchement,
                montantCalcule=affectation.montantCalcule,
                created_at=affectation.created_at,
                updated_at=affectation.updated_at,
                collaborateur_nom=affectation.collaborateur_rel.nom,
                collaborateur_matricule=affectation.collaborateur_rel.matricule,
                mission_objet=affectation.mission_rel.objet[:100] + "..." if len(affectation.mission_rel.objet) > 100 else affectation.mission_rel.objet
            )
            
            return AffectationUpdateResponse(
                affectation=affectation_response,
                ancien_montant=ancien_montant,
                nouveau_montant=nouveau_montant,
                difference=difference
            )
            
        except HTTPException:
            raise
        except Exception as e:
            self.db.rollback()
            logger.error(f"Erreur lors de la mise à jour de l'affectation {affectation_id}: {str(e)}")
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Erreur lors de la mise à jour de l'affectation"
            )
    
    def get_affectation_details(
        self, 
        affectation_id: int, 
        directeur: Directeur
    ) -> AffectationDetailResponse:
        """Récupérer les détails d'une affectation"""
        try:
            affectation = self.get_affectation_by_id(affectation_id)
            if not affectation:
                raise HTTPException(
                    status_code=status.HTTP_404_NOT_FOUND,
                    detail="Affectation non trouvée"
                )
            
            # Vérifier les permissions
            if not self.check_directeur_permission(affectation, directeur):
                raise HTTPException(
                    status_code=status.HTTP_403_FORBIDDEN,
                    detail="Vous n'avez pas l'autorisation d'accéder à cette affectation"
                )
            
            # Préparer les données du collaborateur
            collaborateur_data = {
                "id": affectation.collaborateur_rel.id,
                "nom": affectation.collaborateur_rel.nom,
                "matricule": affectation.collaborateur_rel.matricule,
                "type_collaborateur": affectation.collaborateur_rel.type_collaborateur_rel.nom
            }
            
            # Préparer les données de la mission
            mission_data = {
                "id": affectation.mission_rel.id,
                "objet": affectation.mission_rel.objet,
                "dateDebut": affectation.mission_rel.dateDebut,
                "dateFin": affectation.mission_rel.dateFin,
                "statut": affectation.mission_rel.statut
            }
            
            # Préparer les taux
            taux_indemnite = affectation.collaborateur_rel.taux_indemnite_rel
            
            return AffectationDetailResponse(
                id=affectation.id,
                mission_id=affectation.mission_id,
                collaborateur_id=affectation.collaborateur_id,
                dejeuner=affectation.dejeuner,
                dinner=affectation.dinner,
                accouchement=affectation.accouchement,
                montantCalcule=affectation.montantCalcule,
                created_at=affectation.created_at,
                updated_at=affectation.updated_at,
                collaborateur_nom=affectation.collaborateur_rel.nom,
                collaborateur_matricule=affectation.collaborateur_rel.matricule,
                mission_objet=affectation.mission_rel.objet,
                collaborateur=collaborateur_data,
                mission=mission_data,
                taux_dejeuner=taux_indemnite.tauxDejeuner,
                taux_dinner=taux_indemnite.tauxDinner,
                taux_accouchement=taux_indemnite.tauxAccouchement
            )
            
        except HTTPException:
            raise
        except Exception as e:
            logger.error(f"Erreur lors de la récupération des détails de l'affectation {affectation_id}: {str(e)}")
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Erreur lors de la récupération des détails"
            )