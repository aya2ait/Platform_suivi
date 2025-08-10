# app/routers/budget.py - Version modifiée pour gestion mensuelle
from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session
from typing import Annotated, List, Optional
from app.core.database import get_db
from app.core.auth_dependencies import get_current_directeur
from app.models.models import Directeur
from app.services.budget_service import BudgetService
from app.schemas.budget import (
    BudgetDetailResponse, BudgetAnalyseResponse, ComparaisonBudgetaire, 
    AlerteBudgetaire, BudgetUpdateRequest
)
from datetime import datetime

router = APIRouter(
    prefix="/budget",
    tags=["Budget"],
    responses={404: {"description": "Not found"}},
)

@router.get(
    "/details",
    response_model=BudgetDetailResponse,
    summary="Détails du budget",
    description="Obtenir les détails complets du budget du directeur connecté pour un mois donné"
)
async def get_budget_details(
    current_directeur: Annotated[Directeur, Depends(get_current_directeur)],
    db: Annotated[Session, Depends(get_db)],
    mois: Optional[str] = Query(None, description="Mois (format: 01, 02, ..., 12)"),
    annee: Optional[int] = Query(None, description="Année (format: 2025)")
):
    """
    Récupère les détails du budget pour le directeur connecté pour un mois spécifique.
    
    Inclut :
    - Montant initial et consommé (basé sur les remboursements réels)
    - Montant restant et pourcentages
    - Statut du budget (NORMAL, ATTENTION, CRITIQUE)
    
    Si mois/année non spécifiés, utilise le mois/année actuels.
    """
    try:
        budget = BudgetService.get_budget_details(db, current_directeur, mois, annee)
        return budget
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=str(e)
        )
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Erreur lors de la récupération des détails du budget"
        )

@router.get(
    "/analyse",
    response_model=BudgetAnalyseResponse,
    summary="Analyse complète du budget",
    description="Analyse détaillée du budget avec métriques et projections pour un mois"
)
async def get_budget_analyse(
    current_directeur: Annotated[Directeur, Depends(get_current_directeur)],
    db: Annotated[Session, Depends(get_db)],
    mois: Optional[str] = Query(None, description="Mois (format: 01, 02, ..., 12)"),
    annee: Optional[int] = Query(None, description="Année (format: 2025)")
):
    """
    Analyse complète du budget incluant :
    - Détails du budget pour le mois spécifié
    - Dépenses récentes du mois
    - Statistiques des missions du mois
    - Nombre de collaborateurs actifs
    - Moyenne des dépenses par mission du mois
    - Projection de fin de mois
    """
    try:
        analyse = BudgetService.get_budget_analyse_complete(db, current_directeur, mois, annee)
        return analyse
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Erreur lors de l'analyse du budget"
        )

@router.get(
    "/comparaison",
    response_model=ComparaisonBudgetaire,
    summary="Comparaison budgétaire",
    description="Comparaison des budgets sur plusieurs mois basée sur les remboursements réels"
)
async def get_comparaison_budgetaire(
    current_directeur: Annotated[Directeur, Depends(get_current_directeur)],
    db: Annotated[Session, Depends(get_db)],
    nb_mois: int = Query(6, ge=1, le=12, description="Nombre de mois à comparer")
):
    """
    Compare les budgets sur plusieurs mois en utilisant les remboursements réels.
    
    Fournit :
    - Statistiques mensuelles basées sur les remboursements
    - Tendance (HAUSSE, BAISSE, STABLE)
    - Évolution en pourcentage
    """
    try:
        comparaison = BudgetService.get_comparaison_budgetaire(db, current_directeur, nb_mois)
        return comparaison
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Erreur lors de la comparaison budgétaire"
        )

@router.get(
    "/alertes",
    response_model=List[AlerteBudgetaire],
    summary="Alertes budgétaires",
    description="Obtenir les alertes budgétaires actives pour un mois"
)
async def get_alertes_budgetaires(
    current_directeur: Annotated[Directeur, Depends(get_current_directeur)],
    db: Annotated[Session, Depends(get_db)],
    mois: Optional[str] = Query(None, description="Mois (format: 01, 02, ..., 12)"),
    annee: Optional[int] = Query(None, description="Année (format: 2025)")
):
    """
    Récupère les alertes budgétaires actives pour un mois spécifique :
    - Consommation élevée (>75%)
    - Consommation critique (>90%)
    - Projection de dépassement
    """
    try:
        alertes = BudgetService.get_alertes_budgetaires(db, current_directeur, mois, annee)
        return alertes
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Erreur lors de la récupération des alertes"
        )

