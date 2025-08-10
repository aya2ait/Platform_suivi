# app/services/validation_service.py
from sqlalchemy.orm import Session
from sqlalchemy import and_, or_
from app.models.models import (
    Affectation, Remboursement, Mission, Collaborateur, 
    Directeur, Direction, TypeCollaborateur, BudgetMensuel
)
from app.core.exceptions import BusinessException
from decimal import Decimal
from datetime import datetime
from typing import Optional

def to_decimal(value) -> Decimal:
    """Convertir une valeur en Decimal de manière sûre"""
    if isinstance(value, Decimal):
        return value
    return Decimal(str(value))

class ValidationService:
    """Service pour gérer la validation des affectations et création des remboursements"""
    
    @staticmethod
    def _get_or_create_budget_mensuel(
        db: Session, 
        direction: Direction, 
        mois: int, 
        annee: int,
        montant_initial: Optional[Decimal] = None
    ) -> BudgetMensuel:
        """
        Récupère ou crée un budget mensuel pour une direction et un mois/année spécifique
        """
        # 1. Chercher d'abord un budget existant pour ce mois/année
        budget_mensuel = db.query(BudgetMensuel).filter(
            and_(
                BudgetMensuel.direction_id == direction.id,
                BudgetMensuel.mois == mois,
                BudgetMensuel.annee == annee
            )
        ).first()
        
        if budget_mensuel:
            return budget_mensuel
        
        # 2. Si pas trouvé, créer un nouveau budget pour ce mois
        if montant_initial is None:
            # Vous devrez définir une logique pour déterminer le montant initial
            # par défaut. Ici, je propose de prendre le montant du mois précédent
            # ou un montant par défaut
            budget_precedent = db.query(BudgetMensuel).filter(
                BudgetMensuel.direction_id == direction.id
            ).order_by(BudgetMensuel.annee.desc(), BudgetMensuel.mois.desc()).first()
            
            if budget_precedent:
                montant_initial = budget_precedent.montantAlloue
            else:
                # Montant par défaut - à adapter selon vos besoins
                montant_initial = Decimal('100000.00')
        
        nouveau_budget = BudgetMensuel(
            direction_id=direction.id,
            mois=mois,
            annee=annee,
            montantAlloue=montant_initial,
            montantConsomme=Decimal('0.00')
        )
        
        db.add(nouveau_budget)
        db.flush()  # Pour obtenir l'ID sans faire un commit complet
        
        return nouveau_budget
    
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
            
            # 6. Déterminer le mois et l'année du remboursement
            mois_remboursement = mission.dateFin.month  # Maintenant un entier
            annee_remboursement = mission.dateFin.year
            
            # 7. Gérer le budget mensuel
            budget_mensuel = ValidationService._get_or_create_budget_mensuel(
                db, directeur.direction_rel, mois_remboursement, annee_remboursement
            )
            
            # 8. Vérifier le budget disponible
            budget_disponible = budget_mensuel.montantAlloue - budget_mensuel.montantConsomme
            montant_final_decimal = to_decimal(montant_final)
            
            if montant_final_decimal > budget_disponible:
                raise BusinessException(
                    f"Budget insuffisant. Disponible: {budget_disponible}, Demandé: {montant_final_decimal}"
                )
            
            # 9. Mettre à jour l'affectation
            affectation.statut_validation = "VALIDEE"
            affectation.date_validation = datetime.utcnow()
            affectation.montant_valide = montant_final
            affectation.commentaire_validation = commentaire_validation
            affectation.validee_par_directeur_id = directeur.id
            
            # 10. Créer le remboursement
            remboursement = Remboursement(
                affectation_id=affectation.id,
                matriculeMission=f"{collaborateur.matricule}-{mission.id}",
                nom=f"{collaborateur.nom}",
                mois=str(mois_remboursement).zfill(2),  # Convertir en string avec padding 0
                annee=annee_remboursement,
                montant=montant_final
            )
            
            db.add(remboursement)
            
            # 11. Mettre à jour le montant consommé du budget
            budget_mensuel.montantConsomme += montant_final_decimal
            
            # 12. Sauvegarder les changements
            db.commit()
            db.refresh(remboursement)
            
            return {
                "success": True,
                "message": "Affectation validée avec succès",
                "affectation_id": affectation.id,
                "remboursement_id": remboursement.id,
                "montant_valide": float(montant_final),
                "mois": mois_remboursement,
                "annee": annee_remboursement,
                "budget_restant": float(budget_mensuel.montantAlloue - budget_mensuel.montantConsomme)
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
    
    @staticmethod
    def get_budget_mensuel(
        db: Session,
        directeur: Directeur,
        mois: int,
        annee: int
    ) -> dict:
        """Récupérer les informations du budget mensuel"""
        
        budget_mensuel = db.query(BudgetMensuel).filter(
            and_(
                BudgetMensuel.direction_id == directeur.direction_id,
                BudgetMensuel.mois == mois,
                BudgetMensuel.annee == annee
            )
        ).first()
        
        if not budget_mensuel:
            # Si pas de budget défini pour ce mois, retourner des valeurs par défaut
            return {
                "nom_direction": directeur.direction_rel.nom,
                "mois": mois,
                "annee": annee,
                "montant_alloue": 0.00,
                "montant_consomme": 0.00,
                "montant_disponible": 0.00,
                "pourcentage_utilise": 0.0,
                "budget_existe": False
            }
        
        montant_disponible = budget_mensuel.montantAlloue - budget_mensuel.montantConsomme
        pourcentage_utilise = (budget_mensuel.montantConsomme / budget_mensuel.montantAlloue * 100) if budget_mensuel.montantAlloue > 0 else 0
        
        return {
            "nom_direction": directeur.direction_rel.nom,
            "mois": mois,
            "annee": annee,
            "montant_alloue": float(budget_mensuel.montantAlloue),
            "montant_consomme": float(budget_mensuel.montantConsomme),
            "montant_disponible": float(montant_disponible),
            "pourcentage_utilise": round(float(pourcentage_utilise), 2),
            "budget_existe": True
        }
    
    @staticmethod
    def creer_budget_mensuel(
        db: Session,
        directeur: Directeur,
        mois: int,
        annee: int,
        montant_alloue: Decimal
    ) -> dict:
        """Créer un nouveau budget mensuel pour une direction"""
        try:
            # Vérifier si le budget existe déjà
            budget_existant = db.query(BudgetMensuel).filter(
                and_(
                    BudgetMensuel.direction_id == directeur.direction_id,
                    BudgetMensuel.mois == mois,
                    BudgetMensuel.annee == annee
                )
            ).first()
            
            if budget_existant:
                raise BusinessException("Un budget existe déjà pour ce mois et cette année")
            
            # Créer le nouveau budget
            nouveau_budget = BudgetMensuel(
                direction_id=directeur.direction_id,
                mois=mois,
                annee=annee,
                montantAlloue=to_decimal(montant_alloue),
                montantConsomme=Decimal('0.00')
            )
            
            db.add(nouveau_budget)
            db.commit()
            db.refresh(nouveau_budget)
            
            return {
                "success": True,
                "message": "Budget mensuel créé avec succès",
                "budget_id": nouveau_budget.id,
                "mois": mois,
                "annee": annee,
                "montant_alloue": float(montant_alloue)
            }
            
        except Exception as e:
            db.rollback()
            raise BusinessException(f"Erreur lors de la création du budget: {str(e)}")
    
    @staticmethod
    def modifier_budget_mensuel(
        db: Session,
        directeur: Directeur,
        mois: int,
        annee: int,
        nouveau_montant_alloue: Decimal
    ) -> dict:
        """Modifier le montant alloué d'un budget mensuel existant"""
        try:
            budget = db.query(BudgetMensuel).filter(
                and_(
                    BudgetMensuel.direction_id == directeur.direction_id,
                    BudgetMensuel.mois == mois,
                    BudgetMensuel.annee == annee
                )
            ).first()
            
            if not budget:
                raise BusinessException("Budget mensuel non trouvé")
            
            # Vérifier que le nouveau montant est suffisant par rapport au consommé
            if to_decimal(nouveau_montant_alloue) < budget.montantConsomme:
                raise BusinessException(
                    f"Le nouveau montant ({nouveau_montant_alloue}) ne peut pas être inférieur "
                    f"au montant déjà consommé ({budget.montantConsomme})"
                )
            
            ancien_montant = budget.montantAlloue
            budget.montantAlloue = to_decimal(nouveau_montant_alloue)
            
            db.commit()
            
            return {
                "success": True,
                "message": "Budget mensuel modifié avec succès",
                "ancien_montant": float(ancien_montant),
                "nouveau_montant": float(nouveau_montant_alloue),
                "montant_disponible": float(budget.montantAlloue - budget.montantConsomme)
            }
            
        except Exception as e:
            db.rollback()
            raise BusinessException(f"Erreur lors de la modification du budget: {str(e)}")
    
    @staticmethod
    def get_historique_budgets(
        db: Session,
        directeur: Directeur,
        annee: Optional[int] = None,
        limit: int = 12
    ) -> list:
        """Récupérer l'historique des budgets mensuels d'une direction"""
        
        query = db.query(BudgetMensuel).filter(
            BudgetMensuel.direction_id == directeur.direction_id
        )
        
        if annee:
            query = query.filter(BudgetMensuel.annee == annee)
        
        budgets = query.order_by(
            BudgetMensuel.annee.desc(), 
            BudgetMensuel.mois.desc()
        ).limit(limit).all()
        
        return [
            {
                "mois": budget.mois,
                "annee": budget.annee,
                "montant_alloue": float(budget.montantAlloue),
                "montant_consomme": float(budget.montantConsomme),
                "montant_disponible": float(budget.montantAlloue - budget.montantConsomme),
                "pourcentage_utilise": round(float(budget.montantConsomme / budget.montantAlloue * 100), 2) if budget.montantAlloue > 0 else 0
            }
            for budget in budgets
        ]