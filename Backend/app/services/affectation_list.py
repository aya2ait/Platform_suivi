# app/services/affectation_list.py
from typing import List, Optional, Tuple
from sqlalchemy.orm import Session, joinedload
from sqlalchemy import and_, or_, desc
from datetime import datetime
from decimal import Decimal

from app.models.models import Affectation, Mission, Collaborateur, Directeur
from app.schemas.affectation_list import (
    AffectationFilters, 
    ValidationAffectation,
    AffectationListResponse,
    AffectationResponse
)

class AffectationService:
    """Service pour gérer les affectations"""
    
    @staticmethod
    def get_affectations_by_directeur(
        db: Session,
        directeur_id: int,
        page: int = 1,
        size: int = 20,
        filters: Optional[AffectationFilters] = None
    ) -> Tuple[List[Affectation], int]:
        """
        Récupérer les affectations pour les missions d'un directeur
        """
        query = db.query(Affectation).join(
            Mission, Affectation.mission_id == Mission.id
        ).filter(
            Mission.directeur_id == directeur_id
        ).options(
            joinedload(Affectation.collaborateur_rel),
            joinedload(Affectation.mission_rel)
        )
        
        # Appliquer les filtres
        if filters:
            if filters.statut_validation:
                query = query.filter(Affectation.statut_validation == filters.statut_validation)
            
            if filters.date_debut:
                query = query.filter(Mission.dateDebut >= filters.date_debut)
                
            if filters.date_fin:
                query = query.filter(Mission.dateFin <= filters.date_fin)
                
            if filters.collaborateur_id:
                query = query.filter(Affectation.collaborateur_id == filters.collaborateur_id)
                
            if filters.mission_id:
                query = query.filter(Affectation.mission_id == filters.mission_id)
        
        # Compter le total
        total = query.count()
        
        # Appliquer la pagination et l'ordre
        affectations = query.order_by(desc(Affectation.created_at)).offset(
            (page - 1) * size
        ).limit(size).all()
        
        return affectations, total
    
    @staticmethod
    def get_affectation_by_id(
        db: Session,
        affectation_id: int,
        directeur_id: int
    ) -> Optional[Affectation]:
        """
        Récupérer une affectation spécifique pour un directeur
        """
        return db.query(Affectation).join(
            Mission, Affectation.mission_id == Mission.id
        ).filter(
            and_(
                Affectation.id == affectation_id,
                Mission.directeur_id == directeur_id
            )
        ).options(
            joinedload(Affectation.collaborateur_rel),
            joinedload(Affectation.mission_rel)
        ).first()
    
    @staticmethod
    def validate_affectation(
        db: Session,
        affectation_id: int,
        directeur_id: int,
        validation_data: ValidationAffectation
    ) -> Optional[Affectation]:
        """
        Valider ou rejeter une affectation
        """
        affectation = AffectationService.get_affectation_by_id(
            db, affectation_id, directeur_id
        )
        
        if not affectation:
            return None
            
        # Mettre à jour les champs de validation
        affectation.statut_validation = validation_data.statut_validation
        affectation.date_validation = datetime.now()
        affectation.validee_par_directeur_id = directeur_id
        
        if validation_data.montant_valide is not None:
            affectation.montant_valide = validation_data.montant_valide
        else:
            # Si pas de montant spécifié, utiliser le montant calculé
            affectation.montant_valide = affectation.montantCalcule
            
        if validation_data.commentaire_validation:
            affectation.commentaire_validation = validation_data.commentaire_validation
        
        db.commit()
        db.refresh(affectation)
        return affectation
    
    @staticmethod
    def get_affectations_statistics(
        db: Session,
        directeur_id: int
    ) -> dict:
        """
        Obtenir les statistiques des affectations pour un directeur
        """
        base_query = db.query(Affectation).join(
            Mission, Affectation.mission_id == Mission.id
        ).filter(Mission.directeur_id == directeur_id)
        
        total = base_query.count()
        en_attente = base_query.filter(
            Affectation.statut_validation == "EN_ATTENTE"
        ).count()
        validees = base_query.filter(
            Affectation.statut_validation == "VALIDEE"
        ).count()
        rejetees = base_query.filter(
            Affectation.statut_validation == "REJETEE"
        ).count()
        
        # Montant total validé
        montant_total_valide = db.query(
            db.func.sum(Affectation.montant_valide)
        ).join(
            Mission, Affectation.mission_id == Mission.id
        ).filter(
            and_(
                Mission.directeur_id == directeur_id,
                Affectation.statut_validation == "VALIDEE"
            )
        ).scalar() or Decimal("0.00")
        
        return {
            "total": total,
            "en_attente": en_attente,
            "validees": validees,
            "rejetees": rejetees,
            "montant_total_valide": float(montant_total_valide)
        }
    
    @staticmethod
    def get_collaborateurs_by_directeur(
        db: Session,
        directeur_id: int
    ) -> List[Collaborateur]:
        """
        Récupérer la liste des collaborateurs ayant des affectations 
        pour les missions du directeur
        """
        return db.query(Collaborateur).join(
            Affectation, Collaborateur.id == Affectation.collaborateur_id
        ).join(
            Mission, Affectation.mission_id == Mission.id
        ).filter(
            Mission.directeur_id == directeur_id
        ).distinct().all()
    
    @staticmethod
    def get_missions_by_directeur(
        db: Session,
        directeur_id: int
    ) -> List[Mission]:
        """
        Récupérer les missions d'un directeur qui ont des affectations
        """
        return db.query(Mission).join(
            Affectation, Mission.id == Affectation.mission_id
        ).filter(
            Mission.directeur_id == directeur_id
        ).distinct().all()