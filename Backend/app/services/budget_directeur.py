from typing import List, Optional
from sqlalchemy.orm import Session
from sqlalchemy import func, extract
from decimal import Decimal

from app.models.models import BudgetMensuel, Direction, Mission, Affectation
from app.schemas.budget_directeur import BudgetMensuelResponse, StatistiquesBudget, ConsommationMission, BudgetMensuelUpdate

def get_mois_nom(mois: int) -> str:
    """Fonction utilitaire pour obtenir le nom du mois à partir de son numéro."""
    mois_noms = [
        "Janvier", "Février", "Mars", "Avril", "Mai", "Juin",
        "Juillet", "Août", "Septembre", "Octobre", "Novembre", "Décembre"
    ]
    return mois_noms[mois - 1] if 1 <= mois <= 12 else f"Mois {mois}"

def calculer_pourcentage_utilise(alloue: Decimal, consomme: Decimal) -> float:
    """Fonction utilitaire pour calculer le pourcentage d'utilisation du budget."""
    if alloue == 0:
        return 0.0
    return float((consomme / alloue) * 100)

def get_budgets_by_direction(
    db: Session,
    direction_id: int,
    annee: Optional[int] = None,
    mois: Optional[int] = None
) -> List[BudgetMensuelResponse]:
    """Récupère tous les budgets mensuels pour une direction spécifique."""
    query = db.query(BudgetMensuel).filter(
        BudgetMensuel.direction_id == direction_id
    )
    if annee:
        query = query.filter(BudgetMensuel.annee == annee)
    if mois:
        query = query.filter(BudgetMensuel.mois == mois)

    budgets = query.order_by(BudgetMensuel.annee.desc(), BudgetMensuel.mois.desc()).all()

    direction = db.query(Direction).filter(Direction.id == direction_id).first()
    direction_nom = direction.nom if direction else "Direction inconnue"

    result = []
    for budget in budgets:
        result.append(BudgetMensuelResponse(
            id=budget.id,
            direction_id=budget.direction_id,
            direction_nom=direction_nom,
            mois=budget.mois,
            mois_nom=get_mois_nom(budget.mois),
            annee=budget.annee,
            montantAlloue=budget.montantAlloue,
            montantConsomme=budget.montantConsomme,
            pourcentage_utilise=calculer_pourcentage_utilise(budget.montantAlloue, budget.montantConsomme),
            budget_restant=budget.montantAlloue - budget.montantConsomme,
            created_at=budget.created_at,
            updated_at=budget.updated_at
        ))
    return result

def get_budget_statistics_by_direction(
    db: Session,
    direction_id: int,
    annee: Optional[int] = None
) -> StatistiquesBudget:
    """Obtient les statistiques globales du budget pour une direction spécifique."""
    query = db.query(BudgetMensuel).filter(
        BudgetMensuel.direction_id == direction_id
    )
    if annee:
        query = query.filter(BudgetMensuel.annee == annee)

    budgets = query.all()

    if not budgets:
        return StatistiquesBudget(
            total_alloue=Decimal('0'),
            total_consomme=Decimal('0'),
            budget_restant=Decimal('0'),
            pourcentage_utilise=0.0,
            nombre_budgets=0,
            moyenne_mensuelle=Decimal('0')
        )

    total_alloue = sum(b.montantAlloue for b in budgets)
    total_consomme = sum(b.montantConsomme for b in budgets)
    budget_restant = total_alloue - total_consomme
    pourcentage_utilise = calculer_pourcentage_utilise(total_alloue, total_consomme)
    moyenne_mensuelle = total_alloue / len(budgets) if budgets else Decimal('0')

    return StatistiquesBudget(
        total_alloue=total_alloue,
        total_consomme=total_consomme,
        budget_restant=budget_restant,
        pourcentage_utilise=pourcentage_utilise,
        nombre_budgets=len(budgets),
        moyenne_mensuelle=moyenne_mensuelle
    )

