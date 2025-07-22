# app/routers/type_collaborateur_router.py
from typing import List, Optional, Annotated
from fastapi import APIRouter, Depends, HTTPException, status, Query, Path
from sqlalchemy.orm import Session
import math

from app.core.database import get_db
from app.core.auth_dependencies import get_current_directeur, can_create_mission, can_update_mission
from app.models.models import Directeur, TypeCollaborateur
from app.schemas.type_collaborateur_schemas import (
    TypeCollaborateurCreate,
    TypeCollaborateurUpdate,
    TypeCollaborateurResponse,
    TypeCollaborateurList,
    TypeCollaborateurStats,
    ErrorResponse
)
from app.services.type_collaborateur_service import TypeCollaborateurService

router = APIRouter(
    prefix="/types-collaborateurs",
    tags=["Types de Collaborateurs"],
    responses={404: {"model": ErrorResponse}}
)

@router.post(
    "/",
    response_model=TypeCollaborateurResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Créer un nouveau type de collaborateur",
    description="Créer un nouveau type de collaborateur. Seuls les directeurs peuvent effectuer cette action."
)
async def create_type_collaborateur(
    type_data: TypeCollaborateurCreate,
    db: Annotated[Session, Depends(get_db)],
    current_directeur: Annotated[Directeur, Depends(get_current_directeur)]
):
    """
    Créer un nouveau type de collaborateur.
    
    - **nom**: Nom du type de collaborateur (unique, obligatoire)
    
    Le nom sera automatiquement converti en majuscules pour assurer la cohérence.
    """
    try:
        db_type = TypeCollaborateurService.create_type_collaborateur(db, type_data)
        return TypeCollaborateurResponse.from_orm(db_type)
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Erreur lors de la création: {str(e)}"
        )

@router.get(
    "/",
    response_model=TypeCollaborateurList,
    summary="Lister les types de collaborateurs",
    description="Obtenir la liste paginée des types de collaborateurs avec possibilité de recherche."
)
async def get_types_collaborateurs(
    db: Annotated[Session, Depends(get_db)],
    current_directeur: Annotated[Directeur, Depends(get_current_directeur)],
    page: Annotated[int, Query(ge=1, description="Numéro de page")] = 1,
    size: Annotated[int, Query(ge=1, le=100, description="Taille de page")] = 10,
    search: Annotated[Optional[str], Query(description="Recherche par nom")] = None,
    include_stats: Annotated[bool, Query(description="Inclure le nombre de collaborateurs")] = False
):
    """
    Obtenir la liste des types de collaborateurs avec pagination.
    
    - **page**: Numéro de page (commence à 1)
    - **size**: Nombre d'éléments par page (max 100)
    - **search**: Terme de recherche (optionnel)
    - **include_stats**: Inclure le nombre de collaborateurs par type
    """
    skip = (page - 1) * size
    
    types_list, total = TypeCollaborateurService.get_types_collaborateurs(
        db=db,
        skip=skip,
        limit=size,
        search=search,
        include_stats=include_stats
    )
    
    total_pages = math.ceil(total / size) if total > 0 else 1
    
    return TypeCollaborateurList(
        items=[TypeCollaborateurResponse.from_orm(t) for t in types_list],
        total=total,
        page=page,
        size=size,
        total_pages=total_pages
    )

@router.get(
    "/search",
    response_model=List[TypeCollaborateurResponse],
    summary="Rechercher des types de collaborateurs",
    description="Recherche rapide pour autocomplétion."
)
async def search_types_collaborateurs(
    db: Annotated[Session, Depends(get_db)],
    current_directeur: Annotated[Directeur, Depends(get_current_directeur)],
    q: Annotated[str, Query(min_length=1, description="Terme de recherche")] = "",
    limit: Annotated[int, Query(ge=1, le=20, description="Nombre max de résultats")] = 10
):
    """
    Recherche rapide de types de collaborateurs pour autocomplétion.
    
    - **q**: Terme de recherche (minimum 1 caractère)
    - **limit**: Nombre maximum de résultats (max 20)
    """
    types_list = TypeCollaborateurService.search_types_collaborateurs(
        db=db,
        query=q,
        limit=limit
    )
    
    return [TypeCollaborateurResponse.from_orm(t) for t in types_list]

@router.get(
    "/stats",
    response_model=TypeCollaborateurStats,
    summary="Statistiques des types de collaborateurs",
    description="Obtenir les statistiques globales des types de collaborateurs."
)
async def get_types_collaborateurs_stats(
    db: Annotated[Session, Depends(get_db)],
    current_directeur: Annotated[Directeur, Depends(get_current_directeur)]
):
    """
    Obtenir les statistiques des types de collaborateurs.
    
    Retourne:
    - Nombre total de types
    - Nombre de types avec/sans collaborateurs
    - Type le plus utilisé
    - Nombre maximum de collaborateurs par type
    """
    return TypeCollaborateurService.get_type_collaborateur_stats(db)

@router.get(
    "/{type_id}",
    response_model=TypeCollaborateurResponse,
    summary="Obtenir un type de collaborateur",
    description="Obtenir les détails d'un type de collaborateur par son ID."
)
async def get_type_collaborateur(
    type_id: Annotated[int, Path(ge=1, description="ID du type de collaborateur")],
    db: Annotated[Session, Depends(get_db)],
    current_directeur: Annotated[Directeur, Depends(get_current_directeur)],
    include_stats: Annotated[bool, Query(description="Inclure le nombre de collaborateurs")] = False
):
    """
    Obtenir un type de collaborateur par son ID.
    
    - **type_id**: ID du type de collaborateur
    - **include_stats**: Inclure le nombre de collaborateurs de ce type
    """
    db_type = TypeCollaborateurService.get_type_collaborateur_by_id(db, type_id)
    
    if not db_type:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Type de collaborateur avec l'ID {type_id} non trouvé"
        )
    
    # Ajouter les stats si demandées
    if include_stats:
        db_type.nombre_collaborateurs = db.query(
            db.query(TypeCollaborateur).join(
                TypeCollaborateur.collaborateurs
            ).filter(TypeCollaborateur.id == type_id)
        ).count()
    
    return TypeCollaborateurResponse.from_orm(db_type)

