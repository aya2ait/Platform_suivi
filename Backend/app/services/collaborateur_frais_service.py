# app/services/collaborateur_frais_service.py
from sqlalchemy.orm import Session
from sqlalchemy import and_
from app.models.models import (
    Collaborateur, Mission, Affectation, TauxIndemnite, 
    TypeCollaborateur, Direction
)
from app.schemas.collaborateur_frais import (
    FraisSaisieRequest, FraisSaisieResponse, 
    MissionCollaborateurInfo, CollaborateurMissionsListResponse,
    TauxIndemniteInfo
)
from fastapi import HTTPException, status
from decimal import Decimal
from typing import List, Optional

class CollaborateurFraisService:
    """Service pour la gestion des frais de mission des collaborateurs"""
    
    @staticmethod
    def get_collaborateur_missions(
        db: Session, 
        collaborateur: Collaborateur,
        statut_filter: Optional[str] = None
    ) -> CollaborateurMissionsListResponse:
        """
        Récupère toutes les missions d'un collaborateur avec leurs frais
        """
        # Construire la requête de base
        query = db.query(Mission, Affectation).join(
            Affectation, Mission.id == Affectation.mission_id
        ).filter(
            Affectation.collaborateur_id == collaborateur.id
        )
        
        # Filtrer par statut si spécifié
        if statut_filter:
            query = query.filter(Mission.statut == statut_filter)
        
        # Ordonner par date de début décroissante
        query = query.order_by(Mission.dateDebut.desc())
        
        results = query.all()
        
        missions_info = []
        total_montant = Decimal('0.00')
        missions_avec_frais = 0
        
        for mission, affectation in results:
            frais_saisis = (affectation.dejeuner > 0 or 
                          affectation.dinner > 0 or 
                          affectation.accouchement > 0)
            
            if frais_saisis:
                missions_avec_frais += 1
                total_montant += affectation.montantCalcule or Decimal('0.00')
            
            mission_info = MissionCollaborateurInfo(
                mission_id=mission.id,
                objet=mission.objet,
                date_debut=mission.dateDebut,
                date_fin=mission.dateFin,
                statut=mission.statut,
                moyen_transport=mission.moyenTransport,
                affectation_id=affectation.id,
                frais_saisis=frais_saisis,
                dejeuner=affectation.dejeuner,
                dinner=affectation.dinner,
                accouchement=affectation.accouchement,
                montant_calcule=affectation.montantCalcule or Decimal('0.00')
            )
            missions_info.append(mission_info)
        
        return CollaborateurMissionsListResponse(
            missions=missions_info,
            total_missions=len(missions_info),
            missions_avec_frais=missions_avec_frais,
            montant_total=total_montant
        )
    
    @staticmethod
    def get_mission_for_frais_saisie(
        db: Session, 
        mission_id: int, 
        collaborateur: Collaborateur
    ) -> tuple[Mission, Affectation]:
        """
        Récupère une mission spécifique pour la saisie des frais
        """
        mission = db.query(Mission).filter(Mission.id == mission_id).first()
        
        if not mission:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Mission non trouvée"
            )
        
        # Vérifier que la mission n'est pas en statut "CREEE"
        if mission.statut == "CREEE":
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Impossible de saisir les frais pour une mission en cours de création"
            )
        
        # Vérifier que le collaborateur est affecté à cette mission
        affectation = db.query(Affectation).filter(
            and_(
                Affectation.mission_id == mission_id,
                Affectation.collaborateur_id == collaborateur.id
            )
        ).first()
        
        if not affectation:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Vous n'êtes pas affecté à cette mission"
            )
        
        return mission, affectation
    
    @staticmethod
    def calculate_montant_frais(
        db: Session,
        collaborateur: Collaborateur,
        dejeuner: int,
        dinner: int,
        accouchement: int
    ) -> Decimal:
        """
        Calcule le montant des frais en fonction des taux d'indemnité
        """
        # Récupérer les taux d'indemnité du collaborateur
        taux_indemnite = db.query(TauxIndemnite).filter(
            TauxIndemnite.id == collaborateur.taux_indemnite_id
        ).first()
        
        if not taux_indemnite:
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Taux d'indemnité non trouvés pour ce collaborateur"
            )
        
        montant_total = Decimal('0.00')
        montant_total += (taux_indemnite.tauxDejeuner or Decimal('0.00')) * dejeuner
        montant_total += (taux_indemnite.tauxDinner or Decimal('0.00')) * dinner
        montant_total += (taux_indemnite.tauxAccouchement or Decimal('0.00')) * accouchement
        
        return montant_total
    
    @staticmethod
    def saisir_frais_mission(
        db: Session,
        mission_id: int,
        collaborateur: Collaborateur,
        frais_data: FraisSaisieRequest
    ) -> FraisSaisieResponse:
        """
        Saisie des frais pour une mission
        """
        # Vérifier la mission et l'affectation
        mission, affectation = CollaborateurFraisService.get_mission_for_frais_saisie(
            db, mission_id, collaborateur
        )
        
        # Calculer le montant des frais
        montant_calcule = CollaborateurFraisService.calculate_montant_frais(
            db, collaborateur, frais_data.dejeuner, frais_data.dinner, frais_data.accouchement
        )
        
        # Mettre à jour l'affectation
        affectation.dejeuner = frais_data.dejeuner
        affectation.dinner = frais_data.dinner
        affectation.accouchement = frais_data.accouchement
        affectation.montantCalcule = montant_calcule
        
        # Sauvegarder les modifications
        try:
            db.commit()
            db.refresh(affectation)
            
            return FraisSaisieResponse(
                affectation_id=affectation.id,
                mission_id=mission.id,
                collaborateur_id=collaborateur.id,
                dejeuner=affectation.dejeuner,
                dinner=affectation.dinner,
                accouchement=affectation.accouchement,
                montant_calcule=affectation.montantCalcule,
                message="Frais saisis avec succès"
            )
        except Exception as e:
            db.rollback()
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail=f"Erreur lors de la sauvegarde des frais: {str(e)}"
            )
    
    @staticmethod
    def get_taux_indemnite_collaborateur(
        db: Session, 
        collaborateur: Collaborateur
    ) -> TauxIndemniteInfo:
        """
        Récupère les taux d'indemnité d'un collaborateur
        """
        # Récupérer les taux avec le type de collaborateur
        taux_query = db.query(TauxIndemnite, TypeCollaborateur).join(
            TypeCollaborateur, TauxIndemnite.type_collaborateur_id == TypeCollaborateur.id
        ).filter(
            TauxIndemnite.id == collaborateur.taux_indemnite_id
        ).first()
        
        if not taux_query:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Taux d'indemnité non trouvés"
            )
        
        taux_indemnite, type_collaborateur = taux_query
        
        return TauxIndemniteInfo(
            taux_dejeuner=taux_indemnite.tauxDejeuner or Decimal('0.00'),
            taux_dinner=taux_indemnite.tauxDinner or Decimal('0.00'),
            taux_accouchement=taux_indemnite.tauxAccouchement or Decimal('0.00'),
            type_collaborateur=type_collaborateur.nom
        )
    
    @staticmethod
    def get_mission_details_for_collaborateur(
        db: Session,
        mission_id: int,
        collaborateur: Collaborateur
    ) -> MissionCollaborateurInfo:
        """
        Récupère les détails d'une mission spécifique pour un collaborateur
        """
        mission, affectation = CollaborateurFraisService.get_mission_for_frais_saisie(
            db, mission_id, collaborateur
        )
        
        frais_saisis = (affectation.dejeuner > 0 or 
                       affectation.dinner > 0 or 
                       affectation.accouchement > 0)
        
        return MissionCollaborateurInfo(
            mission_id=mission.id,
            objet=mission.objet,
            date_debut=mission.dateDebut,
            date_fin=mission.dateFin,
            statut=mission.statut,
            moyen_transport=mission.moyenTransport,
            affectation_id=affectation.id,
            frais_saisis=frais_saisis,
            dejeuner=affectation.dejeuner,
            dinner=affectation.dinner,
            accouchement=affectation.accouchement,
            montant_calcule=affectation.montantCalcule or Decimal('0.00')
        )