def get_budget_detail_by_id(
    db: Session,
    budget_id: int,
    direction_id: int
) -> Optional[BudgetMensuelResponse]:
    """Obtient les détails d'un budget mensuel spécifique."""
    budget = db.query(BudgetMensuel).filter(
        BudgetMensuel.id == budget_id,
        BudgetMensuel.direction_id == direction_id
    ).first()

    if not budget:
        return None

    direction = db.query(Direction).filter(Direction.id == budget.direction_id).first()
    direction_nom = direction.nom if direction else "Direction inconnue"

    return BudgetMensuelResponse(
        id=budget.id,
        direction_id=budget.direction_id,
        direction_nom=direction_nom,
        mois=budget.mois,
        mois_nom=get_mois_nom(budget.mois),
        annee=budget.annee,
        montantAlloue=budget.montantAlloue,
        montantConsomme=budget.montantConsomme,
        pourcentage_utilise=calculer_pourcentage_utilise(budget.montantAlloue, budget.montantConsomme),
        budget_restant=budget.montantAlloue - budget.montantConsomme,
        created_at=budget.created_at,
        updated_at=budget.updated_at
    )

def get_budget_consumptions(
    db: Session,
    budget_id: int,
    directeur_id: int
) -> Optional[List[ConsommationMission]]:
    """Obtient les détails des consommations pour un budget mensuel."""
    budget = db.query(BudgetMensuel).filter(
        BudgetMensuel.id == budget_id
    ).first()

    if not budget:
        return None

    missions = db.query(Mission).filter(
        Mission.directeur_id == directeur_id,
        extract('month', Mission.dateDebut) == budget.mois,
        extract('year', Mission.dateDebut) == budget.annee
    ).all()

    consumptions = []
    for mission in missions:
        montant_total = db.query(func.sum(Affectation.montantCalcule)).filter(
            Affectation.mission_id == mission.id
        ).scalar() or Decimal('0')

        nombre_collaborateurs = db.query(Affectation).filter(
            Affectation.mission_id == mission.id
        ).count()

        consumptions.append(ConsommationMission(
            mission_id=mission.id,
            objet=mission.objet,
            date_debut=mission.dateDebut,
            date_fin=mission.dateFin,
            montant_total=montant_total,
            nombre_collaborateurs=nombre_collaborateurs,
            statut=mission.statut
        ))
    return consumptions

def update_budget_initial(
    db: Session,
    budget_id: int,
    direction_id: int,
    budget_update: BudgetMensuelUpdate
) -> Optional[BudgetMensuelResponse]:
    """
    Met à jour le montant alloué d'un budget mensuel par le directeur.
    Seul le montant alloué peut être modifié par le directeur.
    """
    # Récupérer le budget existant
    budget = db.query(BudgetMensuel).filter(
        BudgetMensuel.id == budget_id,
        BudgetMensuel.direction_id == direction_id
    ).first()

    if not budget:
        return None

    # Vérifier que seul le montant alloué est fourni pour modification
    if budget_update.montantAlloue is not None:
        # Vérifier que le nouveau montant alloué est supérieur ou égal au montant consommé
        if budget_update.montantAlloue < budget.montantConsomme:
            raise ValueError("Le montant alloué ne peut pas être inférieur au montant déjà consommé")
        
        budget.montantAlloue = budget_update.montantAlloue
        budget.updated_at = db.query(func.now()).scalar()

    # Ignorer toute tentative de modification du montant consommé
    # (il ne peut être modifié que par le système lors de la création/modification de missions)

    try:
        db.commit()
        db.refresh(budget)
        
        # Retourner la réponse formatée
        return get_budget_detail_by_id(db, budget.id, direction_id)
    
    except Exception as e:
        db.rollback()
        raise e

def can_modify_budget(db: Session, budget_id: int, direction_id: int) -> tuple[bool, str]:
    """
    Vérifie si un budget peut être modifié par le directeur.
    Retourne un tuple (can_modify, reason)
    """
    budget = db.query(BudgetMensuel).filter(
        BudgetMensuel.id == budget_id,
        BudgetMensuel.direction_id == direction_id
    ).first()

    if not budget:
        return False, "Budget non trouvé"

    # On peut permettre la modification tant que le budget existe
    # La seule restriction est que le montant alloué doit être >= montant consommé
    return True, "Modification autorisée"