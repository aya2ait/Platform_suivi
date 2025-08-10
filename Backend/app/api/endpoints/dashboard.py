# app/api/routes/dashboard.py
from fastapi import APIRouter, Depends, HTTPException, status, Query, Response
from sqlalchemy.orm import Session
from sqlalchemy.exc import SQLAlchemyError, IntegrityError, OperationalError
from typing import Optional, List
from datetime import date, datetime
import io
import json
import logging
import traceback

from app.core.database import get_db
from app.core.auth_dependencies import get_current_directeur, can_access_stats
from app.services.dashboard_service import DashboardService
from app.schemas.dashboard_schemas import (
    DashboardStatsSchema, DirectionStatsSchema, AlerteSchema,
    BudgetMensuelDetailSchema, PeriodeStatsSchema, ExportStatsSchema
)
from app.models.models import Directeur

# Configure logging
logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/dashboard", tags=["Dashboard Directeur"])

def handle_service_error(e: Exception, operation: str) -> HTTPException:
    """Gestionnaire centralisé des erreurs de service"""
    
    # Log détaillé de l'erreur
    logger.error(f"Error in {operation}: {str(e)}")
    logger.error(f"Traceback: {traceback.format_exc()}")
    
    # Gestion spécifique par type d'erreur
    if isinstance(e, OperationalError):
        logger.error(f"Database operational error in {operation}: {e}")
        return HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Service temporairement indisponible - problème de base de données"
        )
    elif isinstance(e, IntegrityError):
        logger.error(f"Database integrity error in {operation}: {e}")
        return HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Erreur d'intégrité des données"
        )
    elif isinstance(e, SQLAlchemyError):
        logger.error(f"Database error in {operation}: {e}")
        return HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Erreur de base de données"
        )
    elif isinstance(e, ValueError):
        logger.warning(f"Value error in {operation}: {e}")
        return HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e)
        )
    else:
        logger.error(f"Unexpected error in {operation}: {e}")
        return HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Erreur interne du serveur: {operation}"
        )

@router.get("/stats", response_model=DashboardStatsSchema)
async def get_dashboard_stats(
    db: Session = Depends(get_db),
    current_directeur: Directeur = Depends(get_current_directeur),
    date_debut: Optional[date] = Query(None, description="Date de début (YYYY-MM-DD)"),
    date_fin: Optional[date] = Query(None, description="Date de fin (YYYY-MM-DD)")
):
    """
    Obtenir toutes les statistiques du tableau de bord pour le directeur connecté
    """
    logger.info(f"Getting dashboard stats for directeur {current_directeur.id}")
    
    try:
        # Validation des paramètres
        if date_debut and date_fin and date_debut > date_fin:
            raise ValueError("La date de début doit être antérieure à la date de fin")
        
        # Limiter la plage de dates pour éviter les requêtes trop lourdes
        if date_debut and date_fin:
            delta = date_fin - date_debut
            if delta.days > 365:
                raise ValueError("La période ne peut pas dépasser 365 jours")
        
        dashboard_service = DashboardService(db)
        
        # Log des paramètres de la requête
        logger.info(f"Dashboard stats requested - Director: {current_directeur.id}, "
                   f"Period: {date_debut} to {date_fin}")
        
        stats = dashboard_service.get_director_stats(
            directeur_id=current_directeur.id,
            date_debut=date_debut,
            date_fin=date_fin
        )
        
        logger.info(f"Dashboard stats successfully retrieved for director {current_directeur.id}")
        return stats
        
    except Exception as e:
        raise handle_service_error(e, "get_dashboard_stats")

@router.get("/stats/missions", response_model=dict)
async def get_mission_stats(
    db: Session = Depends(get_db),
    current_directeur: Directeur = Depends(get_current_directeur),
    date_debut: Optional[date] = Query(None, description="Date de début"),
    date_fin: Optional[date] = Query(None, description="Date de fin")
):
    """
    Obtenir uniquement les statistiques des missions
    """
    try:
        dashboard_service = DashboardService(db)
        stats = dashboard_service.get_director_stats(
            directeur_id=current_directeur.id,
            date_debut=date_debut,
            date_fin=date_fin
        )
        return {
            "missions": stats.missions,
            "missions_mensuelles": stats.missions_mensuelles
        }
    except Exception as e:
        raise handle_service_error(e, "get_mission_stats")