@router.get(
    "/depenses-mensuelles",
    summary="Dépenses mensuelles",
    description="Historique des dépenses mois par mois basé sur les remboursements"
)
async def get_depenses_mensuelles(
    current_directeur: Annotated[Directeur, Depends(get_current_directeur)],
    db: Annotated[Session, Depends(get_db)],
    nb_mois: int = Query(12, ge=1, le=24, description="Nombre de mois d'historique")
):
    """
    Obtient l'historique des dépenses mois par mois basé sur les remboursements réels.
    
    Retourne pour chaque mois :
    - Le montant total des remboursements
    - Le nombre de remboursements
    - La période (mois/année)
    """
    try:
        depenses = BudgetService.get_depenses_par_mois(db, current_directeur, nb_mois)
        return {
            "depenses_mensuelles": depenses,
            "total_mois": len(depenses),
            "somme_totale": sum([d["montant_total"] for d in depenses])
        }
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Erreur lors de la récupération des dépenses mensuelles"
        )

@router.get(
    "/resume",
    summary="Résumé budget",
    description="Résumé rapide du budget avec les informations essentielles pour un mois"
)
async def get_budget_resume(
    current_directeur: Annotated[Directeur, Depends(get_current_directeur)],
    db: Annotated[Session, Depends(get_db)],
    mois: Optional[str] = Query(None, description="Mois (format: 01, 02, ..., 12)"),
    annee: Optional[int] = Query(None, description="Année (format: 2025)")
):
    """
    Résumé rapide du budget pour tableau de bord pour un mois spécifique.
    """
    try:
        budget = BudgetService.get_budget_details(db, current_directeur, mois, annee)
        alertes = BudgetService.get_alertes_budgetaires(db, current_directeur, mois, annee)
        
        return {
            "montant_initial": budget.montantInitial,
            "montant_consomme": budget.montantConsomme,
            "montant_restant": budget.montantRestant,
            "pourcentage_consomme": budget.pourcentageConsomme,
            "statut": budget.statut,
            "nombre_alertes": len(alertes),
            "niveau_alerte_max": max([a.niveau for a in alertes], default="INFO"),
            "periode": f"{budget.mois}/{budget.annee}"
        }
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Erreur lors de la récupération du résumé"
        )

@router.get(
    "/historique/{nb_mois}",
    summary="Historique budgétaire",
    description="Historique des consommations budgétaires basé sur les remboursements"
)
async def get_historique_budget(
    nb_mois: int,
    current_directeur: Annotated[Directeur, Depends(get_current_directeur)],
    db: Annotated[Session, Depends(get_db)]
):
    """
    Historique des consommations budgétaires sur N mois basé sur les remboursements réels.
    Utile pour les graphiques et analyses de tendance.
    """
    if nb_mois < 1 or nb_mois > 24:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Le nombre de mois doit être entre 1 et 24"
        )
    
    try:
        comparaison = BudgetService.get_comparaison_budgetaire(db, current_directeur, nb_mois)
        
        historique = []
        for stat in comparaison.statistiques:
            historique.append({
                "periode": f"{stat.mois}/{stat.annee}",
                "montant_alloue": stat.montant_alloue,
                "montant_consomme": stat.montant_consomme,
                "pourcentage_consomme": float(
                    (stat.montant_consomme / stat.montant_alloue * 100) 
                    if stat.montant_alloue > 0 else 0
                ),
                "nombre_missions": stat.nombre_missions
            })
        
        return {
            "historique": historique,
            "tendance_generale": comparaison.tendance,
            "evolution_pourcentage": comparaison.evolution_pourcentage
        }
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Erreur lors de la récupération de l'historique"
        )

