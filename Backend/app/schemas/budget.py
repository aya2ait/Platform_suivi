# app/schemas/budget.py - Version mise à jour pour gestion mensuelle
from pydantic import BaseModel, Field, validator
from decimal import Decimal
from typing import Optional, List
from datetime import datetime

class BudgetBase(BaseModel):
    """Schéma de base pour le budget"""
    montantInitial: Decimal = Field(..., description="Montant initial du budget")
    montantConsomme: Decimal = Field(..., description="Montant consommé")
    mois: str = Field(..., description="Mois du budget (format: 01, 02, ...)")
    annee: int = Field(..., description="Année du budget")
    
    @validator('mois')
    def validate_mois(cls, v):
        if not v.isdigit() or len(v) != 2 or int(v) < 1 or int(v) > 12:
            raise ValueError('Le mois doit être au format 01, 02, ..., 12')
        return v
    
    @validator('annee')
    def validate_annee(cls, v):
        if v < 2020 or v > 2030:
            raise ValueError('L\'année doit être entre 2020 et 2030')
        return v

class BudgetDetailResponse(BaseModel):
    """Réponse détaillée du budget avec calculs basés sur les remboursements mensuels"""
    id: int
    nom: str = Field(..., description="Nom de la direction")
    montantInitial: Decimal = Field(..., description="Montant initial alloué")
    montantConsomme: Decimal = Field(..., description="Montant consommé (basé sur les remboursements)")
    montantRestant: Decimal = Field(..., description="Montant restant disponible")
    pourcentageConsomme: float = Field(..., description="Pourcentage consommé (%)")
    pourcentageRestant: float = Field(..., description="Pourcentage restant (%)")
    mois: str = Field(..., description="Mois du budget (format: 01, 02, ...)")
    annee: int = Field(..., description="Année du budget")
    statut: str = Field(..., description="Statut du budget (NORMAL, ATTENTION, CRITIQUE)")
    created_at: datetime
    updated_at: datetime
    
    class Config:
        from_attributes = True

class DepenseDetail(BaseModel):
    """Détail d'une dépense basée sur les remboursements"""
    mission_id: int
    objet_mission: str
    collaborateur_nom: str
    collaborateur_prenom: str
    montant: Decimal = Field(..., description="Montant du remboursement")
    date_mission: datetime
    statut_affectation: str

class BudgetAnalyseResponse(BaseModel):
    """Analyse complète du budget pour un mois spécifique"""
    budget: BudgetDetailResponse
    depenses_recentes: List[DepenseDetail] = Field(..., description="Derniers remboursements du mois")
    total_missions: int = Field(..., description="Nombre total de missions du mois")
    missions_en_cours: int = Field(..., description="Missions en cours du mois")
    collaborateurs_actifs: int = Field(..., description="Nombre de collaborateurs actifs")
    moyenne_depense_par_mission: Decimal = Field(..., description="Remboursement moyen par mission du mois")
    projection_fin_mois: Decimal = Field(..., description="Projection de consommation fin de mois")

class BudgetUpdateRequest(BaseModel):
    """Requête pour mettre à jour le budget"""
    montantInitial: Optional[Decimal] = Field(None, description="Nouveau montant initial")
    mois: Optional[str] = Field(None, description="Mois (format: 01, 02, ...)")
    annee: Optional[int] = Field(None, description="Année")
    
    @validator('mois')
    def validate_mois(cls, v):
        if v is not None:
            if not v.isdigit() or len(v) != 2 or int(v) < 1 or int(v) > 12:
                raise ValueError('Le mois doit être au format 01, 02, ..., 12')
        return v

class StatistiqueBudgetaire(BaseModel):
    """Statistiques budgétaires mensuelles basées sur les remboursements réels"""
    mois: str = Field(..., description="Mois (format: 01, 02, ...)")
    annee: int = Field(..., description="Année")
    montant_alloue: Decimal = Field(..., description="Budget alloué pour le mois")
    montant_consomme: Decimal = Field(..., description="Montant réellement remboursé")
    nombre_missions: int = Field(..., description="Nombre de missions du mois")
    
    @property
    def pourcentage_consomme(self) -> float:
        """Calcule le pourcentage consommé"""
        if self.montant_alloue > 0:
            return float((self.montant_consomme / self.montant_alloue) * 100)
        return 0.0
    
    @property
    def periode_label(self) -> str:
        """Retourne un label lisible pour la période"""
        noms_mois = [
            "Janvier", "Février", "Mars", "Avril", "Mai", "Juin",
            "Juillet", "Août", "Septembre", "Octobre", "Novembre", "Décembre"
        ]
        mois_int = int(self.mois)
        return f"{noms_mois[mois_int - 1]} {self.annee}"