@router.get("/stats/budget", response_model=dict)
async def get_budget_stats(
    db: Session = Depends(get_db),
    current_directeur: Directeur = Depends(get_current_directeur),
    date_debut: Optional[date] = Query(None, description="Date de début"),
    date_fin: Optional[date] = Query(None, description="Date de fin")
):
    """
    Obtenir les statistiques budgétaires
    """
    try:
        dashboard_service = DashboardService(db)
        stats = dashboard_service.get_director_stats(
            directeur_id=current_directeur.id,
            date_debut=date_debut,
            date_fin=date_fin
        )
        return {
            "budget": stats.budget,
            "kpis": stats.kpis
        }
    except Exception as e:
        raise handle_service_error(e, "get_budget_stats")

@router.get("/stats/collaborateurs", response_model=dict)
async def get_collaborateur_stats(
    db: Session = Depends(get_db),
    current_directeur: Directeur = Depends(get_current_directeur)
):
    """
    Obtenir les statistiques des collaborateurs
    """
    try:
        dashboard_service = DashboardService(db)
        stats = dashboard_service.get_director_stats(
            directeur_id=current_directeur.id
        )
        return {
            "collaborateurs": stats.collaborateurs,
            "top_collaborateurs": stats.top_collaborateurs
        }
    except Exception as e:
        raise handle_service_error(e, "get_collaborateur_stats")

@router.get("/stats/vehicules", response_model=dict)
async def get_vehicule_stats(
    db: Session = Depends(get_db),
    current_directeur: Directeur = Depends(get_current_directeur)
):
    """
    Obtenir les statistiques des véhicules
    """
    try:
        dashboard_service = DashboardService(db)
        stats = dashboard_service.get_director_stats(
            directeur_id=current_directeur.id
        )
        return {
            "vehicules": stats.vehicules
        }
    except Exception as e:
        raise handle_service_error(e, "get_vehicule_stats")

@router.get("/stats/anomalies", response_model=dict)
async def get_anomalie_stats(
    db: Session = Depends(get_db),
    current_directeur: Directeur = Depends(get_current_directeur),
    date_debut: Optional[date] = Query(None, description="Date de début"),
    date_fin: Optional[date] = Query(None, description="Date de fin")
):
    """
    Obtenir les statistiques des anomalies
    """
    try:
        dashboard_service = DashboardService(db)
        stats = dashboard_service.get_director_stats(
            directeur_id=current_directeur.id,
            date_debut=date_debut,
            date_fin=date_fin
        )
        return {
            "anomalies": stats.anomalies
        }
    except Exception as e:
        raise handle_service_error(e, "get_anomalie_stats")

@router.get("/stats/affectations", response_model=dict)
async def get_affectation_stats(
    db: Session = Depends(get_db),
    current_directeur: Directeur = Depends(get_current_directeur),
    date_debut: Optional[date] = Query(None, description="Date de début"),
    date_fin: Optional[date] = Query(None, description="Date de fin")
):
    """
    Obtenir les statistiques des affectations et validations
    """
    try:
        dashboard_service = DashboardService(db)
        stats = dashboard_service.get_director_stats(
            directeur_id=current_directeur.id,
            date_debut=date_debut,
            date_fin=date_fin
        )
        return {
            "affectations": stats.affectations
        }
    except Exception as e:
        raise handle_service_error(e, "get_affectation_stats")

@router.get("/budget/mensuel/{annee}", response_model=List[BudgetMensuelDetailSchema])
async def get_budget_mensuel_details(
    annee: int,
    db: Session = Depends(get_db),
    current_directeur: Directeur = Depends(get_current_directeur)
):
    """
    Obtenir les détails budgétaires par mois pour une année donnée
    """
    try:
        # Validation de l'année
        current_year = datetime.now().year
        if annee < 2020 or annee > current_year + 1:
            raise ValueError(f"Année invalide. Doit être entre 2020 et {current_year + 1}")
        
        dashboard_service = DashboardService(db)
        budget_details = dashboard_service.get_budget_mensuel_details(
            direction_id=current_directeur.direction_id,
            annee=annee
        )
        return budget_details
    except Exception as e:
        raise handle_service_error(e, "get_budget_mensuel_details")

