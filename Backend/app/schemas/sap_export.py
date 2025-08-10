# app/schemas/sap_export.py
from pydantic import BaseModel, Field
from typing import Dict, List, Optional
from datetime import datetime

class SAPRemboursementData(BaseModel):
    """Schema pour les données de remboursement formatées pour SAP"""
    matricule: str = Field(..., description="Matricule employé ONEE")
    nom_complet: str = Field(..., description="Nom complet de l'employé")
    direction: str = Field(..., description="Direction de l'employé")
    type_collaborateur: str = Field(..., description="Type de collaborateur")
    reference_mission: str = Field(..., description="Référence unique de la mission")
    objet_mission: str = Field(..., description="Objet de la mission")
    date_debut: str = Field(..., description="Date début mission (DD/MM/YYYY)")
    date_fin: str = Field(..., description="Date fin mission (DD/MM/YYYY)")
    moyen_transport: Optional[str] = Field(None, description="Moyen de transport")
    periode_mois: str = Field(..., description="Mois de la période")
    periode_annee: int = Field(..., description="Année de la période")
    montant_mad: float = Field(..., description="Montant en MAD")
    devise: str = Field(default="MAD", description="Devise")
    type_frais: str = Field(default="FRAIS_MISSION", description="Type de frais")
    dejeuner_qte: int = Field(..., description="Quantité déjeuners")
    dinner_qte: int = Field(..., description="Quantité dîners")
    hebergement_qte: int = Field(..., description="Quantité hébergements")
    date_creation: str = Field(..., description="Date création (DD/MM/YYYY HH:MM)")
    statut_validation: str = Field(..., description="Statut de validation")
    matricule_mission: Optional[str] = Field(None, description="Matricule mission")
    code_centre_cout: str = Field(..., description="Code centre de coût SAP")
    code_type_depense: str = Field(..., description="Code type de dépense SAP")
    code_activite: str = Field(..., description="Code activité SAP")

class ExportRequest(BaseModel):
    """Schema pour la demande d'export"""
    mois: int = Field(..., ge=1, le=12, description="Mois (1-12)")
    annee: int = Field(..., ge=2020, description="Année")

class SingleDirectionExportRequest(BaseModel):
    """Schema pour l'export d'une seule direction"""
    direction_id: int = Field(..., description="ID de la direction")
    mois: int = Field(..., ge=1, le=12, description="Mois (1-12)")
    annee: int = Field(..., ge=2020, description="Année")

class ExportFileInfo(BaseModel):
    """Schema pour les informations d'un fichier d'export"""
    filename: str = Field(..., description="Nom du fichier")
    size_bytes: int = Field(..., description="Taille en bytes")
    created_at: str = Field(..., description="Date de création ISO")
    modified_at: str = Field(..., description="Date de modification ISO")

class ExportResult(BaseModel):
    """Schema pour le résultat d'un export"""
    success: bool = Field(..., description="Succès de l'opération")
    message: str = Field(..., description="Message descriptif")
    files: Optional[Dict[str, str]] = Field(None, description="Fichiers générés")
    total_directions: Optional[int] = Field(None, description="Nombre de directions")
    export_timestamp: Optional[str] = Field(None, description="Timestamp de l'export")

class DirectionExportResult(BaseModel):
    """Schema pour le résultat d'export d'une direction"""
    message: str = Field(..., description="Message de résultat")
    filename: str = Field(..., description="Nom du fichier généré")
    filepath: str = Field(..., description="Chemin du fichier")
    nb_remboursements: int = Field(..., description="Nombre de remboursements")
    direction: str = Field(..., description="Nom de la direction")

class ExportListResponse(BaseModel):
    """Schema pour la liste des exports"""
    files: List[ExportFileInfo] = Field(..., description="Liste des fichiers")
    total_files: int = Field(..., description="Nombre total de fichiers")

class CleanupRequest(BaseModel):
    """Schema pour la demande de nettoyage"""
    days_old: int = Field(30, description="Supprimer les fichiers plus anciens que X jours")

class CleanupResult(BaseModel):
    """Schema pour le résultat du nettoyage"""
    message: str = Field(..., description="Message de résultat")
    deleted_files: List[str] = Field(..., description="Fichiers supprimés")
    total_deleted: int = Field(..., description="Nombre total supprimé")

class SAPExportStats(BaseModel):
    """Schema pour les statistiques d'export"""
    direction: str = Field(..., description="Nom de la direction")
    nb_remboursements: int = Field(..., description="Nombre de remboursements")
    montant_total_mad: float = Field(..., description="Montant total en MAD")
    premiere_creation: str = Field(..., description="Date première création")
    derniere_creation: str = Field(..., description="Date dernière création")
    periode: str = Field(..., description="Période MM/YYYY")

class ValidationError(BaseModel):
    """Schema pour les erreurs de validation"""
    field: str = Field(..., description="Champ en erreur")
    message: str = Field(..., description="Message d'erreur")
    value: Optional[str] = Field(None, description="Valeur incorrecte")

class ExportValidationResult(BaseModel):
    """Schema pour les résultats de validation avant export"""
    is_valid: bool = Field(..., description="Export valide")
    errors: List[ValidationError] = Field(default=[], description="Erreurs trouvées")
    warnings: List[str] = Field(default=[], description="Avertissements")
    remboursements_count: int = Field(..., description="Nombre de remboursements")
    total_amount: float = Field(..., description="Montant total")