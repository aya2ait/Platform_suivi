# app/services/dashboard_service.py
from sqlalchemy.orm import Session
from sqlalchemy import func, and_, or_, extract, case, desc, text
from datetime import datetime, date, timedelta
from decimal import Decimal
from typing import List, Dict, Optional
import calendar
import logging

from app.models.models import (
    Mission, Collaborateur, Vehicule, Affectation, Anomalie, 
    BudgetMensuel, Direction, Directeur, Remboursement, TauxIndemnite
)
from app.schemas.dashboard_schemas import (
    DashboardStatsSchema, MissionStatsSchema, BudgetStatsSchema,
    CollaborateurStatsSchema, VehiculeStatsSchema, AnomalieStatsSchema,
    MissionMensuelleSchema, TopCollaborateurSchema, AffectationValidationSchema,
    KPISchema, AlerteSchema, BudgetMensuelDetailSchema, DirectionStatsSchema,
    PeriodeStatsSchema
)

logger = logging.getLogger(__name__)

class DashboardService:
    """Service pour les statistiques du tableau de bord directeur"""
    
    def __init__(self, db: Session):
        self.db = db
    
    def get_director_stats(
        self, 
        directeur_id: int, 
        date_debut: Optional[date] = None,
        date_fin: Optional[date] = None
    ) -> DashboardStatsSchema:
        """Obtenir toutes les statistiques pour un directeur"""
        
        try:
            logger.info(f"Getting director stats for directeur_id: {directeur_id}")
            
            # Définir la période par défaut (année courante)
            if not date_debut:
                date_debut = date(datetime.now().year, 1, 1)
            if not date_fin:
                date_fin = date.today()
            
            logger.info(f"Date range: {date_debut} to {date_fin}")
            
            # Obtenir l'ID de la direction du directeur
            directeur = self.db.query(Directeur).filter(Directeur.id == directeur_id).first()
            if not directeur:
                raise ValueError("Directeur non trouvé")
            
            direction_id = directeur.direction_id
            logger.info(f"Direction ID: {direction_id}")
            
            # Collecter toutes les statistiques avec gestion d'erreur individuelle
            stats_data = {}
            
            try:
                stats_data['missions'] = self._get_mission_stats(direction_id, date_debut, date_fin)
                logger.info("Mission stats collected")
            except Exception as e:
                logger.error(f"Error getting mission stats: {e}")
                stats_data['missions'] = self._get_default_mission_stats()
            
            try:
                stats_data['budget'] = self._get_budget_stats(direction_id, date_debut, date_fin)
                logger.info("Budget stats collected")
            except Exception as e:
                logger.error(f"Error getting budget stats: {e}")
                stats_data['budget'] = self._get_default_budget_stats()
            
            try:
                stats_data['collaborateurs'] = self._get_collaborateur_stats(direction_id)
                logger.info("Collaborateur stats collected")
            except Exception as e:
                logger.error(f"Error getting collaborateur stats: {e}")
                stats_data['collaborateurs'] = self._get_default_collaborateur_stats()
            
            try:
                stats_data['vehicules'] = self._get_vehicule_stats()
                logger.info("Vehicule stats collected")
            except Exception as e:
                logger.error(f"Error getting vehicule stats: {e}")
                stats_data['vehicules'] = self._get_default_vehicule_stats()
            
            try:
                stats_data['anomalies'] = self._get_anomalie_stats(direction_id, date_debut, date_fin)
                logger.info("Anomalie stats collected")
            except Exception as e:
                logger.error(f"Error getting anomalie stats: {e}")
                stats_data['anomalies'] = self._get_default_anomalie_stats()
            
            try:
                stats_data['affectations'] = self._get_affectation_stats(direction_id, date_debut, date_fin)
                logger.info("Affectation stats collected")
            except Exception as e:
                logger.error(f"Error getting affectation stats: {e}")
                stats_data['affectations'] = self._get_default_affectation_stats()
            
            try:
                stats_data['kpis'] = self._get_kpis(direction_id, date_debut, date_fin)
                logger.info("KPIs collected")
            except Exception as e:
                logger.error(f"Error getting KPIs: {e}")
                stats_data['kpis'] = self._get_default_kpis()
            
            try:
                stats_data['missions_mensuelles'] = self._get_missions_mensuelles(direction_id, date_debut, date_fin)
                logger.info("Monthly missions collected")
            except Exception as e:
                logger.error(f"Error getting monthly missions: {e}")
                stats_data['missions_mensuelles'] = []
            
            try:
                stats_data['top_collaborateurs'] = self._get_top_collaborateurs(direction_id, date_debut, date_fin)
                logger.info("Top collaborateurs collected")
            except Exception as e:
                logger.error(f"Error getting top collaborateurs: {e}")
                stats_data['top_collaborateurs'] = []
            
            return DashboardStatsSchema(**stats_data)
            
        except Exception as e:
            logger.error(f"Error in get_director_stats: {e}")
            raise
    
    def _get_mission_stats(self, direction_id: int, date_debut: date, date_fin: date) -> MissionStatsSchema:
        """Obtenir les statistiques des missions"""
        
        try:
            # Query avec des sous-requêtes plus simples
            missions_query = self.db.query(Mission).join(
                Directeur, Mission.directeur_id == Directeur.id
            ).filter(
                Directeur.direction_id == direction_id,
                Mission.dateDebut >= date_debut,
                Mission.dateDebut <= date_fin
            )
            
            total_missions = missions_query.count()
            
            # Utiliser des requêtes séparées pour éviter les problèmes de performance
            missions_en_cours = missions_query.filter(Mission.statut == "EN_COURS").count()
            missions_terminees = missions_query.filter(Mission.statut == "TERMINEE").count()
            missions_creees = missions_query.filter(Mission.statut == "CREEE").count()
            missions_validees = missions_query.filter(Mission.statut == "VALIDEE").count()
            
            pourcentage_completion = (missions_terminees / total_missions * 100) if total_missions > 0 else 0
            
            return MissionStatsSchema(
                total_missions=total_missions,
                missions_en_cours=missions_en_cours,
                missions_terminees=missions_terminees,
                missions_creees=missions_creees,
                missions_validees=missions_validees,
                pourcentage_completion=round(pourcentage_completion, 2)
            )
        except Exception as e:
            logger.error(f"Error in _get_mission_stats: {e}")
            raise
    
    def _get_budget_stats(self, direction_id: int, date_debut: date, date_fin: date) -> BudgetStatsSchema:
        """Obtenir les statistiques budgétaires"""
        
        try:
            # Budget total alloué pour la période
            budget_query = self.db.query(
                func.coalesce(func.sum(BudgetMensuel.montantAlloue), 0).label('total_alloue'),
                func.coalesce(func.sum(BudgetMensuel.montantConsomme), 0).label('total_consomme')
            ).filter(
                BudgetMensuel.direction_id == direction_id,
                BudgetMensuel.annee >= date_debut.year,
                BudgetMensuel.annee <= date_fin.year
            ).first()
            
            budget_total_alloue = Decimal(str(budget_query.total_alloue or 0))
            budget_consomme = Decimal(str(budget_query.total_consomme or 0))
            budget_restant = budget_total_alloue - budget_consomme
            
            pourcentage_consommation = (
                float(budget_consomme / budget_total_alloue * 100) 
                if budget_total_alloue > 0 else 0
            )
            
            # Montant en attente de validation - requête simplifiée
            montant_en_attente_query = self.db.query(
                func.coalesce(func.sum(Affectation.montantCalcule), 0)
            ).join(
                Mission, Affectation.mission_id == Mission.id
            ).join(
                Directeur, Mission.directeur_id == Directeur.id
            ).filter(
                Directeur.direction_id == direction_id,
                Affectation.statut_validation == "EN_ATTENTE",
                Mission.dateDebut >= date_debut,
                Mission.dateDebut <= date_fin
            ).scalar()
            
            montant_en_attente = Decimal(str(montant_en_attente_query or 0))
            
            return BudgetStatsSchema(
                budget_total_alloue=budget_total_alloue,
                budget_consomme=budget_consomme,
                budget_restant=budget_restant,
                pourcentage_consommation=round(pourcentage_consommation, 2),
                montant_en_attente_validation=montant_en_attente
            )
        except Exception as e:
            logger.error(f"Error in _get_budget_stats: {e}")
            raise
    
    def _get_collaborateur_stats(self, direction_id: int) -> CollaborateurStatsSchema:
        """Obtenir les statistiques des collaborateurs"""
        
        try:
            total_collaborateurs = self.db.query(Collaborateur).filter(
                Collaborateur.direction_id == direction_id
            ).count()
            
            collaborateurs_disponibles = self.db.query(Collaborateur).filter(
                Collaborateur.direction_id == direction_id,
                Collaborateur.disponible == True
            ).count()
            
            # Collaborateurs en mission - requête simplifiée avec subquery
            collaborateurs_en_mission_subquery = self.db.query(
                Affectation.collaborateur_id
            ).join(
                Mission, Affectation.mission_id == Mission.id
            ).filter(
                Mission.statut == "EN_COURS",
                Mission.dateDebut <= datetime.now().date(),
                Mission.dateFin >= datetime.now().date()
            ).distinct().subquery()
            
            collaborateurs_en_mission = self.db.query(Collaborateur).filter(
                Collaborateur.direction_id == direction_id,
                Collaborateur.id.in_(
                    self.db.query(collaborateurs_en_mission_subquery.c.collaborateur_id)
                )
            ).count()
            
            taux_occupation = (
                (collaborateurs_en_mission / total_collaborateurs * 100) 
                if total_collaborateurs > 0 else 0
            )
            
            return CollaborateurStatsSchema(
                total_collaborateurs=total_collaborateurs,
                collaborateurs_disponibles=collaborateurs_disponibles,
                collaborateurs_en_mission=collaborateurs_en_mission,
                taux_occupation=round(taux_occupation, 2)
            )
        except Exception as e:
            logger.error(f"Error in _get_collaborateur_stats: {e}")
            raise
    
    def _get_vehicule_stats(self) -> VehiculeStatsSchema:
        """Obtenir les statistiques des véhicules"""
        
        try:
            total_vehicules = self.db.query(Vehicule).count()
            
            # Véhicules en mission - requête simplifiée
            vehicules_en_mission_subquery = self.db.query(
                Mission.vehicule_id
            ).filter(
                Mission.statut == "EN_COURS",
                Mission.dateDebut <= datetime.now().date(),
                Mission.dateFin >= datetime.now().date(),
                Mission.vehicule_id.isnot(None)
            ).distinct().subquery()
            
            vehicules_en_mission = self.db.query(vehicules_en_mission_subquery).count()
            vehicules_disponibles = max(0, total_vehicules - vehicules_en_mission)
            
            taux_utilisation = (
                (vehicules_en_mission / total_vehicules * 100) 
                if total_vehicules > 0 else 0
            )
            
            return VehiculeStatsSchema(
                total_vehicules=total_vehicules,
                vehicules_disponibles=vehicules_disponibles,
                vehicules_en_mission=vehicules_en_mission,
                taux_utilisation=round(taux_utilisation, 2)
            )
        except Exception as e:
            logger.error(f"Error in _get_vehicule_stats: {e}")
            raise
    
    def _get_anomalie_stats(self, direction_id: int, date_debut: date, date_fin: date) -> AnomalieStatsSchema:
        """Obtenir les statistiques des anomalies"""
        
        try:
            # Requête de base avec join simplifié
            anomalies_query = self.db.query(Anomalie).join(
                Mission, Anomalie.mission_id == Mission.id
            ).join(
                Directeur, Mission.directeur_id == Directeur.id
            ).filter(
                Directeur.direction_id == direction_id,
                Anomalie.dateDetection >= date_debut,
                Anomalie.dateDetection <= date_fin
            )
            
            total_anomalies = anomalies_query.count()
            anomalies_nouvelles = anomalies_query.filter(Anomalie.statut == "NOUVELLE").count()
            anomalies_en_cours = anomalies_query.filter(Anomalie.statut == "EN_COURS").count()
            anomalies_resolues = anomalies_query.filter(Anomalie.statut == "RESOLUE").count()
            anomalies_critiques = anomalies_query.filter(Anomalie.priorite == "HAUTE").count()
            
            return AnomalieStatsSchema(
                total_anomalies=total_anomalies,
                anomalies_nouvelles=anomalies_nouvelles,
                anomalies_en_cours=anomalies_en_cours,
                anomalies_resolues=anomalies_resolues,
                anomalies_critiques=anomalies_critiques
            )
        except Exception as e:
            logger.error(f"Error in _get_anomalie_stats: {e}")
            raise
    
    def _get_affectation_stats(self, direction_id: int, date_debut: date, date_fin: date) -> AffectationValidationSchema:
        """Obtenir les statistiques des affectations et validations"""
        
        try:
            # Requête de base
            affectations_query = self.db.query(Affectation).join(
                Mission, Affectation.mission_id == Mission.id
            ).join(
                Directeur, Mission.directeur_id == Directeur.id
            ).filter(
                Directeur.direction_id == direction_id,
                Mission.dateDebut >= date_debut,
                Mission.dateDebut <= date_fin
            )
            
            total_affectations = affectations_query.count()
            en_attente_validation = affectations_query.filter(Affectation.statut_validation == "EN_ATTENTE").count()
            validees = affectations_query.filter(Affectation.statut_validation == "VALIDEE").count()
            rejetees = affectations_query.filter(Affectation.statut_validation == "REJETEE").count()
            
            # Montant en attente
            montant_en_attente_query = affectations_query.filter(
                Affectation.statut_validation == "EN_ATTENTE"
            ).with_entities(func.coalesce(func.sum(Affectation.montantCalcule), 0)).scalar()
            
            montant_en_attente = Decimal(str(montant_en_attente_query or 0))
            
            return AffectationValidationSchema(
                total_affectations=total_affectations,
                en_attente_validation=en_attente_validation,
                validees=validees,
                rejetees=rejetees,
                montant_en_attente=montant_en_attente
            )
        except Exception as e:
            logger.error(f"Error in _get_affectation_stats: {e}")
            raise
    
    def _get_kpis(self, direction_id: int, date_debut: date, date_fin: date) -> KPISchema:
        """Calculer les KPIs"""
        
        try:
            # Requête de base pour les affectations dans la période
            base_affectations = self.db.query(Affectation).join(
                Mission, Affectation.mission_id == Mission.id
            ).join(
                Directeur, Mission.directeur_id == Directeur.id
            ).filter(
                Directeur.direction_id == direction_id,
                Mission.dateDebut >= date_debut,
                Mission.dateDebut <= date_fin
            )
            
            # Temps moyen de validation (en jours) - utiliser DATEDIFF ou équivalent selon votre DB
            # Note: DATEDIFF peut ne pas être disponible dans toutes les bases de données
            # Utilisation d'une approche plus compatible
            affectations_validees = base_affectations.filter(
                Affectation.statut_validation == "VALIDEE",
                Affectation.date_validation.isnot(None)
            ).all()
            
            temps_validation = 0
            if affectations_validees:
                total_jours = sum([
                    (aff.date_validation.date() - aff.mission.dateDebut).days 
                    for aff in affectations_validees
                ])
                temps_validation = total_jours / len(affectations_validees)
            
            # Taux de validation
            total_affectations = base_affectations.count()
            affectations_validees_count = base_affectations.filter(
                Affectation.statut_validation == "VALIDEE"
            ).count()
            
            taux_validation = (
                (affectations_validees_count / total_affectations * 100) 
                if total_affectations > 0 else 0
            )
            
            # Coût moyen par mission
            cout_total_query = base_affectations.with_entities(
                func.coalesce(func.sum(Affectation.montantCalcule), 0)
            ).scalar()
            
            cout_total = Decimal(str(cout_total_query or 0))
            
            nombre_missions = self.db.query(Mission).join(
                Directeur, Mission.directeur_id == Directeur.id
            ).filter(
                Directeur.direction_id == direction_id,
                Mission.dateDebut >= date_debut,
                Mission.dateDebut <= date_fin
            ).count()
            
            cout_moyen_mission = (
                cout_total / nombre_missions if nombre_missions > 0 else Decimal('0')
            )
            
            # Économie budget
            budget_stats = self._get_budget_stats(direction_id, date_debut, date_fin)
            economie_budget = budget_stats.budget_restant
            
            return KPISchema(
                temps_moyen_validation=round(float(temps_validation), 2),
                taux_validation=round(taux_validation, 2),
                cout_moyen_mission=cout_moyen_mission,
                economie_budget=economie_budget
            )
        except Exception as e:
            logger.error(f"Error in _get_kpis: {e}")
            raise
    
    def _get_missions_mensuelles(self, direction_id: int, date_debut: date, date_fin: date) -> List[MissionMensuelleSchema]:
        """Obtenir les données mensuelles des missions"""
        
        try:
            # Requête avec agrégation mensuelle
            missions_mensuelles = self.db.query(
                extract('month', Mission.dateDebut).label('mois'),
                func.count(Mission.id).label('nombre_missions'),
                func.coalesce(func.sum(Affectation.montantCalcule), 0).label('budget_consomme')
            ).select_from(Mission).outerjoin(
                Affectation, Mission.id == Affectation.mission_id
            ).join(
                Directeur, Mission.directeur_id == Directeur.id
            ).filter(
                Directeur.direction_id == direction_id,
                Mission.dateDebut >= date_debut,
                Mission.dateDebut <= date_fin
            ).group_by(extract('month', Mission.dateDebut)).all()
            
            result = []
            for row in missions_mensuelles:
                mois = int(row.mois)
                result.append(MissionMensuelleSchema(
                    mois=mois,
                    nom_mois=calendar.month_name[mois],
                    nombre_missions=row.nombre_missions,
                    budget_consomme=Decimal(str(row.budget_consomme or 0))
                ))
            
            return result
        except Exception as e:
            logger.error(f"Error in _get_missions_mensuelles: {e}")
            raise
    
    def _get_top_collaborateurs(self, direction_id: int, date_debut: date, date_fin: date) -> List[TopCollaborateurSchema]:
        """Obtenir le top des collaborateurs par nombre de missions"""
        
        try:
            # Requête pour le top des collaborateurs
            top_collaborateurs = self.db.query(
                Collaborateur.nom,
                Collaborateur.matricule,
                func.count(Mission.id).label('nombre_missions'),
                func.coalesce(func.sum(Affectation.montantCalcule), 0).label('montant_total')
            ).select_from(Collaborateur).join(
                Affectation, Collaborateur.id == Affectation.collaborateur_id
            ).join(
                Mission, Affectation.mission_id == Mission.id
            ).join(
                Directeur, Mission.directeur_id == Directeur.id
            ).filter(
                Directeur.direction_id == direction_id,
                Mission.dateDebut >= date_debut,
                Mission.dateDebut <= date_fin
            ).group_by(
                Collaborateur.id, Collaborateur.nom, Collaborateur.matricule
            ).order_by(desc('nombre_missions')).limit(10).all()
            
            result = []
            for row in top_collaborateurs:
                # Séparer nom et prénom
                nom_complet = row.nom.split(' ', 1) if row.nom else ['', '']
                nom = nom_complet[0]
                prenom = nom_complet[1] if len(nom_complet) > 1 else ""
                
                result.append(TopCollaborateurSchema(
                    nom=nom,
                    prenom=prenom,
                    matricule=row.matricule or "",
                    nombre_missions=row.nombre_missions,
                    montant_total=Decimal(str(row.montant_total or 0))
                ))
            
            return result
        except Exception as e:
            logger.error(f"Error in _get_top_collaborateurs: {e}")
            raise
    
    # Méthodes pour retourner des valeurs par défaut en cas d'erreur
    def _get_default_mission_stats(self) -> MissionStatsSchema:
        return MissionStatsSchema(
            total_missions=0,
            missions_en_cours=0,
            missions_terminees=0,
            missions_creees=0,
            missions_validees=0,
            pourcentage_completion=0.0
        )
    
    def _get_default_budget_stats(self) -> BudgetStatsSchema:
        return BudgetStatsSchema(
            budget_total_alloue=Decimal('0'),
            budget_consomme=Decimal('0'),
            budget_restant=Decimal('0'),
            pourcentage_consommation=0.0,
            montant_en_attente_validation=Decimal('0')
        )
    
    def _get_default_collaborateur_stats(self) -> CollaborateurStatsSchema:
        return CollaborateurStatsSchema(
            total_collaborateurs=0,
            collaborateurs_disponibles=0,
            collaborateurs_en_mission=0,
            taux_occupation=0.0
        )
    
    def _get_default_vehicule_stats(self) -> VehiculeStatsSchema:
        return VehiculeStatsSchema(
            total_vehicules=0,
            vehicules_disponibles=0,
            vehicules_en_mission=0,
            taux_utilisation=0.0
        )
    
    def _get_default_anomalie_stats(self) -> AnomalieStatsSchema:
        return AnomalieStatsSchema(
            total_anomalies=0,
            anomalies_nouvelles=0,
            anomalies_en_cours=0,
            anomalies_resolues=0,
            anomalies_critiques=0
        )
    
    def _get_default_affectation_stats(self) -> AffectationValidationSchema:
        return AffectationValidationSchema(
            total_affectations=0,
            en_attente_validation=0,
            validees=0,
            rejetees=0,
            montant_en_attente=Decimal('0')
        )
    
    def _get_default_kpis(self) -> KPISchema:
        return KPISchema(
            temps_moyen_validation=0.0,
            taux_validation=0.0,
            cout_moyen_mission=Decimal('0'),
            economie_budget=Decimal('0')
        )
    
    def get_budget_mensuel_details(self, direction_id: int, annee: int) -> List[BudgetMensuelDetailSchema]:
        """Obtenir les détails budgétaires par mois"""
        
        try:
            budgets_mensuels = self.db.query(BudgetMensuel).filter(
                BudgetMensuel.direction_id == direction_id,
                BudgetMensuel.annee == annee
            ).all()
            
            result = []
            for budget in budgets_mensuels:
                # Compter les missions du mois
                nombre_missions = self.db.query(Mission).join(
                    Directeur, Mission.directeur_id == Directeur.id
                ).filter(
                    Directeur.direction_id == direction_id,
                    extract('month', Mission.dateDebut) == budget.mois,
                    extract('year', Mission.dateDebut) == budget.annee
                ).count()
                
                montant_restant = budget.montantAlloue - budget.montantConsomme
                pourcentage_consommation = (
                    float(budget.montantConsomme / budget.montantAlloue * 100)
                    if budget.montantAlloue > 0 else 0
                )
                
                result.append(BudgetMensuelDetailSchema(
                    mois=budget.mois,
                    annee=budget.annee,
                    nom_mois=calendar.month_name[budget.mois],
                    montant_alloue=budget.montantAlloue,
                    montant_consomme=budget.montantConsomme,
                    montant_restant=montant_restant,
                    pourcentage_consommation=round(pourcentage_consommation, 2),
                    nombre_missions=nombre_missions
                ))
            
            return sorted(result, key=lambda x: x.mois)
        except Exception as e:
            logger.error(f"Error in get_budget_mensuel_details: {e}")
            return []
    
    def get_alertes_directeur(self, directeur_id: int) -> List[AlerteSchema]:
        """Générer les alertes pour le directeur"""
        
        try:
            alertes = []
            directeur = self.db.query(Directeur).filter(Directeur.id == directeur_id).first()
            if not directeur:
                return alertes
            
            direction_id = directeur.direction_id
            
            # Alerte budget critique (> 90% consommé)
            try:
                budget_mois_courant = self.db.query(BudgetMensuel).filter(
                    BudgetMensuel.direction_id == direction_id,
                    BudgetMensuel.mois == datetime.now().month,
                    BudgetMensuel.annee == datetime.now().year
                ).first()
                
                if budget_mois_courant and budget_mois_courant.montantAlloue > 0:
                    pourcentage = float(budget_mois_courant.montantConsomme / budget_mois_courant.montantAlloue * 100)
                    if pourcentage > 90:
                        alertes.append(AlerteSchema(
                            type="BUDGET",
                            severite="ERROR",
                            titre="Budget critique",
                            message=f"Budget consommé à {pourcentage:.1f}% ce mois",
                            lien="/dashboard/budget"
                        ))
            except Exception as e:
                logger.error(f"Error checking budget alert: {e}")
            
            # Alerte anomalies non traitées
            try:
                anomalies_nouvelles = self.db.query(Anomalie).join(
                    Mission, Anomalie.mission_id == Mission.id
                ).join(
                    Directeur, Mission.directeur_id == Directeur.id
                ).filter(
                    Directeur.direction_id == direction_id,
                    Anomalie.statut == "NOUVELLE"
                ).count()
                
                if anomalies_nouvelles > 0:
                    alertes.append(AlerteSchema(
                        type="ANOMALIE",
                        severite="WARNING",
                        titre="Anomalies non traitées",
                        message=f"{anomalies_nouvelles} anomalie(s) en attente de traitement",
                        lien="/dashboard/anomalies"
                    ))
            except Exception as e:
                logger.error(f"Error checking anomalies alert: {e}")
            
            # Alerte affectations en attente
            try:
                affectations_en_attente = self.db.query(Affectation).join(
                    Mission, Affectation.mission_id == Mission.id
                ).join(
                    Directeur, Mission.directeur_id == Directeur.id
                ).filter(
                    Directeur.direction_id == direction_id,
                    Affectation.statut_validation == "EN_ATTENTE"
                ).count()
                
                if affectations_en_attente > 5:
                    alertes.append(AlerteSchema(
                        type="VALIDATION",
                        severite="INFO",
                        titre="Validations en attente",
                        message=f"{affectations_en_attente} affectation(s) en attente de validation",
                        lien="/dashboard/validations"
                    ))
            except Exception as e:
                logger.error(f"Error checking validations alert: {e}")
            
            return alertes
        except Exception as e:
            logger.error(f"Error in get_alertes_directeur: {e}")
            return []