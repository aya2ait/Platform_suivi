# app/api/routes/vehicules.py
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session, joinedload
from sqlalchemy import and_, or_
from pydantic import BaseModel, Field
from datetime import datetime

from app.core.database import get_db
from app.core.auth_dependencies import get_current_directeur
from app.models.models import Vehicule, Mission, Directeur

# ====================================================================
# SCHEMAS PYDANTIC
# ====================================================================

class VehiculeBase(BaseModel):
    immatriculation: str = Field(..., min_length=1, max_length=20, description="Numéro d'immatriculation")
    marque: str = Field(..., min_length=1, max_length=50, description="Marque du véhicule")
    modele: Optional[str] = Field(None, max_length=50, description="Modèle du véhicule")

class VehiculeCreate(VehiculeBase):
    pass

class VehiculeUpdate(BaseModel):
    immatriculation: Optional[str] = Field(None, min_length=1, max_length=20)
    marque: Optional[str] = Field(None, min_length=1, max_length=50)
    modele: Optional[str] = Field(None, max_length=50)

class VehiculeResponse(VehiculeBase):
    id: int
    created_at: datetime
    updated_at: datetime
    # Informations sur l'utilisation
    missions_count: Optional[int] = None
    missions_actives_count: Optional[int] = None
    derniere_mission: Optional[datetime] = None

    class Config:
        from_attributes = True

class VehiculeListResponse(BaseModel):
    vehicules: List[VehiculeResponse]
    total: int
    page: int
    per_page: int
    total_pages: int

# ====================================================================
# ROUTER CONFIGURATION
# ====================================================================

router = APIRouter(
    prefix="/vehicules",
    tags=["Véhicules"],
    dependencies=[Depends(get_current_directeur)]
)

# ====================================================================
# ENDPOINTS CRUD
# ====================================================================

@router.post("/", response_model=VehiculeResponse, status_code=status.HTTP_201_CREATED)
async def create_vehicule(
    vehicule_data: VehiculeCreate,
    db: Session = Depends(get_db),
    current_directeur: Directeur = Depends(get_current_directeur)
):
    """
    Créer un nouveau véhicule
    """
    # Vérifier si l'immatriculation existe déjà
    existing_vehicule = db.query(Vehicule).filter(
        Vehicule.immatriculation == vehicule_data.immatriculation
    ).first()
    
    if existing_vehicule:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Un véhicule avec l'immatriculation '{vehicule_data.immatriculation}' existe déjà"
        )
    
    # Créer le nouveau véhicule
    new_vehicule = Vehicule(**vehicule_data.dict())
    
    try:
        db.add(new_vehicule)
        db.commit()
        db.refresh(new_vehicule)
        
        # Préparer la réponse
        response_data = VehiculeResponse.from_orm(new_vehicule)
        response_data.missions_count = 0
        response_data.missions_actives_count = 0
        
        return response_data
        
    except Exception as e:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Erreur lors de la création du véhicule"
        )

@router.get("/", response_model=VehiculeListResponse)
async def list_vehicules(
    page: int = Query(1, ge=1, description="Numéro de page"),
    per_page: int = Query(20, ge=1, le=100, description="Nombre d'éléments par page"),
    search: Optional[str] = Query(None, description="Recherche par immatriculation, marque ou modèle"),
    db: Session = Depends(get_db),
    current_directeur: Directeur = Depends(get_current_directeur)
):
    """
    Lister tous les véhicules avec pagination et recherche
    """
    # Base query
    query = db.query(Vehicule)
    
    # Filtrage par recherche
    if search:
        search_filter = or_(
            Vehicule.immatriculation.ilike(f"%{search}%"),
            Vehicule.marque.ilike(f"%{search}%"),
            Vehicule.modele.ilike(f"%{search}%")
        )
        query = query.filter(search_filter)
    
    # Compter le total
    total = query.count()
    
    # Pagination
    offset = (page - 1) * per_page
    vehicules = query.offset(offset).limit(per_page).all()
    
    # Enrichir avec les statistiques
    vehicules_response = []
    for vehicule in vehicules:
        # Compter les missions
        missions_count = db.query(Mission).filter(Mission.vehicule_id == vehicule.id).count()
        missions_actives_count = db.query(Mission).filter(
            and_(
                Mission.vehicule_id == vehicule.id,
                Mission.statut.in_(["CREEE", "EN_COURS"])
            )
        ).count()
        
        # Dernière mission
        last_mission = db.query(Mission).filter(
            Mission.vehicule_id == vehicule.id
        ).order_by(Mission.created_at.desc()).first()
        
        vehicule_data = VehiculeResponse.from_orm(vehicule)
        vehicule_data.missions_count = missions_count
        vehicule_data.missions_actives_count = missions_actives_count
        vehicule_data.derniere_mission = last_mission.dateDebut if last_mission else None
        
        vehicules_response.append(vehicule_data)
    
    return VehiculeListResponse(
        vehicules=vehicules_response,
        total=total,
        page=page,
        per_page=per_page,
        total_pages=(total + per_page - 1) // per_page
    )

