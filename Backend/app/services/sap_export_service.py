# app/services/sap_export_service.py
import pandas as pd
from datetime import datetime
from typing import List, Dict, Optional, Tuple
import os
from pathlib import Path
import logging
from sqlalchemy.orm import Session
from sqlalchemy import func

from app.models.models import (
    Remboursement, Direction, Collaborateur, Mission, 
    Affectation, TypeCollaborateur
)
from app.schemas.sap_export import (
    SAPRemboursementData, ExportResult, DirectionExportResult,
    ExportFileInfo, SAPExportStats, ExportValidationResult,
    ValidationError
)

class SAPExportService:
    """Service principal pour l'export des données vers SAP"""
    
    def __init__(self, export_directory: str = "exports/sap"):
        self.export_directory = Path(export_directory)
        self.export_directory.mkdir(parents=True, exist_ok=True)
        self.logger = logging.getLogger(__name__)
        
    def validate_export_data(self, session: Session, mois: int, annee: int) -> ExportValidationResult:
        """Valide les données avant export"""
        errors = []
        warnings = []
        
        # Vérifier qu'il y a des remboursements
        remboursements = session.query(Remboursement)\
            .filter(Remboursement.mois == str(mois))\
            .filter(Remboursement.annee == annee)\
            .all()
        
        if not remboursements:
            errors.append(ValidationError(
                field="periode",
                message=f"Aucun remboursement trouvé pour {mois:02d}/{annee}",
                value=f"{mois}/{annee}"
            ))
            return ExportValidationResult(
                is_valid=False,
                errors=errors,
                remboursements_count=0,
                total_amount=0.0
            )
        
        total_amount = 0.0
        matricules_manquants = set()
        directions_sans_code = set()
        
        for remb in remboursements:
            # Vérifier les montants
            if remb.montant <= 0:
                warnings.append(f"Montant nul ou négatif pour remboursement {remb.id}")
            
            total_amount += float(remb.montant)
            
            # Vérifier les matricules
            if not remb.affectation_rel.collaborateur_rel.matricule:
                matricules_manquants.add(remb.affectation_rel.collaborateur_rel.nom)
            
            # Vérifier les directions
            direction = remb.affectation_rel.collaborateur_rel.direction_rel
            if not direction:
                directions_sans_code.add("Direction manquante")
        
        # Ajouter les erreurs trouvées
        if matricules_manquants:
            errors.append(ValidationError(
                field="matricules",
                message=f"Matricules manquants pour: {', '.join(matricules_manquants)}",
                value=str(len(matricules_manquants))
            ))
        
        if directions_sans_code:
            warnings.extend([f"Direction manquante: {d}" for d in directions_sans_code])
        
        return ExportValidationResult(
            is_valid=len(errors) == 0,
            errors=errors,
            warnings=warnings,
            remboursements_count=len(remboursements),
            total_amount=total_amount
        )
    
    def format_remboursement_for_sap(self, remboursement: Remboursement) -> SAPRemboursementData:
        """Formate un remboursement selon les standards SAP"""
        try:
            collaborateur = remboursement.affectation_rel.collaborateur_rel
            mission = remboursement.affectation_rel.mission_rel
            direction = collaborateur.direction_rel
            
            return SAPRemboursementData(
                matricule=collaborateur.matricule,
                nom_complet=remboursement.nom,
                direction=direction.nom if direction else "DIRECTION_INCONNUE",
                type_collaborateur=collaborateur.type_collaborateur_rel.nom,
                reference_mission=f"MISS_{mission.id:06d}",
                objet_mission=mission.objet[:100] if mission.objet else "",
                date_debut=mission.dateDebut.strftime("%d/%m/%Y"),
                date_fin=mission.dateFin.strftime("%d/%m/%Y"),
                moyen_transport=mission.moyenTransport or "",
                periode_mois=remboursement.mois,
                periode_annee=remboursement.annee,
                montant_mad=float(remboursement.montant),
                dejeuner_qte=remboursement.affectation_rel.dejeuner,
                dinner_qte=remboursement.affectation_rel.dinner,
                hebergement_qte=remboursement.affectation_rel.accouchement,
                date_creation=remboursement.created_at.strftime("%d/%m/%Y %H:%M"),
                statut_validation=remboursement.affectation_rel.statut_validation,
                matricule_mission=remboursement.matriculeMission or "",
                code_centre_cout=f"CC_{direction.id:03d}" if direction else "CC_000",
                code_type_depense="6281",
                code_activite="MISSION_PROF"
            )
        except Exception as e:
            self.logger.error(f"Erreur formatage remboursement {remboursement.id}: {str(e)}")
            raise
    
    def export_remboursements_to_csv(self, 
                                   remboursements: List[Remboursement], 
                                   filename: Optional[str] = None,
                                   mois: Optional[int] = None,
                                   annee: Optional[int] = None) -> str:
        """Exporte une liste de remboursements vers CSV"""
        
        if not filename:
            if mois and annee:
                filename = f"sap_frais_mission_{annee}_{mois:02d}_{datetime.now().strftime('%Y%m%d_%H%M%S')}.csv"
            else:
                filename = f"sap_frais_mission_{datetime.now().strftime('%Y%m%d_%H%M%S')}.csv"
        
        # Formater les données
        data = []
        for remboursement in remboursements:
            try:
                formatted_data = self.format_remboursement_for_sap(remboursement)
                data.append(formatted_data.dict())
            except Exception as e:
                self.logger.error(f"Erreur formatage remboursement {remboursement.id}: {str(e)}")
                continue
        
        if not data:
            raise ValueError("Aucune donnée à exporter")
        
        # Créer le DataFrame avec les colonnes en majuscules pour SAP
        df = pd.DataFrame(data)
        df.columns = [col.upper() for col in df.columns]
        
        # Trier par direction puis par matricule
        df = df.sort_values(['DIRECTION', 'MATRICULE', 'DATE_CREATION'])
        
        # Chemin complet du fichier
        filepath = self.export_directory / filename
        
        # Exporter avec BOM UTF-8 pour Excel
        df.to_csv(filepath, 
                 index=False, 
                 encoding='utf-8-sig',
                 sep=';',
                 decimal=',',
                 date_format='%d/%m/%Y')
        
        self.logger.info(f"Export CSV créé: {filepath} ({len(data)} enregistrements)")
        return str(filepath)
    
    def export_by_direction(self, session: Session, mois: int, annee: int) -> Dict[str, str]:
        """Exporte les remboursements par direction pour un mois donné"""
        
        # Récupérer toutes les directions qui ont des remboursements ce mois
        directions_with_remb = session.query(Direction)\
            .join(Direction.collaborateurs)\
            .join(Collaborateur.affectations)\
            .join(Affectation.remboursements)\
            .filter(Remboursement.mois == str(mois))\
            .filter(Remboursement.annee == annee)\
            .distinct().all()
        
        exported_files = {}
        
        for direction in directions_with_remb:
            # Récupérer les remboursements de cette direction
            remboursements = session.query(Remboursement)\
                .join(Remboursement.affectation_rel)\
                .join(Affectation.collaborateur_rel)\
                .filter(Collaborateur.direction_id == direction.id)\
                .filter(Remboursement.mois == str(mois))\
                .filter(Remboursement.annee == annee)\
                .all()
            
            if remboursements:
                # Nom de fichier spécifique à la direction
                direction_name = self._sanitize_filename(direction.nom)
                filename = f"sap_{direction_name}_{annee}_{mois:02d}_{datetime.now().strftime('%Y%m%d')}.csv"
                
                filepath = self.export_remboursements_to_csv(
                    remboursements, 
                    filename, 
                    mois, 
                    annee
                )
                
                exported_files[direction.nom] = filepath
        
        return exported_files
    
    def export_summary_report(self, session: Session, mois: int, annee: int) -> str:
        """Génère un rapport de synthèse pour SAP"""
        
        # Statistiques par direction
        stats = session.query(
            Direction.nom.label('direction'),
            func.count(Remboursement.id).label('nb_remboursements'),
            func.sum(Remboursement.montant).label('montant_total'),
            func.min(Remboursement.created_at).label('premiere_creation'),
            func.max(Remboursement.created_at).label('derniere_creation')
        ).join(Direction.collaborateurs)\
         .join(Collaborateur.affectations)\
         .join(Affectation.remboursements)\
         .filter(Remboursement.mois == str(mois))\
         .filter(Remboursement.annee == annee)\
         .group_by(Direction.nom)\
         .all()
        
        # Créer le rapport
        summary_data = []
        total_montant = 0
        total_remboursements = 0
        
        for stat in stats:
            summary_data.append({
                'DIRECTION': stat.direction,
                'NB_REMBOURSEMENTS': stat.nb_remboursements,
                'MONTANT_TOTAL_MAD': float(stat.montant_total),
                'PREMIERE_CREATION': stat.premiere_creation.strftime('%d/%m/%Y %H:%M'),
                'DERNIERE_CREATION': stat.derniere_creation.strftime('%d/%m/%Y %H:%M'),
                'PERIODE': f"{mois:02d}/{annee}"
            })
            total_montant += float(stat.montant_total)
            total_remboursements += stat.nb_remboursements
        
        # Ajouter une ligne de total
        summary_data.append({
            'DIRECTION': 'TOTAL GENERAL',
            'NB_REMBOURSEMENTS': total_remboursements,
            'MONTANT_TOTAL_MAD': total_montant,
            'PREMIERE_CREATION': '',
            'DERNIERE_CREATION': '',
            'PERIODE': f"{mois:02d}/{annee}"
        })
        
        # Exporter le rapport
        df_summary = pd.DataFrame(summary_data)
        filename = f"sap_rapport_synthese_{annee}_{mois:02d}_{datetime.now().strftime('%Y%m%d')}.csv"
        filepath = self.export_directory / filename
        
        df_summary.to_csv(filepath, 
                         index=False, 
                         encoding='utf-8-sig',
                         sep=';',
                         decimal=',')
        
        self.logger.info(f"Rapport de synthèse créé: {filepath}")
        return str(filepath)
    
    def generate_import_instructions(self, exported_files: Dict[str, str]) -> str:
        """Génère un fichier d'instructions pour l'équipe SAP"""
        
        instructions = f"""
INSTRUCTIONS D'IMPORT SAP - FRAIS DE MISSION ONEE
=================================================
Date de génération: {datetime.now().strftime('%d/%m/%Y %H:%M:%S')}

FICHIERS GÉNÉRÉS:
"""
        
        for direction, filepath in exported_files.items():
            filename = os.path.basename(filepath)
            instructions += f"- {direction}: {filename}\n"
        
        instructions += f"""

FORMAT DES FICHIERS:
- Séparateur: Point-virgule (;)
- Encodage: UTF-8 avec BOM
- Décimales: Virgule (,)
- Dates: Format DD/MM/YYYY

COLONNES PRINCIPALES:
- MATRICULE: Matricule employé ONEE
- MONTANT_MAD: Montant en Dirhams Marocains
- CODE_CENTRE_COUT: Centre de coût de la direction
- CODE_TYPE_DEPENSE: Code comptable (6281 pour frais de mission)
- REFERENCE_MISSION: Référence unique de la mission

VALIDATION RECOMMANDÉE:
1. Vérifier que tous les matricules existent dans SAP
2. Contrôler les montants totaux par direction
3. Valider les codes de centre de coût
4. Vérifier les dates de mission

CONTACT TECHNIQUE:
En cas de problème d'import, contacter l'équipe développement.
"""
        
        # Sauvegarder les instructions
        instructions_file = self.export_directory / f"instructions_import_{datetime.now().strftime('%Y%m%d_%H%M%S')}.txt"
        with open(instructions_file, 'w', encoding='utf-8') as f:
            f.write(instructions)
        
        return str(instructions_file)
    
    def get_export_files(self) -> List[ExportFileInfo]:
        """Récupère la liste des fichiers d'export"""
        files = []
        
        # Fichiers CSV
        for file_path in self.export_directory.glob("*.csv"):
            stat = file_path.stat()
            files.append(ExportFileInfo(
                filename=file_path.name,
                size_bytes=stat.st_size,
                created_at=datetime.fromtimestamp(stat.st_ctime).isoformat(),
                modified_at=datetime.fromtimestamp(stat.st_mtime).isoformat()
            ))
        
        # Fichiers d'instructions
        for file_path in self.export_directory.glob("*.txt"):
            stat = file_path.stat()
            files.append(ExportFileInfo(
                filename=file_path.name,
                size_bytes=stat.st_size,
                created_at=datetime.fromtimestamp(stat.st_ctime).isoformat(),
                modified_at=datetime.fromtimestamp(stat.st_mtime).isoformat()
            ))
        
        # Trier par date de modification (plus récent en premier)
        files.sort(key=lambda x: x.modified_at, reverse=True)
        return files
    
    def cleanup_old_files(self, days_old: int = 30) -> List[str]:
        """Nettoie les anciens fichiers d'export"""
        deleted_files = []
        current_time = datetime.now().timestamp()
        cutoff_time = current_time - (days_old * 24 * 3600)
        
        # Patterns de fichiers à nettoyer
        patterns = ["*.csv", "*.txt"]
        
        for pattern in patterns:
            for file_path in self.export_directory.glob(pattern):
                if file_path.stat().st_mtime < cutoff_time:
                    try:
                        file_path.unlink()
                        deleted_files.append(file_path.name)
                        self.logger.info(f"Fichier supprimé: {file_path.name}")
                    except Exception as e:
                        self.logger.error(f"Erreur suppression {file_path.name}: {e}")
        
        return deleted_files
    
    def export_monthly_expenses(self, session: Session, mois: int, annee: int) -> ExportResult:
        """Fonction principale pour exporter les frais mensuels vers SAP"""
        
        try:
            # Validation préalable
            validation = self.validate_export_data(session, mois, annee)
            if not validation.is_valid:
                return ExportResult(
                    success=False,
                    message=f"Données invalides: {', '.join([e.message for e in validation.errors])}"
                )
            
            # Export par direction
            exported_files = self.export_by_direction(session, mois, annee)
            
            if not exported_files:
                return ExportResult(
                    success=False,
                    message=f"Aucun remboursement trouvé pour {mois:02d}/{annee}"
                )
            
            # Rapport de synthèse
            summary_file = self.export_summary_report(session, mois, annee)
            
            # Instructions d'import
            instructions_file = self.generate_import_instructions(exported_files)
            
            return ExportResult(
                success=True,
                message=f"Export réussi pour {mois:02d}/{annee}",
                files={
                    "directions": exported_files,
                    "summary": summary_file,
                    "instructions": instructions_file
                },
                total_directions=len(exported_files),
                export_timestamp=datetime.now().isoformat()
            )
            
        except Exception as e:
            self.logger.error(f"Erreur lors de l'export SAP: {str(e)}")
            return ExportResult(
                success=False,
                message=f"Erreur lors de l'export: {str(e)}"
            )
    
    def _sanitize_filename(self, name: str) -> str:
        """Nettoie un nom pour l'utiliser dans un nom de fichier"""
        return name.replace(' ', '_').replace('/', '_').replace('\\', '_').replace(':', '_')