# app/services/validation_service.py
from sqlalchemy.orm import Session
from sqlalchemy import and_
from app.models.models import (
    Affectation, Remboursement, Mission, Collaborateur, 
    Directeur, Direction, TypeCollaborateur
)
from app.core.exceptions import BusinessException
from decimal import Decimal
from datetime import datetime
from typing import Optional

class ValidationService:
    """Service pour gérer la validation des affectations et création des remboursements"""
    
    @staticmethod
    def valider_affectation(
        db: Session,
        affectation_id: int,
        directeur: Directeur,
        montant_valide: Optional[Decimal] = None,
        commentaire_validation: Optional[str] = None
    ) -> dict:
        """
        Valider une affectation et créer le remboursement correspondant
        """
        try:
            # 1. Récupérer l'affectation avec toutes les relations nécessaires
            affectation = db.query(Affectation).filter(
                Affectation.id == affectation_id
            ).first()
            
            if not affectation:
                raise BusinessException("Affectation non trouvée")
            
            # 2. Vérifier que l'affectation n'est pas déjà validée
            if affectation.statut_validation == "VALIDEE":
                raise BusinessException("Cette affectation est déjà validée")
            
            # 3. Vérifier que le directeur a le droit de valider cette affectation
            mission = db.query(Mission).filter(Mission.id == affectation.mission_id).first()
            if not mission:
                raise BusinessException("Mission non trouvée")
            
            if mission.directeur_id != directeur.id:
                raise BusinessException("Vous n'avez pas l'autorisation de valider cette affectation")
            
            # 4. Déterminer le montant final
            montant_final = montant_valide if montant_valide is not None else affectation.montantCalcule
            
            # 5. Récupérer les informations du collaborateur
            collaborateur = db.query(Collaborateur).filter(
                Collaborateur.id == affectation.collaborateur_id
            ).first()
            
            if not collaborateur:
                raise BusinessException("Collaborateur non trouvé")
            
            # 6. Mettre à jour l'affectation
            affectation.statut_validation = "VALIDEE"
            affectation.date_validation = datetime.utcnow()
            affectation.montant_valide = montant_final
            affectation.commentaire_validation = commentaire_validation
            affectation.validee_par_directeur_id = directeur.id
            
            # 7. Créer le remboursement
            remboursement = Remboursement(
                affectation_id=affectation.id,
                matriculeMission=f"{collaborateur.matricule}-{mission.id}",
                nom=f"{collaborateur.nom}",
                mois=mission.dateDebut.strftime("%m"),  # Mois de la mission
                annee=mission.dateDebut.year,  # Année de la mission
                montant=montant_final
            )
            
            db.add(remboursement)
            
            # 8. Mettre à jour le montant consommé de la direction
            direction = db.query(Direction).filter(
                Direction.id == directeur.direction_id
            ).first()
            
            if direction:
                direction.montantConsomme += montant_final
            
            # 9. Sauvegarder les changements
            db.commit()
            db.refresh(remboursement)
            
            return {
                "success": True,
                "message": "Affectation validée avec succès",
                "affectation_id": affectation.id,
                "remboursement_id": remboursement.id,
                "montant_valide": float(montant_final)
            }
            
        except Exception as e:
            db.rollback()
            raise BusinessException(f"Erreur lors de la validation: {str(e)}")
    
    @staticmethod
    def rejeter_affectation(
        db: Session,
        affectation_id: int,
        directeur: Directeur,
        motif_rejet: str
    ) -> dict:
        """Rejeter une affectation"""
        try:
            affectation = db.query(Affectation).filter(
                Affectation.id == affectation_id
            ).first()
            
            if not affectation:
                raise BusinessException("Affectation non trouvée")
            
            # Vérifier les droits
            mission = db.query(Mission).filter(Mission.id == affectation.mission_id).first()
            if mission.directeur_id != directeur.id:
                raise BusinessException("Vous n'avez pas l'autorisation de rejeter cette affectation")
            
            # Mettre à jour le statut
            affectation.statut_validation = "REJETEE"
            affectation.date_validation = datetime.utcnow()
            affectation.commentaire_validation = motif_rejet
            affectation.validee_par_directeur_id = directeur.id
            
            db.commit()
            
            return {
                "success": True,
                "message": "Affectation rejetée",
                "affectation_id": affectation.id
            }
            
        except Exception as e:
            db.rollback()
            raise BusinessException(f"Erreur lors du rejet: {str(e)}")
    
    @staticmethod
    def get_affectations_en_attente(
        db: Session,
        directeur: Directeur,
        skip: int = 0,
        limit: int = 100
    ) -> list:
        """Récupérer les affectations en attente de validation pour un directeur"""
        
        affectations = db.query(Affectation).join(
            Mission, Affectation.mission_id == Mission.id
        ).join(
            Collaborateur, Affectation.collaborateur_id == Collaborateur.id
        ).filter(
            and_(
                Mission.directeur_id == directeur.id,
                Affectation.statut_validation == "EN_ATTENTE"
            )
        ).offset(skip).limit(limit).all()
        
        return affectations