@router.get("/{vehicule_id}", response_model=VehiculeResponse)
async def get_vehicule(
    vehicule_id: int,
    db: Session = Depends(get_db),
    current_directeur: Directeur = Depends(get_current_directeur)
):
    """
    Obtenir les détails d'un véhicule spécifique
    """
    vehicule = db.query(Vehicule).filter(Vehicule.id == vehicule_id).first()
    
    if not vehicule:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Véhicule non trouvé"
        )
    
    # Enrichir avec les statistiques
    missions_count = db.query(Mission).filter(Mission.vehicule_id == vehicule.id).count()
    missions_actives_count = db.query(Mission).filter(
        and_(
            Mission.vehicule_id == vehicule.id,
            Mission.statut.in_(["CREEE", "EN_COURS"])
        )
    ).count()
    
    # Dernière mission
    last_mission = db.query(Mission).filter(
        Mission.vehicule_id == vehicule.id
    ).order_by(Mission.created_at.desc()).first()
    
    vehicule_data = VehiculeResponse.from_orm(vehicule)
    vehicule_data.missions_count = missions_count
    vehicule_data.missions_actives_count = missions_actives_count
    vehicule_data.derniere_mission = last_mission.dateDebut if last_mission else None
    
    return vehicule_data

@router.put("/{vehicule_id}", response_model=VehiculeResponse)
async def update_vehicule(
    vehicule_id: int,
    vehicule_data: VehiculeUpdate,
    db: Session = Depends(get_db),
    current_directeur: Directeur = Depends(get_current_directeur)
):
    """
    Mettre à jour un véhicule
    """
    vehicule = db.query(Vehicule).filter(Vehicule.id == vehicule_id).first()
    
    if not vehicule:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Véhicule non trouvé"
        )
    
    # Vérifier les missions actives avant modification
    missions_actives = db.query(Mission).filter(
        and_(
            Mission.vehicule_id == vehicule.id,
            Mission.statut.in_(["CREEE", "EN_COURS"])
        )
    ).count()
    
    if missions_actives > 0 and vehicule_data.immatriculation and vehicule_data.immatriculation != vehicule.immatriculation:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Impossible de modifier l'immatriculation : le véhicule a des missions actives"
        )
    
    # Vérifier l'unicité de l'immatriculation si modifiée
    if vehicule_data.immatriculation and vehicule_data.immatriculation != vehicule.immatriculation:
        existing_vehicule = db.query(Vehicule).filter(
            and_(
                Vehicule.immatriculation == vehicule_data.immatriculation,
                Vehicule.id != vehicule_id
            )
        ).first()
        
        if existing_vehicule:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Un autre véhicule avec l'immatriculation '{vehicule_data.immatriculation}' existe déjà"
            )
    
    # Mettre à jour les champs modifiés
    update_data = vehicule_data.dict(exclude_unset=True)
    for field, value in update_data.items():
        setattr(vehicule, field, value)
    
    try:
        db.commit()
        db.refresh(vehicule)
        
        # Enrichir avec les statistiques
        missions_count = db.query(Mission).filter(Mission.vehicule_id == vehicule.id).count()
        missions_actives_count = db.query(Mission).filter(
            and_(
                Mission.vehicule_id == vehicule.id,
                Mission.statut.in_(["CREEE", "EN_COURS"])
            )
        ).count()
        
        last_mission = db.query(Mission).filter(
            Mission.vehicule_id == vehicule.id
        ).order_by(Mission.created_at.desc()).first()
        
        vehicule_data_response = VehiculeResponse.from_orm(vehicule)
        vehicule_data_response.missions_count = missions_count
        vehicule_data_response.missions_actives_count = missions_actives_count
        vehicule_data_response.derniere_mission = last_mission.dateDebut if last_mission else None
        
        return vehicule_data_response
        
    except Exception as e:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Erreur lors de la mise à jour du véhicule"
        )