@router.put(
    "/{type_id}",
    response_model=TypeCollaborateurResponse,
    summary="Modifier un type de collaborateur",
    description="Modifier les informations d'un type de collaborateur existant."
)
async def update_type_collaborateur(
    type_id: Annotated[int, Path(ge=1, description="ID du type de collaborateur")],
    type_update: TypeCollaborateurUpdate,
    db: Annotated[Session, Depends(get_db)],
    current_directeur: Annotated[Directeur, Depends(get_current_directeur)]
):
    """
    Modifier un type de collaborateur.
    
    - **type_id**: ID du type de collaborateur à modifier
    - **nom**: Nouveau nom du type (optionnel)
    
    Le nom sera automatiquement converti en majuscules pour assurer la cohérence.
    """
    db_type = TypeCollaborateurService.update_type_collaborateur(
        db=db,
        type_id=type_id,
        type_update=type_update
    )
    
    if not db_type:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Type de collaborateur avec l'ID {type_id} non trouvé"
        )
    
    return TypeCollaborateurResponse.from_orm(db_type)

@router.delete(
    "/{type_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Supprimer un type de collaborateur",
    description="Supprimer un type de collaborateur. Attention aux contraintes de clés étrangères."
)
async def delete_type_collaborateur(
    type_id: Annotated[int, Path(ge=1, description="ID du type de collaborateur")],
    db: Annotated[Session, Depends(get_db)],
    current_directeur: Annotated[Directeur, Depends(get_current_directeur)],
    force: Annotated[bool, Query(description="Forcer la suppression même s'il y a des collaborateurs associés")] = False
):
    """
    Supprimer un type de collaborateur.
    
    - **type_id**: ID du type de collaborateur à supprimer
    - **force**: Forcer la suppression même s'il y a des collaborateurs associés
    
    ⚠️ **Attention**: La suppression forcée peut affecter l'intégrité des données.
    """
    success = TypeCollaborateurService.delete_type_collaborateur(
        db=db,
        type_id=type_id,
        force=force
    )
    
    if not success:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Type de collaborateur avec l'ID {type_id} non trouvé"
        )

# Routes supplémentaires pour les opérations en lot

@router.post(
    "/bulk",
    response_model=List[TypeCollaborateurResponse],
    status_code=status.HTTP_201_CREATED,
    summary="Créer plusieurs types de collaborateurs",
    description="Créer plusieurs types de collaborateurs en une seule opération."
)
async def bulk_create_types_collaborateurs(
    types_data: List[TypeCollaborateurCreate],
    db: Annotated[Session, Depends(get_db)],
    current_directeur: Annotated[Directeur, Depends(get_current_directeur)]
):
    """
    Créer plusieurs types de collaborateurs en lot.
    
    - **types_data**: Liste des types à créer
    
    Si une erreur survient sur l'un des éléments, toute l'opération est annulée.
    """
    if not types_data:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="La liste des types ne peut pas être vide"
        )
    
    if len(types_data) > 50:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Nombre maximum de types par lot: 50"
        )
    
    created_types = TypeCollaborateurService.bulk_create_types_collaborateurs(
        db=db,
        types_data=types_data
    )
    
    return [TypeCollaborateurResponse.from_orm(t) for t in created_types]

# Route pour exporter les types de collaborateurs
@router.get(
    "/export/csv",
    summary="Exporter les types de collaborateurs en CSV",
    description="Exporter la liste des types de collaborateurs au format CSV."
)
async def export_types_collaborateurs_csv(
    db: Annotated[Session, Depends(get_db)],
    current_directeur: Annotated[Directeur, Depends(get_current_directeur)],
    include_stats: Annotated[bool, Query(description="Inclure les statistiques")] = True
):
    """
    Exporter les types de collaborateurs au format CSV.
    
    - **include_stats**: Inclure le nombre de collaborateurs par type
    """
    from fastapi.responses import Response
    import csv
    from io import StringIO
    
    types_list, _ = TypeCollaborateurService.get_types_collaborateurs(
        db=db,
        skip=0,
        limit=1000,  # Export limité à 1000 éléments
        include_stats=include_stats
    )
    
    # Créer le CSV
    output = StringIO()
    writer = csv.writer(output)
    
    # En-têtes
    headers = ['ID', 'Nom', 'Date de création', 'Date de modification']
    if include_stats:
        headers.append('Nombre de collaborateurs')
    writer.writerow(headers)
    
    # Données
    for type_collab in types_list:
        row = [
            type_collab.id,
            type_collab.nom,
            type_collab.created_at.strftime('%Y-%m-%d %H:%M:%S'),
            type_collab.updated_at.strftime('%Y-%m-%d %H:%M:%S')
        ]
        if include_stats:
            row.append(getattr(type_collab, 'nombre_collaborateurs', 0))
        writer.writerow(row)
    
    # Préparer la réponse
    response_content = output.getvalue()
    output.close()
    
    return Response(
        content=response_content,
        media_type="text/csv",
        headers={
            "Content-Disposition": "attachment; filename=types_collaborateurs.csv"
        }
    )