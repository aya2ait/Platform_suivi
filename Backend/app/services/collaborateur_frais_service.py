# app/services/collaborateur_frais_service.py
from sqlalchemy.orm import Session
from sqlalchemy import and_
from app.models.models import (
    Collaborateur, Mission, Affectation, TauxIndemnite, 
    TypeCollaborateur, Direction
)
from app.schemas.collaborateur_frais import (
    
    MissionCollaborateurInfo, CollaborateurMissionsListResponse,
    TauxIndemniteInfo
)
from fastapi import HTTPException, status
from decimal import Decimal
from typing import List, Optional
from datetime import datetime, timedelta

class CollaborateurFraisService:
    """Service pour la gestion des frais de mission des collaborateurs"""
    
    @staticmethod
    def calculate_frais_from_duration(date_debut: datetime, date_fin: datetime) -> dict:
        """
        Calcule automatiquement les frais en fonction de la durée de la mission
        """
        # Calculer la différence en jours
        duree = (date_fin - date_debut).days + 1  # +1 pour inclure le jour de fin
        
        # Logique de calcul automatique des frais
        if duree == 1:
            # Mission d'une journée : 1 déjeuner seulement
            return {
                "dejeuner": 1,
                "dinner": 0,
                "accouchement": 0
            }
        elif duree == 2:
            # Mission de 2 jours : 2 déjeuners, 1 dîner, 1 hébergement
            return {
                "dejeuner": 2,
                "dinner": 1,
                "accouchement": 1
            }
        else:
            # Missions longues : déjeuner = durée, dîner = durée-1, hébergement = durée-1
            return {
                "dejeuner": duree,
                "dinner": duree - 1,
                "accouchement": duree - 1
            }
    
    @staticmethod
    def auto_calculate_and_update_frais(
        db: Session,
        mission: Mission,
        affectations: List[Affectation]
    ):
        """
        Calcule et met à jour automatiquement les frais pour toutes les affectations d'une mission
        """
        # Calculer les frais basés sur la durée
        frais_auto = CollaborateurFraisService.calculate_frais_from_duration(
            mission.dateDebut, mission.dateFin
        )
        
        for affectation in affectations:
            # Récupérer le collaborateur et ses taux
            collaborateur = db.query(Collaborateur).filter(
                Collaborateur.id == affectation.collaborateur_id
            ).first()
            
            if collaborateur:
                # Calculer le montant des frais
                montant_calcule = CollaborateurFraisService.calculate_montant_frais(
                    db, collaborateur, 
                    frais_auto["dejeuner"], 
                    frais_auto["dinner"], 
                    frais_auto["accouchement"]
                )
                
                # Mettre à jour l'affectation
                affectation.dejeuner = frais_auto["dejeuner"]
                affectation.dinner = frais_auto["dinner"]
                affectation.accouchement = frais_auto["accouchement"]
                affectation.montantCalcule = montant_calcule
        
        # Sauvegarder les modifications
        try:
            db.commit()
        except Exception as e:
            db.rollback()
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail=f"Erreur lors du calcul automatique des frais: {str(e)}"
            )
    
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
            # Calcul automatique des frais si la mission est terminée et pas encore calculée
            if mission.statut != "CREEE" and (affectation.dejeuner == 0 and affectation.dinner == 0 and affectation.accouchement == 0):
                # Auto-calcul des frais
                frais_auto = CollaborateurFraisService.calculate_frais_from_duration(
                    mission.dateDebut, mission.dateFin
                )
                
                # Calculer le montant
                montant_calcule = CollaborateurFraisService.calculate_montant_frais(
                    db, collaborateur, 
                    frais_auto["dejeuner"], 
                    frais_auto["dinner"], 
                    frais_auto["accouchement"]
                )
                
                # Mettre à jour l'affectation
                affectation.dejeuner = frais_auto["dejeuner"]
                affectation.dinner = frais_auto["dinner"]
                affectation.accouchement = frais_auto["accouchement"]
                affectation.montantCalcule = montant_calcule
                
                try:
                    db.commit()
                    db.refresh(affectation)
                except Exception:
                    db.rollback()
            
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
        mission = db.query(Mission).filter(Mission.id == mission_id).first()
        
        if not mission:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Mission non trouvée"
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
        
        # Calcul automatique des frais si la mission est terminée et pas encore calculée
        if mission.statut != "CREEE" and (affectation.dejeuner == 0 and affectation.dinner == 0 and affectation.accouchement == 0):
            frais_auto = CollaborateurFraisService.calculate_frais_from_duration(
                mission.dateDebut, mission.dateFin
            )
            
            montant_calcule = CollaborateurFraisService.calculate_montant_frais(
                db, collaborateur, 
                frais_auto["dejeuner"], 
                frais_auto["dinner"], 
                frais_auto["accouchement"]
            )
            
            affectation.dejeuner = frais_auto["dejeuner"]
            affectation.dinner = frais_auto["dinner"]
            affectation.accouchement = frais_auto["accouchement"]
            affectation.montantCalcule = montant_calcule
            
            try:
                db.commit()
                db.refresh(affectation)
            except Exception:
                db.rollback()
        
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