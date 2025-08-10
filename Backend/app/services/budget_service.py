# app/services/budget_service.py - Version modifiée pour calculs mensuels
from sqlalchemy.orm import Session
from sqlalchemy import func, and_, extract
from decimal import Decimal
from typing import List, Optional
from datetime import datetime, timedelta
from app.models.models import Direction, Directeur, Mission, Affectation, Collaborateur, Remboursement
from app.schemas.budget import (
    BudgetDetailResponse, BudgetAnalyseResponse, DepenseDetail, 
    StatistiqueBudgetaire, ComparaisonBudgetaire, AlerteBudgetaire
)

class BudgetService:
    
    @staticmethod
    def get_budget_details(db: Session, directeur: Directeur, mois: str = None, annee: int = None) -> BudgetDetailResponse:
        """Obtenir les détails du budget pour un directeur pour un mois spécifique"""
        
        # Utiliser le mois/année actuels si non spécifiés
        if not mois:
            mois = str(datetime.now().month).zfill(2)
        if not annee:
            annee = datetime.now().year
            
        direction = db.query(Direction).filter(
            Direction.id == directeur.direction_id
        ).first()
        
        if not direction:
            raise ValueError("Direction non trouvée")
        
        # Calculer le montant consommé pour ce mois spécifique à partir des remboursements
        montant_consomme_mois = db.query(
            func.coalesce(func.sum(Remboursement.montant), 0)
        ).join(
            Affectation, Remboursement.affectation_id == Affectation.id
        ).join(
            Mission, Affectation.mission_id == Mission.id
        ).join(
            Directeur, Mission.directeur_id == Directeur.id
        ).filter(
            and_(
                Directeur.direction_id == directeur.direction_id,
                Remboursement.mois == mois,
                Remboursement.annee == annee
            )
        ).scalar() or Decimal('0.00')
        
        # Le montant initial reste celui de la direction (budget alloué pour le mois)
        montant_initial = direction.montantInitial or Decimal('0.00')
        montant_restant = montant_initial - montant_consomme_mois
        
        pourcentage_consomme = float(
            (montant_consomme_mois / montant_initial * 100) 
            if montant_initial > 0 else 0
        )
        pourcentage_restant = 100 - pourcentage_consomme
        
        # Déterminer le statut
        statut = BudgetService._determiner_statut_budget(pourcentage_consomme)
        
        return BudgetDetailResponse(
            id=direction.id,
            nom=direction.nom,
            montantInitial=montant_initial,
            montantConsomme=montant_consomme_mois,
            montantRestant=montant_restant,
            pourcentageConsomme=round(pourcentage_consomme, 2),
            pourcentageRestant=round(pourcentage_restant, 2),
            mois=mois,
            annee=annee,
            statut=statut,
            created_at=direction.created_at,
            updated_at=direction.updated_at
        )
    
    @staticmethod
    def get_budget_analyse_complete(db: Session, directeur: Directeur, mois: str = None, annee: int = None) -> BudgetAnalyseResponse:
        """Analyse complète du budget avec toutes les métriques pour un mois donné"""
        
        if not mois:
            mois = str(datetime.now().month).zfill(2)
        if not annee:
            annee = datetime.now().year
            
        budget_details = BudgetService.get_budget_details(db, directeur, mois, annee)
        
        # Obtenir les dépenses récentes pour ce mois
        depenses_recentes = BudgetService._get_depenses_recentes_mois(db, directeur.direction_id, mois, annee)
        
        # Statistiques des missions pour ce mois
        stats_missions = BudgetService._get_stats_missions_mois(db, directeur.direction_id, mois, annee)
        
        # Collaborateurs actifs
        collaborateurs_actifs = db.query(Collaborateur).filter(
            and_(
                Collaborateur.direction_id == directeur.direction_id,
                Collaborateur.disponible == True
            )
        ).count()
        
        # Moyenne des dépenses par mission pour ce mois
        moyenne_depense = BudgetService._calculer_moyenne_depense_mission_mois(db, directeur.direction_id, mois, annee)
        
        # Projection fin de mois
        projection = BudgetService._calculer_projection_fin_mois(db, directeur.direction_id, mois, annee)
        
        return BudgetAnalyseResponse(
            budget=budget_details,
            depenses_recentes=depenses_recentes,
            total_missions=stats_missions['total'],
            missions_en_cours=stats_missions['en_cours'],
            collaborateurs_actifs=collaborateurs_actifs,
            moyenne_depense_par_mission=moyenne_depense,
            projection_fin_mois=projection
        )
    
    @staticmethod
    def get_comparaison_budgetaire(db: Session, directeur: Directeur, nb_mois: int = 6) -> ComparaisonBudgetaire:
        """Comparaison budgétaire sur plusieurs mois basée sur les remboursements réels"""
        direction_id = directeur.direction_id
        
        # Obtenir les statistiques des derniers mois
        statistiques = []
        date_actuelle = datetime.now()
        
        for i in range(nb_mois):
            mois_cible = date_actuelle - timedelta(days=30 * i)
            mois_str = mois_cible.strftime("%m")
            annee = mois_cible.year
            
            # Calculer le montant consommé réel pour ce mois via les remboursements
            montant_consomme_reel = db.query(
                func.coalesce(func.sum(Remboursement.montant), 0)
            ).join(
                Affectation, Remboursement.affectation_id == Affectation.id
            ).join(
                Mission, Affectation.mission_id == Mission.id
            ).join(
                Directeur, Mission.directeur_id == Directeur.id
            ).filter(
                and_(
                    Directeur.direction_id == direction_id,
                    Remboursement.mois == mois_str,
                    Remboursement.annee == annee
                )
            ).scalar() or Decimal('0.00')
            
            # Obtenir le budget alloué (montant initial de la direction)
            direction = db.query(Direction).filter(Direction.id == direction_id).first()
            montant_alloue = direction.montantInitial if direction else Decimal('0.00')
            
            # Compter les missions de ce mois
            nb_missions = db.query(Mission).filter(
                and_(
                    Mission.directeur_id == directeur.id,
                    extract('month', Mission.dateDebut) == int(mois_str),
                    extract('year', Mission.dateDebut) == annee
                )
            ).count()
            
            statistiques.append(StatistiqueBudgetaire(
                mois=mois_str,
                annee=annee,
                montant_alloue=montant_alloue,
                montant_consomme=montant_consomme_reel,
                nombre_missions=nb_missions
            ))
        
        # Calculer la tendance
        tendance, evolution = BudgetService._calculer_tendance(statistiques)
        
        return ComparaisonBudgetaire(
            statistiques=statistiques,
            tendance=tendance,
            evolution_pourcentage=evolution
        )
    
    @staticmethod
    def get_alertes_budgetaires(db: Session, directeur: Directeur, mois: str = None, annee: int = None) -> List[AlerteBudgetaire]:
        """Obtenir les alertes budgétaires pour un mois spécifique"""
        
        if not mois:
            mois = str(datetime.now().month).zfill(2)
        if not annee:
            annee = datetime.now().year
            
        budget = BudgetService.get_budget_details(db, directeur, mois, annee)
        alertes = []
        
        # Alerte de consommation élevée
        if budget.pourcentageConsomme >= 90:
            alertes.append(AlerteBudgetaire(
                type="CONSOMMATION_CRITIQUE",
                message=f"Attention ! Vous avez consommé {budget.pourcentageConsomme}% de votre budget pour {mois}/{annee}.",
                niveau="DANGER",
                seuil_atteint=budget.pourcentageConsomme
            ))
        elif budget.pourcentageConsomme >= 75:
            alertes.append(AlerteBudgetaire(
                type="CONSOMMATION_ELEVEE",
                message=f"Vous avez consommé {budget.pourcentageConsomme}% de votre budget pour {mois}/{annee}.",
                niveau="WARNING",
                seuil_atteint=budget.pourcentageConsomme
            ))
        
        # Alerte de projection
        analyse = BudgetService.get_budget_analyse_complete(db, directeur, mois, annee)
        if analyse.projection_fin_mois > budget.montantInitial:
            depassement = analyse.projection_fin_mois - budget.montantInitial
            alertes.append(AlerteBudgetaire(
                type="PROJECTION_DEPASSEMENT",
                message=f"Projection de dépassement de {depassement}MAD pour {mois}/{annee}.",
                niveau="WARNING",
                seuil_atteint=float(analyse.projection_fin_mois / budget.montantInitial * 100)
            ))
        
        return alertes
    
    @staticmethod
    def get_depenses_par_mois(db: Session, directeur: Directeur, nb_mois: int = 12) -> List[dict]:
        """Obtenir les dépenses mois par mois basées sur les remboursements"""
        depenses_mensuelles = []
        date_actuelle = datetime.now()
        
        for i in range(nb_mois):
            mois_cible = date_actuelle - timedelta(days=30 * i)
            mois_str = mois_cible.strftime("%m")
            annee = mois_cible.year
            
            # Calculer le montant total des remboursements pour ce mois
            montant_total = db.query(
                func.coalesce(func.sum(Remboursement.montant), 0)
            ).join(
                Affectation, Remboursement.affectation_id == Affectation.id
            ).join(
                Mission, Affectation.mission_id == Mission.id
            ).join(
                Directeur, Mission.directeur_id == Directeur.id
            ).filter(
                and_(
                    Directeur.direction_id == directeur.direction_id,
                    Remboursement.mois == mois_str,
                    Remboursement.annee == annee
                )
            ).scalar() or Decimal('0.00')
            
            # Compter le nombre de remboursements
            nb_remboursements = db.query(Remboursement).join(
                Affectation, Remboursement.affectation_id == Affectation.id
            ).join(
                Mission, Affectation.mission_id == Mission.id
            ).join(
                Directeur, Mission.directeur_id == Directeur.id
            ).filter(
                and_(
                    Directeur.direction_id == directeur.direction_id,
                    Remboursement.mois == mois_str,
                    Remboursement.annee == annee
                )
            ).count()
            
            depenses_mensuelles.append({
                "mois": mois_str,
                "annee": annee,
                "periode": f"{mois_str}/{annee}",
                "montant_total": float(montant_total),
                "nombre_remboursements": nb_remboursements
            })
        
        return depenses_mensuelles
    
    # Méthodes privées mises à jour
    
    @staticmethod
    def _get_depenses_recentes_mois(db: Session, direction_id: int, mois: str, annee: int, limit: int = 10) -> List[DepenseDetail]:
        """Obtenir les dépenses récentes pour un mois spécifique"""
        depenses = db.query(
            Mission.id.label('mission_id'),
            Mission.objet.label('objet_mission'),
            Collaborateur.nom.label('collaborateur_nom'),
            Collaborateur.matricule.label('collaborateur_prenom'),
            Remboursement.montant.label('montant'),
            Mission.dateDebut.label('date_mission'),
            Affectation.statut_validation.label('statut_affectation')
        ).join(
            Affectation, Mission.id == Affectation.mission_id
        ).join(
            Collaborateur, Affectation.collaborateur_id == Collaborateur.id
        ).join(
            Directeur, Mission.directeur_id == Directeur.id
        ).join(
            Remboursement, Affectation.id == Remboursement.affectation_id
        ).filter(
            and_(
                Directeur.direction_id == direction_id,
                Remboursement.mois == mois,
                Remboursement.annee == annee
            )
        ).order_by(
            Mission.dateDebut.desc()
        ).limit(limit).all()
        
        return [
            DepenseDetail(
                mission_id=depense.mission_id,
                objet_mission=depense.objet_mission,
                collaborateur_nom=depense.collaborateur_nom,
                collaborateur_prenom=depense.collaborateur_prenom,
                montant=depense.montant,
                date_mission=depense.date_mission,
                statut_affectation=depense.statut_affectation
            )
            for depense in depenses
        ]
    
    @staticmethod
    def _get_stats_missions_mois(db: Session, direction_id: int, mois: str, annee: int) -> dict:
        """Obtenir les statistiques des missions pour un mois spécifique"""
        
        # Total des missions du mois
        total_missions = db.query(Mission).join(
            Directeur, Mission.directeur_id == Directeur.id
        ).filter(
            and_(
                Directeur.direction_id == direction_id,
                extract('month', Mission.dateDebut) == int(mois),
                extract('year', Mission.dateDebut) == annee
            )
        ).count()
        
        # Missions en cours du mois
        missions_en_cours = db.query(Mission).join(
            Directeur, Mission.directeur_id == Directeur.id
        ).filter(
            and_(
                Directeur.direction_id == direction_id,
                extract('month', Mission.dateDebut) == int(mois),
                extract('year', Mission.dateDebut) == annee,
                Mission.statut.in_(["CREEE", "EN_COURS"])
            )
        ).count()
        
        return {
            'total': total_missions,
            'en_cours': missions_en_cours
        }
    
    @staticmethod
    def _calculer_moyenne_depense_mission_mois(db: Session, direction_id: int, mois: str, annee: int) -> Decimal:
        """Calculer la moyenne des dépenses par mission pour un mois donné"""
        result = db.query(
            func.avg(Remboursement.montant)
        ).join(
            Affectation, Remboursement.affectation_id == Affectation.id
        ).join(
            Mission, Affectation.mission_id == Mission.id
        ).join(
            Directeur, Mission.directeur_id == Directeur.id
        ).filter(
            and_(
                Directeur.direction_id == direction_id,
                Remboursement.mois == mois,
                Remboursement.annee == annee
            )
        ).scalar()
        
        return Decimal(str(result)) if result else Decimal('0.00')
    
    @staticmethod
    def _calculer_projection_fin_mois(db: Session, direction_id: int, mois: str, annee: int) -> Decimal:
        """Calculer la projection de consommation pour la fin du mois"""
        # Obtenir les dépenses actuelles du mois
        depenses_actuelles = db.query(
            func.coalesce(func.sum(Remboursement.montant), 0)
        ).join(
            Affectation, Remboursement.affectation_id == Affectation.id
        ).join(
            Mission, Affectation.mission_id == Mission.id
        ).join(
            Directeur, Mission.directeur_id == Directeur.id
        ).filter(
            and_(
                Directeur.direction_id == direction_id,
                Remboursement.mois == mois,
                Remboursement.annee == annee
            )
        ).scalar() or Decimal('0.00')
        
        # Calcul basique basé sur les jours écoulés
        jour_actuel = datetime.now().day
        jours_dans_mois = 30  # Approximation
        
        if jour_actuel > 0:
            projection = (depenses_actuelles / jour_actuel) * jours_dans_mois
        else:
            projection = depenses_actuelles
        
        return Decimal(str(projection))
    
    @staticmethod
    def _determiner_statut_budget(pourcentage_consomme: float) -> str:
        """Déterminer le statut du budget selon le pourcentage consommé"""
        if pourcentage_consomme >= 90:
            return "CRITIQUE"
        elif pourcentage_consomme >= 75:
            return "ATTENTION"
        else:
            return "NORMAL"
    
    @staticmethod
    def _calculer_tendance(statistiques: List[StatistiqueBudgetaire]) -> tuple[str, float]:
        """Calculer la tendance budgétaire"""
        if len(statistiques) < 2:
            return "STABLE", 0.0
        
        # Comparer les deux derniers mois
        mois_actuel = statistiques[0]
        mois_precedent = statistiques[1]
        
        if mois_precedent.montant_consomme == 0:
            return "STABLE", 0.0
        
        evolution = ((mois_actuel.montant_consomme - mois_precedent.montant_consomme) 
                    / mois_precedent.montant_consomme * 100)
        
        if evolution > 5:
            return "HAUSSE", float(evolution)
        elif evolution < -5:
            return "BAISSE", float(evolution)
        else:
            return "STABLE", float(evolution)