# app/services/budget_service.py
from sqlalchemy.orm import Session
from sqlalchemy import and_, func
from typing import List, Optional, Tuple
from decimal import Decimal
from app.models.models import BudgetMensuel, Direction
from app.schemas.budget_admin import (
    BudgetMensuelCreate, 
    BudgetMensuelUpdate, 
    BudgetMensuelResponse,
    BudgetStatsResponse
)
from fastapi import HTTPException, status

class BudgetService:
    
    @staticmethod
    def create_budget(db: Session, budget_data: BudgetMensuelCreate) -> BudgetMensuel:
        """Créer un nouveau budget mensuel"""
        
        # Vérifier que la direction existe
        direction = db.query(Direction).filter(Direction.id == budget_data.direction_id).first()
        if not direction:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Direction non trouvée"
            )
        
        # Vérifier qu'un budget n'existe pas déjà pour cette direction/mois/année
        existing_budget = db.query(BudgetMensuel).filter(
            and_(
                BudgetMensuel.direction_id == budget_data.direction_id,
                BudgetMensuel.mois == budget_data.mois,
                BudgetMensuel.annee == budget_data.annee
            )
        ).first()
        
        if existing_budget:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Un budget existe déjà pour {direction.nom} - {budget_data.mois}/{budget_data.annee}"
            )
        
        # Créer le budget
        db_budget = BudgetMensuel(**budget_data.model_dump())
        db.add(db_budget)
        db.commit()
        db.refresh(db_budget)
        
        return db_budget
    
    @staticmethod
    def get_budgets_paginated(
        db: Session, 
        page: int = 1, 
        per_page: int = 20,
        direction_id: Optional[int] = None,
        mois: Optional[int] = None,
        annee: Optional[int] = None
    ) -> Tuple[List[BudgetMensuel], int]:
        """Récupérer les budgets avec pagination et filtres"""
        
        query = db.query(BudgetMensuel).join(Direction)
        
        # Appliquer les filtres
        if direction_id:
            query = query.filter(BudgetMensuel.direction_id == direction_id)
        if mois:
            query = query.filter(BudgetMensuel.mois == mois)
        if annee:
            query = query.filter(BudgetMensuel.annee == annee)
        
        # Compter le total
        total = query.count()
        
        # Pagination
        offset = (page - 1) * per_page
        budgets = query.order_by(
            BudgetMensuel.annee.desc(), 
            BudgetMensuel.mois.desc(),
            Direction.nom
        ).offset(offset).limit(per_page).all()
        
        return budgets, total
    
    @staticmethod
    def get_budget_by_id(db: Session, budget_id: int) -> Optional[BudgetMensuel]:
        """Récupérer un budget par ID"""
        return db.query(BudgetMensuel).filter(BudgetMensuel.id == budget_id).first()
    
    @staticmethod
    def update_budget(db: Session, budget_id: int, budget_update: BudgetMensuelUpdate) -> BudgetMensuel:
        """Mettre à jour un budget"""
        budget = BudgetService.get_budget_by_id(db, budget_id)
        if not budget:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Budget non trouvé"
            )
        
        # Mettre à jour les champs modifiés
        update_data = budget_update.model_dump(exclude_unset=True)
        for key, value in update_data.items():
            setattr(budget, key, value)
        
        db.commit()
        db.refresh(budget)
        return budget
    
    @staticmethod
    def delete_budget(db: Session, budget_id: int) -> bool:
        """Supprimer un budget"""
        budget = BudgetService.get_budget_by_id(db, budget_id)
        if not budget:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Budget non trouvé"
            )
        
        db.delete(budget)
        db.commit()
        return True
    
    @staticmethod
    def get_budget_stats(db: Session, annee: Optional[int] = None) -> BudgetStatsResponse:
        """Obtenir les statistiques globales des budgets"""
        query = db.query(
            func.sum(BudgetMensuel.montantAlloue).label('total_alloue'),
            func.sum(BudgetMensuel.montantConsomme).label('total_consomme'),
            func.count(func.distinct(BudgetMensuel.direction_id)).label('nombre_directions')
        )
        
        if annee:
            query = query.filter(BudgetMensuel.annee == annee)
        
        result = query.first()
        
        total_alloue = result.total_alloue or Decimal('0.00')
        total_consomme = result.total_consomme or Decimal('0.00')
        total_disponible = total_alloue - total_consomme
        pourcentage_global = (
            float(total_consomme / total_alloue * 100) 
            if total_alloue > 0 else 0.0
        )
        
        return BudgetStatsResponse(
            total_alloue=total_alloue,
            total_consomme=total_consomme,
            total_disponible=total_disponible,
            pourcentage_global=round(pourcentage_global, 2),
            nombre_directions=result.nombre_directions or 0
        )
    
    @staticmethod
    def format_budget_response(budget: BudgetMensuel) -> BudgetMensuelResponse:
        """Formater la réponse budget avec calculs"""
        montant_disponible = budget.montantAlloue - budget.montantConsomme
        pourcentage_consomme = (
            float(budget.montantConsomme / budget.montantAlloue * 100)
            if budget.montantAlloue > 0 else 0.0
        )
        
        return BudgetMensuelResponse(
            id=budget.id,
            direction_id=budget.direction_id,
            mois=budget.mois,
            annee=budget.annee,
            montantAlloue=budget.montantAlloue,
            montantConsomme=budget.montantConsomme,
            montantDisponible=montant_disponible,
            pourcentageConsomme=round(pourcentage_consomme, 2),
            created_at=budget.created_at,
            updated_at=budget.updated_at,
            direction_nom=budget.direction_rel.nom
        )