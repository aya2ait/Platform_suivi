# app/services/taux_indemnite_service.py
from typing import Optional, List
from sqlalchemy.orm import Session, joinedload
from sqlalchemy import and_, func
from fastapi import HTTPException, status
from app.models.models import TauxIndemnite, TypeCollaborateur, Collaborateur, Directeur
from app.schemas.taux_indemnite_schemas import (
    TauxIndemniteCreate, 
    TauxIndemniteUpdate,
    TauxIndemniteResponse,
    TauxIndemniteListResponse,
    TauxIndemniteDetailResponse
)
from app.core.exceptions import ValidationError, NotFoundError
import logging

logger = logging.getLogger(__name__)

class TauxIndemniteService:
    """Service pour gérer les taux d'indemnités"""
    
    @staticmethod
    def create_taux_indemnite(
        db: Session, 
        taux_data: TauxIndemniteCreate,
        current_directeur: Directeur
    ) -> TauxIndemniteResponse:
        """Créer un nouveau taux d'indemnité"""
        try:
            # Vérifier que le type de collaborateur existe
            type_collaborateur = db.query(TypeCollaborateur).filter(
                TypeCollaborateur.id == taux_data.type_collaborateur_id
            ).first()
            
            if not type_collaborateur:
                raise NotFoundError("Type de collaborateur non trouvé")
            
            # Vérifier qu'il n'existe pas déjà un taux pour ce type
            existing_taux = db.query(TauxIndemnite).filter(
                TauxIndemnite.type_collaborateur_id == taux_data.type_collaborateur_id
            ).first()
            
            if existing_taux:
                raise ValidationError(f"Un taux existe déjà pour le type '{type_collaborateur.nom}'")
            
            # Créer le nouveau taux
            db_taux = TauxIndemnite(**taux_data.dict())
            db.add(db_taux)
            db.commit()
            db.refresh(db_taux)
            
            logger.info(f"Taux d'indemnité créé: ID {db_taux.id} par directeur {current_directeur.id}")
            
            # Retourner avec les relations
            return TauxIndemniteService._to_response_with_relations(db, db_taux)
            
        except Exception as e:
            db.rollback()
            logger.error(f"Erreur lors de la création du taux d'indemnité: {e}")
            if isinstance(e, (NotFoundError, ValidationError)):
                raise e
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Erreur lors de la création du taux d'indemnité"
            )

    @staticmethod
    def get_taux_indemnites(
        db: Session,
        current_directeur: Directeur,
        skip: int = 0,
        limit: int = 100,
        type_collaborateur_id: Optional[int] = None
    ) -> TauxIndemniteListResponse:
        """Récupérer la liste des taux d'indemnités"""
        try:
            query = db.query(TauxIndemnite).options(
                joinedload(TauxIndemnite.type_collaborateur_rel)
            )
            
            # Filtrer par type de collaborateur si spécifié
            if type_collaborateur_id:
                query = query.filter(TauxIndemnite.type_collaborateur_id == type_collaborateur_id)
            
            # Compter le total
            total = query.count()
            
            # Pagination
            items = query.offset(skip).limit(limit).all()
            
            # Convertir en réponse
            response_items = []
            for item in items:
                response_item = TauxIndemniteService._to_response_with_relations(db, item)
                response_items.append(response_item)
            
            return TauxIndemniteListResponse(
                items=response_items,
                total=total,
                page=skip // limit + 1 if limit > 0 else 1,
                size=limit,
                pages=(total + limit - 1) // limit if limit > 0 else 1
            )
            
        except Exception as e:
            logger.error(f"Erreur lors de la récupération des taux d'indemnités: {e}")
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Erreur lors de la récupération des taux d'indemnités"
            )

    @staticmethod
    def get_taux_indemnite_by_id(
        db: Session,
        taux_id: int,
        current_directeur: Directeur
    ) -> TauxIndemniteDetailResponse:
        """Récupérer un taux d'indemnité par ID"""
        try:
            taux = db.query(TauxIndemnite).options(
                joinedload(TauxIndemnite.type_collaborateur_rel),
                joinedload(TauxIndemnite.collaborateurs)
            ).filter(TauxIndemnite.id == taux_id).first()
            
            if not taux:
                raise NotFoundError("Taux d'indemnité non trouvé")
            
            # Compter les collaborateurs utilisant ce taux
            collaborateurs_count = db.query(func.count(Collaborateur.id)).filter(
                Collaborateur.taux_indemnite_id == taux_id
            ).scalar() or 0
            
            response = TauxIndemniteService._to_response_with_relations(db, taux)
            
            # Convertir en réponse détaillée
            detail_response = TauxIndemniteDetailResponse(
                **response.dict(),
                collaborateurs_count=collaborateurs_count
            )
            
            return detail_response
            
        except NotFoundError:
            raise
        except Exception as e:
            logger.error(f"Erreur lors de la récupération du taux d'indemnité {taux_id}: {e}")
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Erreur lors de la récupération du taux d'indemnité"
            )

    @staticmethod
    def update_taux_indemnite(
        db: Session,
        taux_id: int,
        taux_data: TauxIndemniteUpdate,
        current_directeur: Directeur
    ) -> TauxIndemniteResponse:
        """Mettre à jour un taux d'indemnité"""
        try:
            # Récupérer le taux existant
            db_taux = db.query(TauxIndemnite).filter(TauxIndemnite.id == taux_id).first()
            
            if not db_taux:
                raise NotFoundError("Taux d'indemnité non trouvé")
            
            # Valider le nouveau type de collaborateur si fourni
            if taux_data.type_collaborateur_id is not None:
                type_collaborateur = db.query(TypeCollaborateur).filter(
                    TypeCollaborateur.id == taux_data.type_collaborateur_id
                ).first()
                
                if not type_collaborateur:
                    raise NotFoundError("Type de collaborateur non trouvé")
                
                # Vérifier qu'il n'existe pas déjà un autre taux pour ce type
                if taux_data.type_collaborateur_id != db_taux.type_collaborateur_id:
                    existing_taux = db.query(TauxIndemnite).filter(
                        and_(
                            TauxIndemnite.type_collaborateur_id == taux_data.type_collaborateur_id,
                            TauxIndemnite.id != taux_id
                        )
                    ).first()
                    
                    if existing_taux:
                        raise ValidationError(f"Un taux existe déjà pour le type '{type_collaborateur.nom}'")
            
            # Mettre à jour les champs
            update_data = taux_data.dict(exclude_unset=True)
            for field, value in update_data.items():
                setattr(db_taux, field, value)
            
            db.commit()
            db.refresh(db_taux)
            
            logger.info(f"Taux d'indemnité {taux_id} mis à jour par directeur {current_directeur.id}")
            
            return TauxIndemniteService._to_response_with_relations(db, db_taux)
            
        except (NotFoundError, ValidationError):
            raise
        except Exception as e:
            db.rollback()
            logger.error(f"Erreur lors de la mise à jour du taux d'indemnité {taux_id}: {e}")
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Erreur lors de la mise à jour du taux d'indemnité"
            )

    @staticmethod
    def delete_taux_indemnite(
        db: Session,
        taux_id: int,
        current_directeur: Directeur
    ) -> dict:
        """Supprimer un taux d'indemnité"""
        try:
            # Récupérer le taux existant
            db_taux = db.query(TauxIndemnite).filter(TauxIndemnite.id == taux_id).first()
            
            if not db_taux:
                raise NotFoundError("Taux d'indemnité non trouvé")
            
            # Vérifier s'il y a des collaborateurs utilisant ce taux
            collaborateurs_count = db.query(func.count(Collaborateur.id)).filter(
                Collaborateur.taux_indemnite_id == taux_id
            ).scalar() or 0
            
            if collaborateurs_count > 0:
                raise ValidationError(
                    f"Impossible de supprimer: {collaborateurs_count} collaborateur(s) utilisent ce taux"
                )
            
            # Supprimer le taux
            db.delete(db_taux)
            db.commit()
            
            logger.info(f"Taux d'indemnité {taux_id} supprimé par directeur {current_directeur.id}")
            
            return {"message": "Taux d'indemnité supprimé avec succès"}
            
        except (NotFoundError, ValidationError):
            raise
        except Exception as e:
            db.rollback()
            logger.error(f"Erreur lors de la suppression du taux d'indemnité {taux_id}: {e}")
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Erreur lors de la suppression du taux d'indemnité"
            )

    @staticmethod
    def get_types_collaborateurs(db: Session) -> List[dict]:
        """Récupérer la liste des types de collaborateurs pour les formulaires"""
        try:
            types = db.query(TypeCollaborateur).order_by(TypeCollaborateur.nom).all()
            return [
                {
                    "id": type_collab.id,
                    "nom": type_collab.nom
                }
                for type_collab in types
            ]
        except Exception as e:
            logger.error(f"Erreur lors de la récupération des types de collaborateurs: {e}")
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Erreur lors de la récupération des types de collaborateurs"
            )

    @staticmethod
    def _to_response_with_relations(db: Session, taux: TauxIndemnite) -> TauxIndemniteResponse:
        """Convertir un modèle TauxIndemnite en réponse avec relations"""
        return TauxIndemniteResponse(
            id=taux.id,
            type_collaborateur_id=taux.type_collaborateur_id,
            tauxDejeuner=taux.tauxDejeuner,
            tauxDinner=taux.tauxDinner,
            tauxAccouchement=taux.tauxAccouchement,
            created_at=taux.created_at,
            updated_at=taux.updated_at,
            type_collaborateur_nom=taux.type_collaborateur_rel.nom if taux.type_collaborateur_rel else None
        )