# app/services/type_collaborateur_service.py
from typing import List, Optional, Tuple
from sqlalchemy.orm import Session
from sqlalchemy import func, and_, or_
from sqlalchemy.exc import IntegrityError
from fastapi import HTTPException, status

from app.models.models import TypeCollaborateur, Collaborateur
from app.schemas.type_collaborateur_schemas import (
    TypeCollaborateurCreate, 
    TypeCollaborateurUpdate, 
    TypeCollaborateurResponse,
    TypeCollaborateurStats
)

class TypeCollaborateurService:
    """Service pour la gestion des types de collaborateurs"""
    
    @staticmethod
    def create_type_collaborateur(
        db: Session, 
        type_data: TypeCollaborateurCreate
    ) -> TypeCollaborateur:
        """Créer un nouveau type de collaborateur"""
        try:
            # Vérifier si le nom existe déjà
            existing_type = db.query(TypeCollaborateur).filter(
                func.upper(TypeCollaborateur.nom) == type_data.nom.upper()
            ).first()
            
            if existing_type:
                raise HTTPException(
                    status_code=status.HTTP_409_CONFLICT,
                    detail=f"Un type de collaborateur avec le nom '{type_data.nom}' existe déjà"
                )
            
            # Créer le nouveau type
            db_type = TypeCollaborateur(nom=type_data.nom)
            db.add(db_type)
            db.commit()
            db.refresh(db_type)
            
            return db_type
            
        except IntegrityError as e:
            db.rollback()
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Erreur de contrainte d'unicité sur le nom"
            )
        except HTTPException:
            raise
        except Exception as e:
            db.rollback()
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail=f"Erreur lors de la création du type de collaborateur: {str(e)}"
            )

    @staticmethod
    def get_type_collaborateur_by_id(
        db: Session, 
        type_id: int
    ) -> Optional[TypeCollaborateur]:
        """Obtenir un type de collaborateur par son ID"""
        return db.query(TypeCollaborateur).filter(
            TypeCollaborateur.id == type_id
        ).first()

    @staticmethod
    def get_types_collaborateurs(
        db: Session,
        skip: int = 0,
        limit: int = 100,
        search: Optional[str] = None,
        include_stats: bool = False
    ) -> Tuple[List[TypeCollaborateur], int]:
        """Obtenir la liste des types de collaborateurs avec pagination et recherche"""
        query = db.query(TypeCollaborateur)
        
        # Filtrage par recherche
        if search:
            search_filter = f"%{search.strip().upper()}%"
            query = query.filter(
                TypeCollaborateur.nom.ilike(search_filter)
            )
        
        # Compter le total AVANT d'ajouter ORDER BY et pagination
        total = query.count()
        
        # Ajouter ORDER BY (OBLIGATOIRE pour MSSQL avec OFFSET/LIMIT)
        query = query.order_by(TypeCollaborateur.nom)
        
        # Appliquer la pagination
        types_list = query.offset(skip).limit(limit).all()
        
        # Ajouter les statistiques si demandées
        if include_stats:
            for type_collab in types_list:
                type_collab.nombre_collaborateurs = db.query(Collaborateur).filter(
                    Collaborateur.type_collaborateur_id == type_collab.id
                ).count()
        
        return types_list, total

    @staticmethod
    def update_type_collaborateur(
        db: Session,
        type_id: int,
        type_update: TypeCollaborateurUpdate
    ) -> Optional[TypeCollaborateur]:
        """Mettre à jour un type de collaborateur"""
        try:
            # Récupérer le type existant
            db_type = db.query(TypeCollaborateur).filter(
                TypeCollaborateur.id == type_id
            ).first()
            
            if not db_type:
                return None
            
            # Préparer les données de mise à jour
            update_data = type_update.dict(exclude_unset=True)
            
            if not update_data:
                return db_type  # Aucune modification
            
            # Vérifier l'unicité du nom si modifié
            if 'nom' in update_data:
                existing_type = db.query(TypeCollaborateur).filter(
                    and_(
                        func.upper(TypeCollaborateur.nom) == update_data['nom'].upper(),
                        TypeCollaborateur.id != type_id
                    )
                ).first()
                
                if existing_type:
                    raise HTTPException(
                        status_code=status.HTTP_409_CONFLICT,
                        detail=f"Un type de collaborateur avec le nom '{update_data['nom']}' existe déjà"
                    )
            
            # Appliquer les modifications
            for field, value in update_data.items():
                setattr(db_type, field, value)
            
            db.commit()
            db.refresh(db_type)
            
            return db_type
            
        except IntegrityError as e:
            db.rollback()
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Erreur de contrainte d'unicité"
            )
        except HTTPException:
            raise
        except Exception as e:
            db.rollback()
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail=f"Erreur lors de la mise à jour: {str(e)}"
            )

    @staticmethod
    def delete_type_collaborateur(
        db: Session,
        type_id: int,
        force: bool = False
    ) -> bool:
        """Supprimer un type de collaborateur"""
        try:
            # Récupérer le type
            db_type = db.query(TypeCollaborateur).filter(
                TypeCollaborateur.id == type_id
            ).first()
            
            if not db_type:
                return False
            
            # Vérifier s'il y a des collaborateurs associés
            collaborateurs_count = db.query(Collaborateur).filter(
                Collaborateur.type_collaborateur_id == type_id
            ).count()
            
            if collaborateurs_count > 0 and not force:
                raise HTTPException(
                    status_code=status.HTTP_409_CONFLICT,
                    detail=f"Impossible de supprimer ce type car {collaborateurs_count} collaborateur(s) y sont associés. Utilisez force=true pour forcer la suppression."
                )
            
            # Supprimer le type
            db.delete(db_type)
            db.commit()
            
            return True
            
        except HTTPException:
            raise
        except Exception as e:
            db.rollback()
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail=f"Erreur lors de la suppression: {str(e)}"
            )

    @staticmethod
    def get_type_collaborateur_stats(db: Session) -> TypeCollaborateurStats:
        """Obtenir les statistiques des types de collaborateurs"""
        try:
            # Statistiques de base
            total_types = db.query(TypeCollaborateur).count()
            
            # Types avec et sans collaborateurs
            types_with_collab = db.query(TypeCollaborateur.id).join(
                Collaborateur, TypeCollaborateur.id == Collaborateur.type_collaborateur_id
            ).distinct().count()
            
            types_without_collab = total_types - types_with_collab
            
            # Type le plus utilisé
            most_used_query = db.query(
                TypeCollaborateur.nom,
                func.count(Collaborateur.id).label('count')
            ).join(
                Collaborateur, TypeCollaborateur.id == Collaborateur.type_collaborateur_id
            ).group_by(
                TypeCollaborateur.nom
            ).order_by(
                func.count(Collaborateur.id).desc()
            ).first()
            
            most_used_type = None
            max_count = 0
            if most_used_query:
                most_used_type = most_used_query.nom
                max_count = most_used_query.count
            
            return TypeCollaborateurStats(
                total_types=total_types,
                types_avec_collaborateurs=types_with_collab,
                types_sans_collaborateurs=types_without_collab,
                type_le_plus_utilise=most_used_type,
                nombre_max_collaborateurs=max_count if max_count > 0 else None
            )
            
        except Exception as e:
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail=f"Erreur lors du calcul des statistiques: {str(e)}"
            )

    @staticmethod
    def search_types_collaborateurs(
        db: Session,
        query: str,
        limit: int = 10
    ) -> List[TypeCollaborateur]:
        """Rechercher des types de collaborateurs (pour autocomplétion)"""
        if not query.strip():
            return []
        
        search_filter = f"%{query.strip().upper()}%"
        
        # Ajouter ORDER BY pour MSSQL même pour les requêtes simples avec LIMIT
        return db.query(TypeCollaborateur).filter(
            TypeCollaborateur.nom.ilike(search_filter)
        ).order_by(TypeCollaborateur.nom).limit(limit).all()

    @staticmethod
    def bulk_create_types_collaborateurs(
        db: Session,
        types_data: List[TypeCollaborateurCreate]
    ) -> List[TypeCollaborateur]:
        """Créer plusieurs types de collaborateurs en lot"""
        created_types = []
        errors = []
        
        try:
            for i, type_data in enumerate(types_data):
                try:
                    # Vérifier l'unicité
                    existing = db.query(TypeCollaborateur).filter(
                        func.upper(TypeCollaborateur.nom) == type_data.nom.upper()
                    ).first()
                    
                    if existing:
                        errors.append(f"Index {i}: Type '{type_data.nom}' existe déjà")
                        continue
                    
                    db_type = TypeCollaborateur(nom=type_data.nom)
                    db.add(db_type)
                    created_types.append(db_type)
                    
                except Exception as e:
                    errors.append(f"Index {i}: {str(e)}")
            
            if errors:
                db.rollback()
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail={"message": "Erreurs lors de la création en lot", "errors": errors}
                )
            
            db.commit()
            
            # Rafraîchir les objets créés
            for db_type in created_types:
                db.refresh(db_type)
            
            return created_types
            
        except HTTPException:
            raise
        except Exception as e:
            db.rollback()
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail=f"Erreur lors de la création en lot: {str(e)}"
            )