@router.get(
    "/projections",
    summary="Projections budgétaires",
    description="Projections et prévisions budgétaires pour un mois"
)
async def get_projections_budget(
    current_directeur: Annotated[Directeur, Depends(get_current_directeur)],
    db: Annotated[Session, Depends(get_db)],
    mois: Optional[str] = Query(None, description="Mois (format: 01, 02, ..., 12)"),
    annee: Optional[int] = Query(None, description="Année (format: 2025)")
):
    """
    Projections budgétaires basées sur les tendances actuelles pour un mois donné.
    """
    try:
        analyse = BudgetService.get_budget_analyse_complete(db, current_directeur, mois, annee)
        budget = analyse.budget
        
        # Calculs de projections
        jour_actuel = datetime.now().day if not mois else 15  # Approximation si mois spécifié
        jours_restants = 30 - jour_actuel
        
        projection_lineaire = float(budget.montantConsomme) / jour_actuel * 30 if jour_actuel > 0 else 0
        
        return {
            "projection_fin_mois": analyse.projection_fin_mois,
            "projection_lineaire": projection_lineaire,
            "risque_depassement": projection_lineaire > float(budget.montantInitial),
            "montant_depassement_prevu": max(0, projection_lineaire - float(budget.montantInitial)),
            "periode": f"{budget.mois}/{budget.annee}",
            "recommandations": [
                "Surveiller les dépenses quotidiennes" if budget.pourcentageConsomme > 75 else "Budget sous contrôle",
                "Considérer reporter certaines missions non urgentes" if projection_lineaire > float(budget.montantInitial) else "Rythme de dépenses acceptable"
            ]
        }
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Erreur lors du calcul des projections"
        )

@router.get(
    "/mois/{mois}/annee/{annee}",
    response_model=BudgetDetailResponse,
    summary="Budget pour un mois/année spécifique",
    description="Obtenir les détails du budget pour un mois et une année spécifiques"
)
async def get_budget_mois_annee(
    mois: str,
    annee: int,
    current_directeur: Annotated[Directeur, Depends(get_current_directeur)],
    db: Annotated[Session, Depends(get_db)]
):
    """
    Récupère les détails du budget pour un mois et une année précis.
    
    Paramètres :
    - mois : Format "01", "02", ..., "12"
    - annee : Format 2025, 2024, etc.
    """
    # Validation du mois
    try:
        mois_int = int(mois)
        if mois_int < 1 or mois_int > 12:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Le mois doit être entre 01 et 12"
            )
        mois = str(mois_int).zfill(2)  # Formater avec zéro initial si nécessaire
    except ValueError:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Format de mois invalide"
        )
    
    # Validation de l'année
    if annee < 2020 or annee > 2030:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="L'année doit être entre 2020 et 2030"
        )
    
    try:
        budget = BudgetService.get_budget_details(db, current_directeur, mois, annee)
        return budget
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=str(e)
        )
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Erreur lors de la récupération du budget"
        )

@router.get(
    "/statistiques-annuelles/{annee}",
    summary="Statistiques annuelles",
    description="Statistiques budgétaires pour une année complète"
)
async def get_statistiques_annuelles(
    annee: int,
    current_directeur: Annotated[Directeur, Depends(get_current_directeur)],
    db: Annotated[Session, Depends(get_db)]
):
    """
    Obtient les statistiques budgétaires pour tous les mois d'une année.
    """
    if annee < 2020 or annee > 2030:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="L'année doit être entre 2020 et 2030"
        )
    
    try:
        statistiques_mensuelles = []
        total_annuel = 0
        
        for mois_num in range(1, 13):
            mois_str = str(mois_num).zfill(2)
            
            try:
                budget = BudgetService.get_budget_details(db, current_directeur, mois_str, annee)
                total_annuel += float(budget.montantConsomme)
                
                statistiques_mensuelles.append({
                    "mois": mois_str,
                    "nom_mois": [
                        "Janvier", "Février", "Mars", "Avril", "Mai", "Juin",
                        "Juillet", "Août", "Septembre", "Octobre", "Novembre", "Décembre"
                    ][mois_num - 1],
                    "montant_initial": float(budget.montantInitial),
                    "montant_consomme": float(budget.montantConsomme),
                    "montant_restant": float(budget.montantRestant),
                    "pourcentage_consomme": budget.pourcentageConsomme,
                    "statut": budget.statut
                })
            except:
                # Mois sans données
                statistiques_mensuelles.append({
                    "mois": mois_str,
                    "nom_mois": [
                        "Janvier", "Février", "Mars", "Avril", "Mai", "Juin",
                        "Juillet", "Août", "Septembre", "Octobre", "Novembre", "Décembre"
                    ][mois_num - 1],
                    "montant_initial": 0,
                    "montant_consomme": 0,
                    "montant_restant": 0,
                    "pourcentage_consomme": 0,
                    "statut": "AUCUNE_DONNEE"
                })
        
        return {
            "annee": annee,
            "statistiques_mensuelles": statistiques_mensuelles,
            "total_consomme_annuel": total_annuel,
            "mois_avec_donnees": len([s for s in statistiques_mensuelles if s["statut"] != "AUCUNE_DONNEE"])
        }
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Erreur lors de la récupération des statistiques annuelles"
        )