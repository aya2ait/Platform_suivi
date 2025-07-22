# app/services/collaborateur_service.py
from sqlalchemy.orm import Session, joinedload
from sqlalchemy import and_, or_, func, desc
from typing import Optional, Tuple
from fastapi import HTTPException, status
from passlib.context import CryptContext

from app.models.models import (
    Collaborateur, Directeur, Direction, 
    TypeCollaborateur, TauxIndemnite, Utilisateur
)
from app.schemas.collaborateur_gestion import (
    CollaborateurCreate, CollaborateurUpdate, CollaborateurFilter
)

# Configuration du hachage des mots de passe
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

class CollaborateurService:
    """Service pour la gestion des collaborateurs par un directeur"""
    
    def __init__(self, db: Session):
        self.db = db
    
    def _hash_password(self, password: str) -> str:
        """Hacher un mot de passe"""
        return pwd_context.hash(password)
    
    def _get_directeur_direction_id(self, directeur: Directeur) -> int:
        """Obtenir l'ID de la direction du directeur"""
        return directeur.direction_id
    
    def _build_collaborateur_query(self, direction_id: int):
        """Construire la requête de base pour les collaborateurs avec leurs relations"""
        return self.db.query(Collaborateur).options(
            joinedload(Collaborateur.type_collaborateur_rel),
            joinedload(Collaborateur.direction_rel),
            joinedload(Collaborateur.taux_indemnite_rel),
            joinedload(Collaborateur.utilisateur_rel)
        ).filter(Collaborateur.direction_id == direction_id)
    
    def _apply_filters(self, query, filters: CollaborateurFilter):
        """Appliquer les filtres à la requête"""
        if filters.nom:
            query = query.filter(Collaborateur.nom.ilike(f"%{filters.nom}%"))
        
        if filters.matricule:
            query = query.filter(Collaborateur.matricule.ilike(f"%{filters.matricule}%"))
        
        if filters.type_collaborateur_id:
            query = query.filter(Collaborateur.type_collaborateur_id == filters.type_collaborateur_id)
        
        if filters.disponible is not None:
            query = query.filter(Collaborateur.disponible == filters.disponible)
        
        if filters.search:
            search_term = f"%{filters.search}%"
            query = query.filter(
                or_(
                    Collaborateur.nom.ilike(search_term),
                    Collaborateur.matricule.ilike(search_term)
                )
            )
        
        return query
    
    def get_collaborateurs_by_direction(
        self, 
        directeur: Directeur,
        filters: Optional[CollaborateurFilter] = None,
        page: int = 1,
        size: int = 10
    ) -> Tuple[list[Collaborateur], int]:
        """Obtenir tous les collaborateurs d'une direction avec pagination"""
        direction_id = self._get_directeur_direction_id(directeur)
        
        # Construire la requête de base
        query = self._build_collaborateur_query(direction_id)
        
        # Appliquer les filtres
        if filters:
            query = self._apply_filters(query, filters)
        
        # Compter le total
        total = query.count()
        
        # Appliquer la pagination et l'ordre
        collaborateurs = query.order_by(
            desc(Collaborateur.created_at)
        ).offset((page - 1) * size).limit(size).all()
        
        return collaborateurs, total
    
    def get_collaborateur_by_id(
        self, 
        collaborateur_id: int, 
        directeur: Directeur
    ) -> Collaborateur:
        """Obtenir un collaborateur par son ID (dans la direction du directeur)"""
        direction_id = self._get_directeur_direction_id(directeur)
        
        collaborateur = self._build_collaborateur_query(direction_id).filter(
            Collaborateur.id == collaborateur_id
        ).first()
        
        if not collaborateur:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Collaborateur non trouvé ou non accessible"
            )
        
        return collaborateur
    
    def check_matricule_unique(
        self, 
        matricule: str, 
        exclude_id: Optional[int] = None
    ) -> bool:
        """Vérifier l'unicité du matricule"""
        query = self.db.query(Collaborateur).filter(
            Collaborateur.matricule == matricule
        )
        
        if exclude_id:
            query = query.filter(Collaborateur.id != exclude_id)
        
        return query.first() is None
    
    def check_login_unique(
        self, 
        login: str, 
        exclude_id: Optional[int] = None
    ) -> bool:
        """Vérifier l'unicité du login"""
        query = self.db.query(Utilisateur).filter(
            Utilisateur.login == login
        )
        
        if exclude_id:
            query = query.filter(Utilisateur.id != exclude_id)
        
        return query.first() is None
    
    def validate_type_collaborateur_taux_indemnite(
        self, 
        type_collaborateur_id: int, 
        taux_indemnite_id: int
    ) -> bool:
        """Valider que le taux d'indemnité correspond au type de collaborateur"""
        taux_indemnite = self.db.query(TauxIndemnite).filter(
            and_(
                TauxIndemnite.id == taux_indemnite_id,
                TauxIndemnite.type_collaborateur_id == type_collaborateur_id
            )
        ).first()
        
        return taux_indemnite is not None
    
    def create_collaborateur(
        self, 
        collaborateur_data: CollaborateurCreate, 
        directeur: Directeur
    ) -> Collaborateur:
        """Créer un nouveau collaborateur avec son utilisateur associé"""
        direction_id = self._get_directeur_direction_id(directeur)
        
        try:
            # Vérifier l'unicité du matricule
            if not self.check_matricule_unique(collaborateur_data.matricule):
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Ce matricule existe déjà"
                )
            
            # Vérifier l'unicité du login
            if not self.check_login_unique(collaborateur_data.login):
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Ce login existe déjà"
                )
            
            # Valider le type de collaborateur
            type_collaborateur = self.db.query(TypeCollaborateur).filter(
                TypeCollaborateur.id == collaborateur_data.type_collaborateur_id
            ).first()
            if not type_collaborateur:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Type de collaborateur invalide"
                )
            
            # Valider la correspondance type-taux
            if not self.validate_type_collaborateur_taux_indemnite(
                collaborateur_data.type_collaborateur_id,
                collaborateur_data.taux_indemnite_id
            ):
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Le taux d'indemnité ne correspond pas au type de collaborateur"
                )
            
            # === ÉTAPE 1: Créer l'utilisateur ===
            hashed_password = self._hash_password(collaborateur_data.mot_de_passe)
            
            db_utilisateur = Utilisateur(
                login=collaborateur_data.login,
                motDePasse=hashed_password,
                role=collaborateur_data.role
            )
            
            self.db.add(db_utilisateur)
            self.db.flush()  # Pour obtenir l'ID de l'utilisateur sans committer
            
            # === ÉTAPE 2: Créer le collaborateur ===
            # Extraire les données du collaborateur (sans les données utilisateur)
            collaborateur_dict = collaborateur_data.dict(exclude={
                'login', 'mot_de_passe', 'role'
            })
            
            db_collaborateur = Collaborateur(
                **collaborateur_dict,
                direction_id=direction_id,
                utilisateur_id=db_utilisateur.id  # Lier à l'utilisateur créé
            )
            
            self.db.add(db_collaborateur)
            self.db.commit()
            self.db.refresh(db_collaborateur)
            
            return self.get_collaborateur_by_id(db_collaborateur.id, directeur)
            
        except HTTPException:
            self.db.rollback()
            raise
        except Exception as e:
            self.db.rollback()
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail=f"Erreur lors de la création du collaborateur: {str(e)}"
            )
    
    def update_collaborateur(
        self, 
        collaborateur_id: int, 
        collaborateur_data: CollaborateurUpdate, 
        directeur: Directeur
    ) -> Collaborateur:
        """Mettre à jour un collaborateur et son utilisateur associé"""
        collaborateur = self.get_collaborateur_by_id(collaborateur_id, directeur)
        
        try:
            # Données à mettre à jour
            update_data = collaborateur_data.dict(exclude_unset=True)
            
            # Séparer les données utilisateur des données collaborateur
            user_data = {}
            collab_data = {}
            
            for key, value in update_data.items():
                if key in ['login', 'mot_de_passe', 'role']:
                    user_data[key] = value
                else:
                    collab_data[key] = value
            
            # Vérifications pour le collaborateur
            if "matricule" in collab_data:
                if not self.check_matricule_unique(collab_data["matricule"], collaborateur.id):
                    raise HTTPException(
                        status_code=status.HTTP_400_BAD_REQUEST,
                        detail="Ce matricule existe déjà"
                    )
            
            # Vérifications pour l'utilisateur
            if "login" in user_data and collaborateur.utilisateur_rel:
                if not self.check_login_unique(user_data["login"], collaborateur.utilisateur_rel.id):
                    raise HTTPException(
                        status_code=status.HTTP_400_BAD_REQUEST,
                        detail="Ce login existe déjà"
                    )
            
            # Valider la correspondance type-taux si l'un des deux est modifié
            type_collaborateur_id = collab_data.get("type_collaborateur_id", collaborateur.type_collaborateur_id)
            taux_indemnite_id = collab_data.get("taux_indemnite_id", collaborateur.taux_indemnite_id)
            
            if not self.validate_type_collaborateur_taux_indemnite(
                type_collaborateur_id,
                taux_indemnite_id
            ):
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Le taux d'indemnité ne correspond pas au type de collaborateur"
                )
            
            # === Mettre à jour l'utilisateur ===
            if user_data and collaborateur.utilisateur_rel:
                utilisateur = collaborateur.utilisateur_rel
                
                for field, value in user_data.items():
                    if field == "mot_de_passe":
                        # Hacher le nouveau mot de passe
                        setattr(utilisateur, "motDePasse", self._hash_password(value))
                    elif field == "login":
                        setattr(utilisateur, field, value)
                    elif field == "role":
                        setattr(utilisateur, field, value)
            
            # === Mettre à jour le collaborateur ===
            for field, value in collab_data.items():
                setattr(collaborateur, field, value)
            
            self.db.commit()
            self.db.refresh(collaborateur)
            
            return self.get_collaborateur_by_id(collaborateur.id, directeur)
            
        except HTTPException:
            self.db.rollback()
            raise
        except Exception as e:
            self.db.rollback()
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail=f"Erreur lors de la mise à jour du collaborateur: {str(e)}"
            )
    
    def delete_collaborateur(
        self, 
        collaborateur_id: int, 
        directeur: Directeur
    ) -> bool:
        """Supprimer un collaborateur et son utilisateur associé"""
        collaborateur = self.get_collaborateur_by_id(collaborateur_id, directeur)
        
        try:
            # Vérifier s'il y a des affectations actives
            from app.models.models import Affectation, Mission
            
            affectations_actives = self.db.query(Affectation).join(Mission).filter(
                and_(
                    Affectation.collaborateur_id == collaborateur_id,
                    Mission.statut.in_(["CREEE", "EN_COURS"])
                )
            ).count()
            
            if affectations_actives > 0:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Impossible de supprimer ce collaborateur : il a des missions actives"
                )
            
            # Supprimer d'abord le collaborateur
            self.db.delete(collaborateur)
            
            # Supprimer l'utilisateur associé s'il existe
            if collaborateur.utilisateur_rel:
                self.db.delete(collaborateur.utilisateur_rel)
            
            self.db.commit()
            return True
            
        except HTTPException:
            self.db.rollback()
            raise
        except Exception as e:
            self.db.rollback()
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail=f"Erreur lors de la suppression du collaborateur: {str(e)}"
            )
    
    def get_types_collaborateur(self) -> list[TypeCollaborateur]:
        """Obtenir tous les types de collaborateurs"""
        return self.db.query(TypeCollaborateur).order_by(TypeCollaborateur.nom).all()
    
    def get_taux_indemnites_by_type(
        self, 
        type_collaborateur_id: Optional[int] = None
    ) -> list[TauxIndemnite]:
        """Obtenir les taux d'indemnités, optionnellement filtrés par type"""
        query = self.db.query(TauxIndemnite).options(
            joinedload(TauxIndemnite.type_collaborateur_rel)
        )
        
        if type_collaborateur_id:
            query = query.filter(TauxIndemnite.type_collaborateur_id == type_collaborateur_id)
        
        return query.all()
    
    def get_collaborateurs_disponibles(
        self, 
        directeur: Directeur
    ) -> list[Collaborateur]:
        """Obtenir les collaborateurs disponibles de la direction"""
        direction_id = self._get_directeur_direction_id(directeur)
        
        return self._build_collaborateur_query(direction_id).filter(
            Collaborateur.disponible == True
        ).order_by(Collaborateur.nom).all()
    
    def get_collaborateur_stats(self, directeur: Directeur) -> dict:
        """Obtenir les statistiques des collaborateurs de la direction"""
        direction_id = self._get_directeur_direction_id(directeur)
        
        # Statistiques de base
        total_collaborateurs = self.db.query(Collaborateur).filter(
            Collaborateur.direction_id == direction_id
        ).count()
        
        collaborateurs_disponibles = self.db.query(Collaborateur).filter(
            and_(
                Collaborateur.direction_id == direction_id,
                Collaborateur.disponible == True
            )
        ).count()
        
        collaborateurs_indisponibles = total_collaborateurs - collaborateurs_disponibles
        
        # Répartition par type
        repartition_par_type = {}
        types_stats = self.db.query(
            TypeCollaborateur.nom,
            func.count(Collaborateur.id).label('count')
        ).join(Collaborateur).filter(
            Collaborateur.direction_id == direction_id
        ).group_by(TypeCollaborateur.nom).all()
        
        for type_nom, count in types_stats:
            repartition_par_type[type_nom] = count
        
        return {
            "total_collaborateurs": total_collaborateurs,
            "collaborateurs_disponibles": collaborateurs_disponibles,
            "collaborateurs_indisponibles": collaborateurs_indisponibles,
            "repartition_par_type": repartition_par_type
        }
    
    def toggle_availability(
        self, 
        collaborateur_id: int, 
        directeur: Directeur
    ) -> Collaborateur:
        """Basculer la disponibilité d'un collaborateur"""
        collaborateur = self.get_collaborateur_by_id(collaborateur_id, directeur)
        collaborateur.disponible = not collaborateur.disponible
        
        self.db.commit()
        self.db.refresh(collaborateur)
        
        return collaborateur