@router.get("/alertes", response_model=List[AlerteSchema])
async def get_alertes_directeur(
    db: Session = Depends(get_db),
    current_directeur: Directeur = Depends(get_current_directeur)
):
    """
    Obtenir les alertes du tableau de bord pour le directeur
    """
    try:
        dashboard_service = DashboardService(db)
        alertes = dashboard_service.get_alertes_directeur(
            directeur_id=current_directeur.id
        )
        return alertes
    except Exception as e:
        raise handle_service_error(e, "get_alertes_directeur")

@router.get("/kpis", response_model=dict)
async def get_kpis(
    db: Session = Depends(get_db),
    current_directeur: Directeur = Depends(get_current_directeur),
    date_debut: Optional[date] = Query(None, description="Date de début"),
    date_fin: Optional[date] = Query(None, description="Date de fin")
):
    """
    Obtenir les indicateurs clés de performance (KPIs)
    """
    try:
        dashboard_service = DashboardService(db)
        stats = dashboard_service.get_director_stats(
            directeur_id=current_directeur.id,
            date_debut=date_debut,
            date_fin=date_fin
        )
        return {
            "kpis": stats.kpis
        }
    except Exception as e:
        raise handle_service_error(e, "get_kpis")

@router.get("/resume-rapide")
async def get_resume_rapide(
    db: Session = Depends(get_db),
    current_directeur: Directeur = Depends(get_current_directeur)
):
    """
    Obtenir un résumé rapide pour l'affichage en page d'accueil
    """
    try:
        dashboard_service = DashboardService(db)
        
        # Utiliser une période réduite pour le résumé rapide
        stats = dashboard_service.get_director_stats(
            directeur_id=current_directeur.id,
            date_debut=date(datetime.now().year, datetime.now().month, 1),  # Début du mois
            date_fin=date.today()
        )
        
        # Résumé compact pour la page d'accueil
        resume = {
            "missions_en_cours": stats.missions.missions_en_cours,
            "missions_total": stats.missions.total_missions,
            "budget_pourcentage": stats.budget.pourcentage_consommation,
            "budget_restant": float(stats.budget.budget_restant),
            "collaborateurs_disponibles": stats.collaborateurs.collaborateurs_disponibles,
            "anomalies_nouvelles": stats.anomalies.anomalies_nouvelles,
            "affectations_en_attente": stats.affectations.en_attente_validation,
            "derniere_mise_a_jour": datetime.now().isoformat()
        }
        
        return resume
    except Exception as e:
        raise handle_service_error(e, "get_resume_rapide")

@router.get("/graphiques/missions-mensuelles")
async def get_graphique_missions_mensuelles(
    db: Session = Depends(get_db),
    current_directeur: Directeur = Depends(get_current_directeur),
    annee: Optional[int] = Query(datetime.now().year, description="Année")
):
    """
    Données pour le graphique des missions mensuelles
    """
    try:
        # Validation de l'année
        current_year = datetime.now().year
        if annee < 2020 or annee > current_year + 1:
            raise ValueError(f"Année invalide: {annee}")
        
        dashboard_service = DashboardService(db)
        date_debut = date(annee, 1, 1)
        date_fin = date(annee, 12, 31)
        
        stats = dashboard_service.get_director_stats(
            directeur_id=current_directeur.id,
            date_debut=date_debut,
            date_fin=date_fin
        )
        
        # Formater pour les graphiques (compatibilité Chart.js/Recharts)
        graphique_data = {
            "labels": [m.nom_mois for m in stats.missions_mensuelles],
            "datasets": [
                {
                    "label": "Nombre de missions",
                    "data": [m.nombre_missions for m in stats.missions_mensuelles],
                    "backgroundColor": "rgba(59, 130, 246, 0.8)",
                    "borderColor": "rgb(59, 130, 246)",
                    "borderWidth": 2
                },
                {
                    "label": "Budget consommé (DH)",
                    "data": [float(m.budget_consomme) for m in stats.missions_mensuelles],
                    "backgroundColor": "rgba(34, 197, 94, 0.8)",
                    "borderColor": "rgb(34, 197, 94)",
                    "borderWidth": 2,
                    "yAxisID": "y1"
                }
            ]
        }
        
        return graphique_data
    except Exception as e:
        raise handle_service_error(e, "get_graphique_missions_mensuelles")

