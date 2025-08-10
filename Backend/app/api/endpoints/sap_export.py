# app/routers/sap_export.py
from typing import Annotated, List
from fastapi import APIRouter, Depends, HTTPException, status, Response
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session
from pathlib import Path
import os

from app.core.database import get_db
from app.core.auth_dependencies import get_current_directeur, check_rate_limit
from app.services.sap_export_service import SAPExportService
from app.schemas.sap_export import (
    ExportRequest, ExportResult, ExportListResponse, 
    CleanupRequest, CleanupResult, DirectionExportResult,
    ExportValidationResult, SAPExportStats
)
from app.models.models import Directeur, Remboursement, Affectation, Collaborateur

router = APIRouter(
    prefix="/sap-export",
    tags=["SAP Export"],
    dependencies=[Depends(check_rate_limit)]
)

# Instance du service d'export
sap_service = SAPExportService()

@router.post("/validate", response_model=ExportValidationResult)
async def validate_export_data(
    request: ExportRequest,
    current_directeur: Annotated[Directeur, Depends(get_current_directeur)],
    db: Annotated[Session, Depends(get_db)]
):
    """Valider les données avant export pour la direction du directeur connecté"""
    
    # Formatter le mois avec zéro initial pour correspondre à la BDD
    mois_str = f"{request.mois:02d}"
    
    # Vérifier qu'il y a des remboursements pour cette direction
    remboursements_count = db.query(Remboursement)\
        .join(Remboursement.affectation_rel)\
        .join(Affectation.collaborateur_rel)\
        .filter(Collaborateur.direction_id == current_directeur.direction_id)\
        .filter(Remboursement.mois == mois_str)\
        .filter(Remboursement.annee == request.annee)\
        .count()
    
    if remboursements_count == 0:
        return ExportValidationResult(
            is_valid=False,
            errors=[{
                "field": "periode",
                "message": f"Aucun remboursement trouvé pour votre direction en {request.mois:02d}/{request.annee}",
                "value": f"{request.mois}/{request.annee}"
            }],
            remboursements_count=0,
            total_amount=0.0
        )
    
    # Utiliser le service de validation mais filtré pour cette direction
    validation = sap_service.validate_export_data(db, request.mois, request.annee)
    
    # Filtrer les résultats pour cette direction seulement
    direction_remboursements = db.query(Remboursement)\
        .join(Remboursement.affectation_rel)\
        .join(Affectation.collaborateur_rel)\
        .filter(Collaborateur.direction_id == current_directeur.direction_id)\
        .filter(Remboursement.mois == mois_str)\
        .filter(Remboursement.annee == request.annee)\
        .all()
    
    total_amount = sum(float(r.montant) for r in direction_remboursements)
    
    return ExportValidationResult(
        is_valid=True,
        errors=[],
        warnings=[],
        remboursements_count=len(direction_remboursements),
        total_amount=total_amount
    )

@router.post("/export-direction", response_model=DirectionExportResult)
async def export_direction_remboursements(
    request: ExportRequest,
    current_directeur: Annotated[Directeur, Depends(get_current_directeur)],
    db: Annotated[Session, Depends(get_db)]
):
    """Exporter les remboursements de la direction du directeur connecté"""
    
    try:
        # Formatter le mois avec zéro initial
        mois_str = f"{request.mois:02d}"
        
        # Récupérer les remboursements de sa direction
        remboursements = db.query(Remboursement)\
            .join(Remboursement.affectation_rel)\
            .join(Affectation.collaborateur_rel)\
            .filter(Collaborateur.direction_id == current_directeur.direction_id)\
            .filter(Remboursement.mois == mois_str)\
            .filter(Remboursement.annee == request.annee)\
            .all()
        
        if not remboursements:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Aucun remboursement trouvé pour votre direction en {request.mois:02d}/{request.annee}"
            )
        
        # Générer le nom de fichier pour cette direction
        direction_name = sap_service._sanitize_filename(current_directeur.direction_rel.nom)
        filename = f"sap_{direction_name}_{request.annee}_{request.mois:02d}_{current_directeur.id}.csv"
        
        # Exporter vers CSV
        filepath = sap_service.export_remboursements_to_csv(
            remboursements, 
            filename,
            request.mois,
            request.annee
        )
        
        return DirectionExportResult(
            message=f"Export réussi pour {current_directeur.direction_rel.nom}",
            filename=os.path.basename(filepath),
            filepath=filepath,
            nb_remboursements=len(remboursements),
            direction=current_directeur.direction_rel.nom
        )
        
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Erreur lors de l'export: {str(e)}"
        )