class ComparaisonBudgetaire(BaseModel):
    """Comparaison budgétaire sur plusieurs mois basée sur les remboursements"""
    statistiques: List[StatistiqueBudgetaire]
    tendance: str = Field(..., description="HAUSSE, BAISSE, STABLE")
    evolution_pourcentage: float = Field(..., description="Évolution en pourcentage")
    
    @property
    def total_alloue(self) -> Decimal:
        """Total des montants alloués sur la période"""
        return sum([stat.montant_alloue for stat in self.statistiques])
    
    @property
    def total_consomme(self) -> Decimal:
        """Total des montants consommés sur la période"""
        return sum([stat.montant_consomme for stat in self.statistiques])

class AlerteBudgetaire(BaseModel):
    """Alerte budgétaire pour un mois spécifique"""
    type: str = Field(..., description="Type d'alerte")
    message: str = Field(..., description="Message d'alerte")
    niveau: str = Field(..., description="Niveau d'alerte (INFO, WARNING, DANGER)")
    seuil_atteint: float = Field(..., description="Seuil atteint en pourcentage")
    mois: Optional[str] = Field(None, description="Mois concerné par l'alerte")
    annee: Optional[int] = Field(None, description="Année concernée par l'alerte")

class DepenseMensuelle(BaseModel):
    """Modèle pour les dépenses mensuelles"""
    mois: str = Field(..., description="Mois (format: 01, 02, ...)")
    annee: int = Field(..., description="Année")
    periode: str = Field(..., description="Période formatée (07/2025)")
    montant_total: float = Field(..., description="Montant total des remboursements")
    nombre_remboursements: int = Field(..., description="Nombre de remboursements")
    
    @property
    def periode_lisible(self) -> str:
        """Retourne une période lisible"""
        noms_mois = [
            "Janvier", "Février", "Mars", "Avril", "Mai", "Juin",
            "Juillet", "Août", "Septembre", "Octobre", "Novembre", "Décembre"
        ]
        mois_int = int(self.mois)
        return f"{noms_mois[mois_int - 1]} {self.annee}"

class DepensesMensuellesResponse(BaseModel):
    """Réponse pour l'historique des dépenses mensuelles"""
    depenses_mensuelles: List[DepenseMensuelle]
    total_mois: int = Field(..., description="Nombre de mois dans l'historique")
    somme_totale: float = Field(..., description="Somme totale des dépenses")

class StatistiqueAnnuelle(BaseModel):
    """Statistique budgétaire pour un mois dans une année"""
    mois: str = Field(..., description="Mois (format: 01, 02, ...)")
    nom_mois: str = Field(..., description="Nom du mois en français")
    montant_initial: float = Field(..., description="Budget initial du mois")
    montant_consomme: float = Field(..., description="Montant consommé du mois")
    montant_restant: float = Field(..., description="Montant restant du mois")
    pourcentage_consomme: float = Field(..., description="Pourcentage consommé du mois")
    statut: str = Field(..., description="Statut du budget du mois")

class StatistiquesAnnuellesResponse(BaseModel):
    """Réponse pour les statistiques annuelles"""
    annee: int = Field(..., description="Année des statistiques")
    statistiques_mensuelles: List[StatistiqueAnnuelle]
    total_consomme_annuel: float = Field(..., description="Total consommé sur l'année")
    mois_avec_donnees: int = Field(..., description="Nombre de mois avec des données")
    
    @property
    def moyenne_mensuelle(self) -> float:
        """Calcule la moyenne mensuelle des dépenses"""
        if self.mois_avec_donnees > 0:
            return self.total_consomme_annuel / self.mois_avec_donnees
        return 0.0

class BudgetResumeResponse(BaseModel):
    """Réponse résumée pour le tableau de bord"""
    montant_initial: Decimal
    montant_consomme: Decimal
    montant_restant: Decimal
    pourcentage_consomme: float
    statut: str
    nombre_alertes: int
    niveau_alerte_max: str
    periode: str = Field(..., description="Période du budget (MM/YYYY)")

class ProjectionBudgetaireResponse(BaseModel):
    """Réponse pour les projections budgétaires"""
    projection_fin_mois: Decimal = Field(..., description="Projection basée sur les tendances")
    projection_lineaire: float = Field(..., description="Projection linéaire simple")
    risque_depassement: bool = Field(..., description="Indique si risque de dépassement")
    montant_depassement_prevu: float = Field(..., description="Montant de dépassement prévu")
    periode: str = Field(..., description="Période concernée")
    recommandations: List[str] = Field(..., description="Recommandations basées sur l'analyse")