@router.get("/graphiques/repartition-budget")
async def get_graphique_repartition_budget(
    db: Session = Depends(get_db),
    current_directeur: Directeur = Depends(get_current_directeur)
):
    """
    Données pour le graphique de répartition du budget (camembert)
    """
    try:
        dashboard_service = DashboardService(db)
        stats = dashboard_service.get_director_stats(
            directeur_id=current_directeur.id
        )
        
        # Données pour graphique camembert
        graphique_data = {
            "labels": ["Budget consommé", "Budget restant"],
            "datasets": [{
                "data": [
                    float(stats.budget.budget_consomme),
                    float(stats.budget.budget_restant)
                ],
                "backgroundColor": [
                    "rgba(239, 68, 68, 0.8)",
                    "rgba(34, 197, 94, 0.8)"
                ],
                "borderColor": [
                    "rgb(239, 68, 68)",
                    "rgb(34, 197, 94)"
                ],
                "borderWidth": 2
            }]
        }
        
        return graphique_data
    except Exception as e:
        raise handle_service_error(e, "get_graphique_repartition_budget")

@router.post("/export")
async def export_stats(
    export_config: ExportStatsSchema,
    db: Session = Depends(get_db),
    current_directeur: Directeur = Depends(get_current_directeur)
):
    """
    Exporter les statistiques en PDF ou Excel
    """
    try:
        # Validation de la configuration d'export
        if export_config.format.upper() not in ["PDF", "EXCEL"]:
            raise ValueError("Format non supporté. Utilisez PDF ou EXCEL.")
        
        if export_config.periode.date_debut > export_config.periode.date_fin:
            raise ValueError("La date de début doit être antérieure à la date de fin")
        
        dashboard_service = DashboardService(db)
        stats = dashboard_service.get_director_stats(
            directeur_id=current_directeur.id,
            date_debut=export_config.periode.date_debut,
            date_fin=export_config.periode.date_fin
        )
        
        if export_config.format.upper() == "PDF":
            content = {
                "stats": stats.dict(),
                "format": "PDF",
                "generated_at": datetime.now().isoformat(),
                "directeur": {
                    "nom": current_directeur.nom,
                    "direction": current_directeur.direction_id
                }
            }
            
            return Response(
                content=json.dumps(content, default=str, ensure_ascii=False, indent=2),
                media_type="application/json",
                headers={"Content-Disposition": "attachment; filename=stats_export.json"}
            )
        
        elif export_config.format.upper() == "EXCEL":
            content = {
                "stats": stats.dict(),
                "format": "EXCEL",
                "generated_at": datetime.now().isoformat(),
                "directeur": {
                    "nom": current_directeur.nom,
                    "direction": current_directeur.direction_id
                }
            }
            
            return Response(
                content=json.dumps(content, default=str, ensure_ascii=False, indent=2),
                media_type="application/json",
                headers={"Content-Disposition": "attachment; filename=stats_export.json"}
            )
            
    except Exception as e:
        raise handle_service_error(e, "export_stats")

@router.get("/health")
async def dashboard_health():
    """
    Vérifier la santé du service dashboard
    """
    try:
        return {
            "status": "healthy",
            "service": "dashboard",
            "timestamp": datetime.now().isoformat(),
            "version": "1.0.0"
        }
    except Exception as e:
        logger.error(f"Health check failed: {e}")
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Service indisponible"
        )

# Endpoint de diagnostic pour le debugging
@router.get("/debug/director-info")
async def get_director_debug_info(
    db: Session = Depends(get_db),
    current_directeur: Directeur = Depends(get_current_directeur)
):
    """
    Informations de debug pour le directeur (à utiliser uniquement en développement)
    """
    try:
        return {
            "directeur_id": current_directeur.id,
            "direction_id": current_directeur.direction_id,
            "nom": current_directeur.nom,
            "timestamp": datetime.now().isoformat()
        }
    except Exception as e:
        raise handle_service_error(e, "get_director_debug_info")