@router.delete("/{vehicule_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_vehicule(
    vehicule_id: int,
    db: Session = Depends(get_db),
    current_directeur: Directeur = Depends(get_current_directeur)
):
    """
    Supprimer un véhicule
    """
    vehicule = db.query(Vehicule).filter(Vehicule.id == vehicule_id).first()
    
    if not vehicule:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Véhicule non trouvé"
        )
    
    # Vérifier s'il y a des missions associées
    missions_count = db.query(Mission).filter(Mission.vehicule_id == vehicule.id).count()
    
    if missions_count > 0:
        # Vérifier s'il y a des missions actives
        missions_actives = db.query(Mission).filter(
            and_(
                Mission.vehicule_id == vehicule.id,
                Mission.statut.in_(["CREEE", "EN_COURS"])
            )
        ).count()
        
        if missions_actives > 0:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Impossible de supprimer le véhicule : il a des missions actives"
            )
        
        # Si pas de missions actives mais des missions terminées, détacher le véhicule
        db.query(Mission).filter(Mission.vehicule_id == vehicule.id).update({
            Mission.vehicule_id: None
        })
    
    try:
        db.delete(vehicule)
        db.commit()
        
    except Exception as e:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Erreur lors de la suppression du véhicule"
        )

@router.get("/{vehicule_id}/missions")
async def get_vehicule_missions(
    vehicule_id: int,
    page: int = Query(1, ge=1, description="Numéro de page"),
    per_page: int = Query(10, ge=1, le=50, description="Nombre d'éléments par page"),
    statut: Optional[str] = Query(None, description="Filtrer par statut"),
    db: Session = Depends(get_db),
    current_directeur: Directeur = Depends(get_current_directeur)
):
    """
    Obtenir les missions d'un véhicule
    """
    vehicule = db.query(Vehicule).filter(Vehicule.id == vehicule_id).first()
    
    if not vehicule:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Véhicule non trouvé"
        )
    
    # Query des missions
    query = db.query(Mission).filter(Mission.vehicule_id == vehicule_id)
    
    if statut:
        query = query.filter(Mission.statut == statut)
    
    # Compter le total
    total = query.count()
    
    # Pagination
    offset = (page - 1) * per_page
    missions = query.order_by(Mission.dateDebut.desc()).offset(offset).limit(per_page).all()
    
    # Formatage simple des missions
    missions_data = []
    for mission in missions:
        missions_data.append({
            "id": mission.id,
            "objet": mission.objet,
            "dateDebut": mission.dateDebut,
            "dateFin": mission.dateFin,
            "statut": mission.statut,
            "moyenTransport": mission.moyenTransport
        })
    
    return {
        "vehicule": {
            "id": vehicule.id,
            "immatriculation": vehicule.immatriculation,
            "marque": vehicule.marque,
            "modele": vehicule.modele
        },
        "missions": missions_data,
        "total": total,
        "page": page,
        "per_page": per_page,
        "total_pages": (total + per_page - 1) // per_page
    }

@router.get("/disponibles/", response_model=List[VehiculeResponse])
async def get_vehicules_disponibles(
    date_debut: Optional[datetime] = Query(None, description="Date de début de mission"),
    date_fin: Optional[datetime] = Query(None, description="Date de fin de mission"),
    db: Session = Depends(get_db),
    current_directeur: Directeur = Depends(get_current_directeur)
):
    """
    Obtenir la liste des véhicules disponibles pour une période donnée
    """
    # Base query
    query = db.query(Vehicule)
    
    # Si des dates sont fournies, exclure les véhicules avec des missions qui se chevauchent
    if date_debut and date_fin:
        # Sous-requête pour les véhicules occupés
        vehicules_occupes = db.query(Mission.vehicule_id).filter(
            and_(
                Mission.vehicule_id.isnot(None),
                Mission.statut.in_(["CREEE", "EN_COURS"]),
                or_(
                    and_(Mission.dateDebut <= date_debut, Mission.dateFin >= date_debut),
                    and_(Mission.dateDebut <= date_fin, Mission.dateFin >= date_fin),
                    and_(Mission.dateDebut >= date_debut, Mission.dateFin <= date_fin)
                )
            )
        ).subquery()
        
        query = query.filter(~Vehicule.id.in_(vehicules_occupes))
    
    vehicules = query.all()
    
    # Conversion simple
    vehicules_response = []
    for vehicule in vehicules:
        vehicule_data = VehiculeResponse.from_orm(vehicule)
        vehicule_data.missions_count = 0  # Simplifié pour la liste des disponibles
        vehicule_data.missions_actives_count = 0
        vehicules_response.append(vehicule_data)
    
    return vehicules_response