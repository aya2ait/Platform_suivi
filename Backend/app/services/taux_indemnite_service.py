# app/services/taux_indemnite_service.py - Version without raw SQL
from typing import Optional, List
from sqlalchemy.orm import Session
from sqlalchemy import and_, func
from sqlalchemy.exc import OperationalError, TimeoutError, DatabaseError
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
import time
from functools import wraps

logger = logging.getLogger(__name__)

def retry_on_db_error(max_retries: int = 3, delay: float = 0.5):
    """Decorator to retry database operations on connection errors"""
    def decorator(func):
        @wraps(func)
        def wrapper(*args, **kwargs):
            last_exception = None
            
            for attempt in range(max_retries):
                try:
                    return func(*args, **kwargs)
                except (OperationalError, TimeoutError, DatabaseError) as e:
                    last_exception = e
                    logger.warning(f"Database error on attempt {attempt + 1}/{max_retries}: {e}")
                    
                    if attempt < max_retries - 1:
                        time.sleep(delay * (attempt + 1))  # Exponential backoff
                        continue
                    else:
                        break
                except Exception as e:
                    # Don't retry on non-database errors
                    raise e
            
            # If we get here, all retries failed
            logger.error(f"All {max_retries} database retry attempts failed: {last_exception}")
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail=f"Database connection failed after {max_retries} attempts"
            )
        
        return wrapper
    return decorator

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
    @retry_on_db_error(max_retries=3, delay=0.5)
    def get_taux_indemnites(
        db: Session,
        current_directeur: Directeur,
        skip: int = 0,
        limit: int = 100,
        type_collaborateur_id: Optional[int] = None
    ) -> TauxIndemniteListResponse:
        """Récupérer la liste des taux d'indemnités"""
        
        logger.info(f"Starting get_taux_indemnites: skip={skip}, limit={limit}")
        
        try:
            # Test database connection with a simple ORM query instead of raw SQL
            test_count = db.query(TypeCollaborateur).count()
            logger.info(f"Database connection test passed - found {test_count} types")
            
            # Build the base query for counting
            count_query = db.query(TauxIndemnite)
            if type_collaborateur_id:
                count_query = count_query.filter(TauxIndemnite.type_collaborateur_id == type_collaborateur_id)
            
            # Get total count
            logger.info("Executing count query...")
            total = count_query.count()
            logger.info(f"Total count: {total}")
            
            # Build the main query separately
            main_query = db.query(TauxIndemnite).order_by(TauxIndemnite.id)
            if type_collaborateur_id:
                main_query = main_query.filter(TauxIndemnite.type_collaborateur_id == type_collaborateur_id)
            
            # Apply pagination
            logger.info("Executing main query with pagination...")
            items = main_query.offset(skip).limit(limit).all()
            logger.info(f"Retrieved {len(items)} items")
            
            # Convert to response format WITHOUT eager loading relations
            response_items = []
            for item in items:
                try:
                    # Load type_collaborateur separately for each item
                    type_collaborateur = db.query(TypeCollaborateur).filter(
                        TypeCollaborateur.id == item.type_collaborateur_id
                    ).first()
                    
                    response_item = TauxIndemniteResponse(
                        id=item.id,
                        type_collaborateur_id=item.type_collaborateur_id,
                        tauxDejeuner=item.tauxDejeuner,
                        tauxDinner=item.tauxDinner,
                        tauxAccouchement=item.tauxAccouchement,
                        created_at=item.created_at,
                        updated_at=item.updated_at,
                        type_collaborateur_nom=type_collaborateur.nom if type_collaborateur else None
                    )
                    response_items.append(response_item)
                    
                except Exception as item_error:
                    logger.warning(f"Error processing item {item.id}: {item_error}")
                    # Add item without type name as fallback
                    response_item = TauxIndemniteResponse(
                        id=item.id,
                        type_collaborateur_id=item.type_collaborateur_id,
                        tauxDejeuner=item.tauxDejeuner,
                        tauxDinner=item.tauxDinner,
                        tauxAccouchement=item.tauxAccouchement,
                        created_at=item.created_at,
                        updated_at=item.updated_at,
                        type_collaborateur_nom=None
                    )
                    response_items.append(response_item)
            
            # Calculate pagination info safely
            pages = (total + limit - 1) // limit if limit > 0 else 1
            current_page = skip // limit + 1 if limit > 0 else 1
            
            logger.info(f"Successfully processed {len(response_items)} items")
            
            return TauxIndemniteListResponse(
                items=response_items,
                total=total,
                page=current_page,
                size=limit,
                pages=pages
            )
            
        except HTTPException:
            # Re-raise HTTP exceptions (like those from the retry decorator)
            raise
        except (OperationalError, TimeoutError, DatabaseError) as e:
            logger.error(f"Database connection error: {e}")
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail="Database connection temporarily unavailable"
            )
        except Exception as e:
            logger.error(f"Unexpected error in get_taux_indemnites: {str(e)}")
            logger.error(f"Error type: {type(e).__name__}")
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail=f"Internal server error: {str(e)}"
            )

    @staticmethod
    def get_taux_indemnite_by_id(
        db: Session,
        taux_id: int,
        current_directeur: Directeur
    ) -> TauxIndemniteDetailResponse:
        """Récupérer un taux d'indemnité par ID"""
        try:
            taux = db.query(TauxIndemnite).filter(TauxIndemnite.id == taux_id).first()
            
            if not taux:
                raise NotFoundError("Taux d'indemnité non trouvé")
            
            # Load type_collaborateur separately
            type_collaborateur = db.query(TypeCollaborateur).filter(
                TypeCollaborateur.id == taux.type_collaborateur_id
            ).first()
            
            # Compter les collaborateurs utilisant ce taux
            collaborateurs_count = db.query(func.count(Collaborateur.id)).filter(
                Collaborateur.taux_indemnite_id == taux_id
            ).scalar() or 0
            
            # Create response manually
            response = TauxIndemniteResponse(
                id=taux.id,
                type_collaborateur_id=taux.type_collaborateur_id,
                tauxDejeuner=taux.tauxDejeuner,
                tauxDinner=taux.tauxDinner,
                tauxAccouchement=taux.tauxAccouchement,
                created_at=taux.created_at,
                updated_at=taux.updated_at,
                type_collaborateur_nom=type_collaborateur.nom if type_collaborateur else None
            )
            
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
        try:
            # Load type_collaborateur separately
            type_collaborateur = db.query(TypeCollaborateur).filter(
                TypeCollaborateur.id == taux.type_collaborateur_id
            ).first()
            
            return TauxIndemniteResponse(
                id=taux.id,
                type_collaborateur_id=taux.type_collaborateur_id,
                tauxDejeuner=taux.tauxDejeuner,
                tauxDinner=taux.tauxDinner,
                tauxAccouchement=taux.tauxAccouchement,
                created_at=taux.created_at,
                updated_at=taux.updated_at,
                type_collaborateur_nom=type_collaborateur.nom if type_collaborateur else None
            )
        except Exception as e:
            logger.error(f"Erreur lors de la conversion de la réponse: {e}")
            # Fallback response without relation
            return TauxIndemniteResponse(
                id=taux.id,
                type_collaborateur_id=taux.type_collaborateur_id,
                tauxDejeuner=taux.tauxDejeuner,
                tauxDinner=taux.tauxDinner,
                tauxAccouchement=taux.tauxAccouchement,
                created_at=taux.created_at,
                updated_at=taux.updated_at,
                type_collaborateur_nom=None
            )