# app/services/anomalie_service.py
from sqlalchemy.orm import Session, joinedload
from sqlalchemy import and_, or_, func, desc, asc
from datetime import datetime, timedelta
from typing import List, Optional, Dict, Any, Tuple
from fastapi import HTTPException, status

from app.models.models import Anomalie, Mission, Directeur, Collaborateur, Affectation
from app.schemas.anomaly_gestion import (
    AnomalieCreate, AnomalieUpdate, AnomalieFilters,
    StatutAnomalie, PrioriteAnomalie, AnomaliesBulkAction
)

class AnomalieService:
    """Service pour la gestion des anomalies"""
    
    def __init__(self, db: Session):
        self.db = db
    
    def get_anomalies_by_directeur(
        self,
        directeur_id: int,
        filters: Optional[AnomalieFilters] = None,
        page: int = 1,
        per_page: int = 20,
        sort_by: str = "dateDetection",
        sort_order: str = "desc"
    ) -> Tuple[List[Anomalie], int]:
        """
        Récupérer les anomalies liées aux missions d'un directeur
        """
        # Query de base avec jointures
        query = self.db.query(Anomalie).join(
            Mission, Anomalie.mission_id == Mission.id
        ).filter(
            Mission.directeur_id == directeur_id
        ).options(
            joinedload(Anomalie.mission_rel)
        )
        
        # Application des filtres
        if filters:
            query = self._apply_filters(query, filters)
        
        # Comptage total
        total = query.count()
        
        # Tri
        if sort_by == "dateDetection":
            order_col = Anomalie.dateDetection
        elif sort_by == "type":
            order_col = Anomalie.type
        elif sort_by == "priorite":
            order_col = Anomalie.priorite
        elif sort_by == "statut":
            order_col = Anomalie.statut
        else:
            order_col = Anomalie.dateDetection
        
        if sort_order == "asc":
            query = query.order_by(asc(order_col))
        else:
            query = query.order_by(desc(order_col))
        
        # Pagination
        anomalies = query.offset((page - 1) * per_page).limit(per_page).all()
        
        return anomalies, total
    

    
    def get_anomalie_by_id(self, anomalie_id: int, directeur_id: int) -> Optional[Anomalie]:
        """
        Récupérer une anomalie spécifique accessible par le directeur
        """
        return self.db.query(Anomalie).join(
          Mission, Anomalie.mission_id == Mission.id
        ).filter(
          and_(
            Anomalie.id == anomalie_id,
            Mission.directeur_id == directeur_id
          )
        ).options(
            joinedload(Anomalie.mission_rel),
            joinedload(Anomalie.mission_rel).joinedload(Mission.affectations),
            joinedload(Anomalie.mission_rel).joinedload(Mission.affectations).joinedload(Affectation.collaborateur_rel)
        ).first()
    
    # CORRECTION 5: Méthode de création corrigée
    def create_anomalie(self, anomalie_data: AnomalieCreate, directeur_id: int) -> Anomalie:
        """
        Créer une nouvelle anomalie
        """
        # Vérifier que la mission appartient au directeur
        mission = self.db.query(Mission).filter(
            and_(
                Mission.id == anomalie_data.mission_id,
                Mission.directeur_id == directeur_id
            )
        ).first()
        
        if not mission:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Mission non trouvée ou non autorisée"
            )
        
        # CORRECTION: Créer l'anomalie avec TOUS les champs
        db_anomalie = Anomalie(
            mission_id=anomalie_data.mission_id,
            type=anomalie_data.type,
            description=anomalie_data.description,
            dateDetection=anomalie_data.dateDetection or datetime.now(),
            statut=anomalie_data.statut.value if anomalie_data.statut else StatutAnomalie.NOUVELLE.value,
            priorite=anomalie_data.priorite.value,
            commentaire_directeur=anomalie_data.commentaire_directeur,
            # Mise à jour automatique des dates selon le statut initial
            date_vue=datetime.now() if anomalie_data.statut == StatutAnomalie.VUE else None,
            date_resolution=datetime.now() if anomalie_data.statut == StatutAnomalie.RESOLUE else None
        )
        
        self.db.add(db_anomalie)
        self.db.commit()
        self.db.refresh(db_anomalie)
        
        return db_anomalie
    
    # CORRECTION 6: Méthode de mise à jour corrigée
    def update_anomalie(
        self,
        anomalie_id: int,
        update_data: AnomalieUpdate,
        directeur_id: int
    ) -> Optional[Anomalie]:
        """
        Mettre à jour une anomalie
        """
        anomalie = self.get_anomalie_by_id(anomalie_id, directeur_id)
        
        if not anomalie:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Anomalie non trouvée"
            )
        
        # CORRECTION: Mise à jour de TOUS les champs
        update_dict = update_data.dict(exclude_unset=True)
        
        # Traitement spécial pour les enums
        if 'statut' in update_dict and update_dict['statut']:
            update_dict['statut'] = update_dict['statut'].value
        if 'priorite' in update_dict and update_dict['priorite']:
            update_dict['priorite'] = update_dict['priorite'].value
        
        # Mise à jour des champs
        for field, value in update_dict.items():
            if hasattr(anomalie, field):
                setattr(anomalie, field, value)
        
        # CORRECTION: Mise à jour automatique des dates selon le statut
        if update_data.statut:
            if update_data.statut == StatutAnomalie.VUE and not anomalie.date_vue:
                anomalie.date_vue = datetime.now()
            elif update_data.statut == StatutAnomalie.RESOLUE and not anomalie.date_resolution:
                anomalie.date_resolution = datetime.now()
            elif update_data.statut == StatutAnomalie.EN_COURS:
                # Marquer comme vue si pas encore fait
                if not anomalie.date_vue:
                    anomalie.date_vue = datetime.now()
        
        # CORRECTION: Mise à jour du timestamp
        anomalie.updated_at = datetime.now()
        
        self.db.commit()
        self.db.refresh(anomalie)
        
        return anomalie
    
    # CORRECTION 7: Méthodes d'action corrigées
    def marquer_comme_vue(
        self,
        anomalie_id: int,
        directeur_id: int,
        commentaire: Optional[str] = None
    ) -> Optional[Anomalie]:
        """
        Marquer une anomalie comme vue
        """
        anomalie = self.get_anomalie_by_id(anomalie_id, directeur_id)
        
        if not anomalie:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Anomalie non trouvée"
            )
        
        anomalie.statut = StatutAnomalie.VUE.value
        anomalie.date_vue = datetime.now()
        anomalie.updated_at = datetime.now()  # CORRECTION: Mise à jour du timestamp
        
        # CORRECTION: Gestion du commentaire
        if commentaire:
            if anomalie.commentaire_directeur:
                anomalie.commentaire_directeur += f"\n[{datetime.now().strftime('%Y-%m-%d %H:%M')}] {commentaire}"
            else:
                anomalie.commentaire_directeur = f"[{datetime.now().strftime('%Y-%m-%d %H:%M')}] {commentaire}"
        
        self.db.commit()
        self.db.refresh(anomalie)
        
        return anomalie
    
    def resoudre_anomalie(
        self,
        anomalie_id: int,
        directeur_id: int,
        commentaire: Optional[str] = None
    ) -> Optional[Anomalie]:
        """
        Marquer une anomalie comme résolue
        """
        anomalie = self.get_anomalie_by_id(anomalie_id, directeur_id)
        
        if not anomalie:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Anomalie non trouvée"
            )
        
        anomalie.statut = StatutAnomalie.RESOLUE.value
        anomalie.date_resolution = datetime.now()
        anomalie.updated_at = datetime.now()  # CORRECTION: Mise à jour du timestamp
        
        # S'assurer que la date_vue est définie
        if not anomalie.date_vue:
            anomalie.date_vue = datetime.now()
        
        # CORRECTION: Gestion du commentaire
        if commentaire:
            if anomalie.commentaire_directeur:
                anomalie.commentaire_directeur += f"\n[{datetime.now().strftime('%Y-%m-%d %H:%M')}] RÉSOLU: {commentaire}"
            else:
                anomalie.commentaire_directeur = f"[{datetime.now().strftime('%Y-%m-%d %H:%M')}] RÉSOLU: {commentaire}"
        
        self.db.commit()
        self.db.refresh(anomalie)
        
        return anomalie
    
    def ignorer_anomalie(
        self,
        anomalie_id: int,
        directeur_id: int,
        commentaire: Optional[str] = None
    ) -> Optional[Anomalie]:
        """
        Marquer une anomalie comme ignorée
        """
        anomalie = self.get_anomalie_by_id(anomalie_id, directeur_id)
        
        if not anomalie:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Anomalie non trouvée"
            )
        
        anomalie.statut = StatutAnomalie.IGNOREE.value
        anomalie.updated_at = datetime.now()  # CORRECTION: Mise à jour du timestamp
        
        # S'assurer que la date_vue est définie
        if not anomalie.date_vue:
            anomalie.date_vue = datetime.now()
        
        # CORRECTION: Gestion du commentaire
        if commentaire:
            if anomalie.commentaire_directeur:
                anomalie.commentaire_directeur += f"\n[{datetime.now().strftime('%Y-%m-%d %H:%M')}] IGNORÉ: {commentaire}"
            else:
                anomalie.commentaire_directeur = f"[{datetime.now().strftime('%Y-%m-%d %H:%M')}] IGNORÉ: {commentaire}"
        
        self.db.commit()
        self.db.refresh(anomalie)
        
        return anomalie
    
    # CORRECTION 8: Méthode pour changer la priorité
    def changer_priorite(
        self,
        anomalie_id: int,
        directeur_id: int,
        nouvelle_priorite: PrioriteAnomalie,
        commentaire: Optional[str] = None
    ) -> Optional[Anomalie]:
        """
        Changer la priorité d'une anomalie
        """
        anomalie = self.get_anomalie_by_id(anomalie_id, directeur_id)
        
        if not anomalie:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Anomalie non trouvée"
            )
        
        ancienne_priorite = anomalie.priorite
        anomalie.priorite = nouvelle_priorite.value
        anomalie.updated_at = datetime.now()
        
        # Ajouter un commentaire automatique
        commentaire_auto = f"Priorité changée de {ancienne_priorite} à {nouvelle_priorite.value}"
        if commentaire:
            commentaire_auto += f" - {commentaire}"
        
        if anomalie.commentaire_directeur:
            anomalie.commentaire_directeur += f"\n[{datetime.now().strftime('%Y-%m-%d %H:%M')}] {commentaire_auto}"
        else:
            anomalie.commentaire_directeur = f"[{datetime.now().strftime('%Y-%m-%d %H:%M')}] {commentaire_auto}"
        
        self.db.commit()
        self.db.refresh(anomalie)
        
        return anomalie
    
    def delete_anomalie(self, anomalie_id: int, directeur_id: int) -> bool:
        """
        Supprimer une anomalie
        """
        anomalie = self.get_anomalie_by_id(anomalie_id, directeur_id)
        
        if not anomalie:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Anomalie non trouvée"
            )
        
        self.db.delete(anomalie)
        self.db.commit()
        
        return True
    
    # CORRECTION 9: Amélioration des statistiques avec gestion d'erreurs
    def get_anomalies_stats(self, directeur_id: int) -> Dict[str, Any]:
        """
        Obtenir les statistiques des anomalies pour un directeur
        """
        try:
            # Requête de base
            base_query = self.db.query(Anomalie).join(
                Mission, Anomalie.mission_id == Mission.id
            ).filter(Mission.directeur_id == directeur_id)
            
            # Statistiques générales
            total = base_query.count()
            
            # Par statut
            stats_statut = self.db.query(
                Anomalie.statut,
                func.count(Anomalie.id).label('count')
            ).join(
                Mission, Anomalie.mission_id == Mission.id
            ).filter(
                Mission.directeur_id == directeur_id
            ).group_by(Anomalie.statut).all()
            
            # Par type
            stats_type = self.db.query(
                Anomalie.type,
                func.count(Anomalie.id).label('count')
            ).join(
                Mission, Anomalie.mission_id == Mission.id
            ).filter(
                Mission.directeur_id == directeur_id
            ).group_by(Anomalie.type).all()
            
            # Par priorité
            stats_priorite = self.db.query(
                Anomalie.priorite,
                func.count(Anomalie.id).label('count')
            ).join(
                Mission, Anomalie.mission_id == Mission.id
            ).filter(
                Mission.directeur_id == directeur_id
            ).group_by(Anomalie.priorite).all()
            
            # Par mois (6 derniers mois) - CORRECTION: Utiliser une fonction compatible
            six_months_ago = datetime.now() - timedelta(days=180)
            
            # Utilisation de DATE_FORMAT pour MySQL ou STRFTIME pour SQLite
            # Vérifiez votre type de base de données
            try:
                # Pour MySQL
                stats_mois = self.db.query(
                    func.date_format(Anomalie.dateDetection, '%Y-%m').label('mois'),
                    func.count(Anomalie.id).label('count')
                ).join(
                    Mission, Anomalie.mission_id == Mission.id
                ).filter(
                    and_(
                        Mission.directeur_id == directeur_id,
                        Anomalie.dateDetection >= six_months_ago
                    )
                ).group_by(func.date_format(Anomalie.dateDetection, '%Y-%m')).all()
            except Exception:
                # Fallback pour d'autres bases de données
                stats_mois = self.db.query(
                    func.strftime('%Y-%m', Anomalie.dateDetection).label('mois'),
                    func.count(Anomalie.id).label('count')
                ).join(
                    Mission, Anomalie.mission_id == Mission.id
                ).filter(
                    and_(
                        Mission.directeur_id == directeur_id,
                        Anomalie.dateDetection >= six_months_ago
                    )
                ).group_by(func.strftime('%Y-%m', Anomalie.dateDetection)).all()
            
            # CORRECTION: Initialisation correcte des statistiques par statut
            statut_counts = {statut.value: 0 for statut in StatutAnomalie}
            for stat in stats_statut:
                if stat.statut in statut_counts:
                    statut_counts[stat.statut] = stat.count
            
            # CORRECTION: Initialisation correcte des statistiques par priorité
            priorite_counts = {priorite.value: 0 for priorite in PrioriteAnomalie}
            for stat in stats_priorite:
                if stat.priorite in priorite_counts:
                    priorite_counts[stat.priorite] = stat.count
            
            # CORRECTION: Traitement sécurisé des types
            type_counts = {}
            for stat in stats_type:
                if stat.type:
                    type_counts[stat.type] = stat.count
            
            # CORRECTION: Traitement sécurisé des mois
            mois_counts = {}
            for stat in stats_mois:
                if stat.mois:
                    mois_counts[stat.mois] = stat.count
            
            return {
                'total_anomalies': total,
                'nouvelles': statut_counts[StatutAnomalie.NOUVELLE.value],
                'vues': statut_counts[StatutAnomalie.VUE.value],
                'en_cours': statut_counts[StatutAnomalie.EN_COURS.value],
                'resolues': statut_counts[StatutAnomalie.RESOLUE.value],
                'ignorees': statut_counts[StatutAnomalie.IGNOREE.value],
                'par_type': type_counts,
                'par_priorite': priorite_counts,
                'par_mois': mois_counts
            }
            
        except Exception as e:
            # Log l'erreur pour le debugging
            print(f"Erreur dans get_anomalies_stats: {str(e)}")
            # Retourner des statistiques par défaut en cas d'erreur
            return {
                'total_anomalies': 0,
                'nouvelles': 0,
                'vues': 0,
                'en_cours': 0,
                'resolues': 0,
                'ignorees': 0,
                'par_type': {},
                'par_priorite': {},
                'par_mois': {}
            }
    
    def bulk_action(
        self,
        action_data: AnomaliesBulkAction,
        directeur_id: int
    ) -> Dict[str, Any]:
        """
        Effectuer une action en lot sur plusieurs anomalies
        """
        success_count = 0
        error_count = 0
        errors = []
        
        for anomalie_id in action_data.anomalie_ids:
            try:
                if action_data.action == "marquer_vues":
                    self.marquer_comme_vue(anomalie_id, directeur_id, action_data.commentaire)
                elif action_data.action == "resoudre_toutes":
                    self.resoudre_anomalie(anomalie_id, directeur_id, action_data.commentaire)
                elif action_data.action == "ignorer_toutes":
                    self.ignorer_anomalie(anomalie_id, directeur_id, action_data.commentaire)
                elif action_data.action == "changer_priorite":
                    if action_data.nouvelle_priorite:
                        self.changer_priorite(
                            anomalie_id, 
                            directeur_id, 
                            action_data.nouvelle_priorite,
                            action_data.commentaire
                        )
                
                success_count += 1
                
            except Exception as e:
                error_count += 1
                errors.append(f"Anomalie {anomalie_id}: {str(e)}")
        
        return {
            'success_count': success_count,
            'error_count': error_count,
            'errors': errors,
            'message': f"{success_count} anomalies traitées avec succès"
        }
    
    def get_anomalies_recentes(self, directeur_id: int, limit: int = 10) -> List[Anomalie]:
        """
        Récupérer les anomalies les plus récentes
        """
        return self.db.query(Anomalie).join(
            Mission, Anomalie.mission_id == Mission.id
        ).filter(
            Mission.directeur_id == directeur_id
        ).options(
            joinedload(Anomalie.mission_rel)
        ).order_by(desc(Anomalie.dateDetection)).limit(limit).all()
    
    def get_anomalies_critiques(self, directeur_id: int) -> List[Anomalie]:
        """
        Récupérer les anomalies critiques non résolues
        """
        return self.db.query(Anomalie).join(
            Mission, Anomalie.mission_id == Mission.id
        ).filter(
            and_(
                Mission.directeur_id == directeur_id,
                Anomalie.priorite == PrioriteAnomalie.CRITIQUE.value,
                Anomalie.statut.in_([
                    StatutAnomalie.NOUVELLE.value, 
                    StatutAnomalie.VUE.value,
                    StatutAnomalie.EN_COURS.value
                ])
            )
        ).options(
            joinedload(Anomalie.mission_rel)
        ).order_by(desc(Anomalie.dateDetection)).all()
    
    def _apply_filters(self, query, filters: AnomalieFilters):
        """
        Appliquer les filtres à la requête
        """
        if filters.type:
            query = query.filter(Anomalie.type == filters.type)
        
        if filters.statut:
            query = query.filter(Anomalie.statut == filters.statut.value)
        
        if filters.priorite:
            query = query.filter(Anomalie.priorite == filters.priorite.value)
        
        if filters.mission_id:
            query = query.filter(Anomalie.mission_id == filters.mission_id)
        
        if filters.date_debut:
            query = query.filter(Anomalie.dateDetection >= filters.date_debut)
        
        if filters.date_fin:
            query = query.filter(Anomalie.dateDetection <= filters.date_fin)
        
        return query
    
    def ajouter_commentaire(
        self,
        anomalie_id: int,
        directeur_id: int,
        commentaire: str
    ) -> Optional[Anomalie]:
        """
        Ajouter un commentaire à une anomalie
        """
        anomalie = self.get_anomalie_by_id(anomalie_id, directeur_id)
        
        if not anomalie:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Anomalie non trouvée"
            )
        
        # Ajouter le commentaire avec timestamp
        nouveau_commentaire = f"[{datetime.now().strftime('%Y-%m-%d %H:%M')}] {commentaire}"
        
        if anomalie.commentaire_directeur:
            anomalie.commentaire_directeur += f"\n{nouveau_commentaire}"
        else:
            anomalie.commentaire_directeur = nouveau_commentaire
        
        # Mettre à jour le timestamp
        anomalie.updated_at = datetime.now()
        
        # Si l'anomalie n'était pas encore vue, la marquer comme vue
        if anomalie.statut == StatutAnomalie.NOUVELLE.value:
            anomalie.statut = StatutAnomalie.VUE.value
            anomalie.date_vue = datetime.now()
        
        self.db.commit()
        self.db.refresh(anomalie)
        
        return anomalie