@router.get("/download/{filename}")
async def download_export_file(
    filename: str,
    current_directeur: Annotated[Directeur, Depends(get_current_directeur)]
):
    """Télécharger un fichier d'export (seulement ceux du directeur connecté)"""
    
    # Vérifier que le fichier appartient à ce directeur
    if not filename.endswith(f"_{current_directeur.id}.csv"):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Vous ne pouvez télécharger que vos propres exports"
        )
    
    file_path = Path(sap_service.export_directory) / filename
    
    if not file_path.exists():
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Fichier non trouvé"
        )
    
    return FileResponse(
        path=str(file_path),
        filename=filename,
        media_type='text/csv'
    )

@router.get("/files", response_model=ExportListResponse)
async def list_export_files(
    current_directeur: Annotated[Directeur, Depends(get_current_directeur)]
):
    """Lister les fichiers d'export du directeur connecté"""
    
    all_files = sap_service.get_export_files()
    
    # Filtrer pour ne montrer que les fichiers de ce directeur
    director_files = [
        file for file in all_files 
        if file.filename.endswith(f"_{current_directeur.id}.csv") or
           file.filename.startswith(f"sap_{sap_service._sanitize_filename(current_directeur.direction_rel.nom)}_")
    ]
    
    return ExportListResponse(
        files=director_files,
        total_files=len(director_files)
    )

@router.get("/stats/{mois}/{annee}", response_model=List[SAPExportStats])
async def get_export_stats(
    mois: int,
    annee: int,
    current_directeur: Annotated[Directeur, Depends(get_current_directeur)],
    db: Annotated[Session, Depends(get_db)]
):
    """Obtenir les statistiques d'export pour sa direction"""
    
    from sqlalchemy import func
    
    # Formatter le mois avec zéro initial
    mois_str = f"{mois:02d}"
    
    # Statistiques pour la direction du directeur connecté
    stats = db.query(
        current_directeur.direction_rel.nom.label('direction'),
        func.count(Remboursement.id).label('nb_remboursements'),
        func.sum(Remboursement.montant).label('montant_total'),
        func.min(Remboursement.created_at).label('premiere_creation'),
        func.max(Remboursement.created_at).label('derniere_creation')
    ).join(Remboursement.affectation_rel)\
     .join(Affectation.collaborateur_rel)\
     .filter(Collaborateur.direction_id == current_directeur.direction_id)\
     .filter(Remboursement.mois == mois_str)\
     .filter(Remboursement.annee == annee)\
     .group_by(current_directeur.direction_rel.nom)\
     .first()
    
    if not stats:
        return []
    
    return [SAPExportStats(
        direction=stats.direction,
        nb_remboursements=stats.nb_remboursements,
        montant_total_mad=float(stats.montant_total),
        premiere_creation=stats.premiere_creation.strftime('%d/%m/%Y %H:%M'),
        derniere_creation=stats.derniere_creation.strftime('%d/%m/%Y %H:%M'),
        periode=f"{mois:02d}/{annee}"
    )]

@router.delete("/cleanup", response_model=CleanupResult)
async def cleanup_old_exports(
    request: CleanupRequest,
    current_directeur: Annotated[Directeur, Depends(get_current_directeur)]
):
    """Nettoyer les anciens fichiers d'export du directeur connecté"""
    
    try:
        # Obtenir tous les fichiers supprimés
        all_deleted = sap_service.cleanup_old_files(request.days_old)
        
        # Filtrer pour ne compter que les fichiers de ce directeur
        director_deleted = [
            file for file in all_deleted 
            if file.endswith(f"_{current_directeur.id}.csv") or
               file.startswith(f"sap_{sap_service._sanitize_filename(current_directeur.direction_rel.nom)}_")
        ]
        
        return CleanupResult(
            message=f"{len(director_deleted)} fichier(s) supprimé(s) pour votre direction",
            deleted_files=director_deleted,
            total_deleted=len(director_deleted)
        )
        
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Erreur lors du nettoyage: {str(e)}"
        )

@router.get("/remboursements/{mois}/{annee}")
async def get_remboursements_preview(
    mois: int,
    annee: int,
    current_directeur: Annotated[Directeur, Depends(get_current_directeur)],
    db: Annotated[Session, Depends(get_db)]
):
    """Prévisualiser les remboursements à exporter"""
    
    remboursements = db.query(Remboursement)\
        .join(Remboursement.affectation_rel)\
        .join(Affectation.collaborateur_rel)\
        .filter(Collaborateur.direction_id == current_directeur.direction_id)\
        .filter(Remboursement.mois == f"{mois:02d}")\
        .filter(Remboursement.annee == annee)\
        .limit(10)\
        .all()
    
    preview_data = []
    for remb in remboursements:
        try:
            formatted = sap_service.format_remboursement_for_sap(remb)
            preview_data.append({
                "id": remb.id,
                "matricule": formatted.matricule,
                "nom": formatted.nom_complet,
                "montant": formatted.montant_mad,
                "mission": formatted.objet_mission[:50] + "..." if len(formatted.objet_mission) > 50 else formatted.objet_mission,
                "date_creation": formatted.date_creation
            })
        except Exception as e:
            preview_data.append({
                "id": remb.id,
                "error": f"Erreur formatage: {str(e)}"
            })
    
    total_count = db.query(Remboursement)\
        .join(Remboursement.affectation_rel)\
        .join(Affectation.collaborateur_rel)\
        .filter(Collaborateur.direction_id == current_directeur.direction_id)\
        .filter(Remboursement.mois == f"{mois:02d}")\
        .filter(Remboursement.annee == annee)\
        .count()
    
    return {
        "preview": preview_data,
        "total_count": total_count,
        "showing": len(preview_data),
        "direction": current_directeur.direction_rel.nom
    }

@router.post("/export-custom")
async def export_custom_period(
    start_month: int,
    start_year: int,
    end_month: int,
    end_year: int,
    current_directeur: Annotated[Directeur, Depends(get_current_directeur)],
    db: Annotated[Session, Depends(get_db)]
):
    """Exporter les remboursements pour une période personnalisée"""
    
    try:
        # Validation des dates
        if start_year > end_year or (start_year == end_year and start_month > end_month):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="La date de fin doit être postérieure à la date de début"
            )
        
        # Construire la requête pour la période
        query = db.query(Remboursement)\
            .join(Remboursement.affectation_rel)\
            .join(Affectation.collaborateur_rel)\
            .filter(Collaborateur.direction_id == current_directeur.direction_id)
        
        # Filtrer par période
        if start_year == end_year:
            query = query.filter(Remboursement.annee == start_year)\
                         .filter(Remboursement.mois >= f"{start_month:02d}")\
                         .filter(Remboursement.mois <= f"{end_month:02d}")
        else:
            # Période sur plusieurs années - construire les conditions manuellement
            conditions = []
            
            # Première année : mois >= start_month
            conditions.append(
                db.and_(Remboursement.annee == start_year, 
                       Remboursement.mois >= f"{start_month:02d}")
            )
            
            # Années intermédiaires : tous les mois
            for year in range(start_year + 1, end_year):
                conditions.append(Remboursement.annee == year)
            
            # Dernière année : mois <= end_month
            conditions.append(
                db.and_(Remboursement.annee == end_year, 
                       Remboursement.mois <= f"{end_month:02d}")
            )
            
            query = query.filter(db.or_(*conditions))
        
        remboursements = query.all()
        
        if not remboursements:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Aucun remboursement trouvé pour la période {start_month:02d}/{start_year} - {end_month:02d}/{end_year}"
            )
        
        # Générer le nom de fichier
        direction_name = sap_service._sanitize_filename(current_directeur.direction_rel.nom)
        filename = f"sap_{direction_name}_{start_year}{start_month:02d}_{end_year}{end_month:02d}_{current_directeur.id}.csv"
        
        # Exporter
        filepath = sap_service.export_remboursements_to_csv(remboursements, filename)
        
        return {
            "message": f"Export personnalisé réussi pour {current_directeur.direction_rel.nom}",
            "filename": os.path.basename(filepath),
            "period": f"{start_month:02d}/{start_year} - {end_month:02d}/{end_year}",
            "nb_remboursements": len(remboursements),
            "download_url": f"/sap-export/download/{os.path.basename(filepath)}"
        }
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Erreur lors de l'export personnalisé: {str(e)}"
        )