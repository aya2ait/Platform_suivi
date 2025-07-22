# app/core/exceptions.py
"""
Exceptions personnalisées pour l'application
"""

class BaseAppException(Exception):
    """Exception de base pour l'application"""
    
    def __init__(self, message: str = "Une erreur s'est produite"):
        self.message = message
        super().__init__(self.message)

class ValidationError(BaseAppException):
    """Exception pour les erreurs de validation"""
    
    def __init__(self, message: str = "Erreur de validation"):
        super().__init__(message)

class NotFoundError(BaseAppException):
    """Exception pour les ressources non trouvées"""
    
    def __init__(self, message: str = "Ressource non trouvée"):
        super().__init__(message)

class UnauthorizedError(BaseAppException):
    """Exception pour les erreurs d'autorisation"""
    
    def __init__(self, message: str = "Non autorisé"):
        super().__init__(message)

class BusinessRuleError(BaseAppException):
    """Exception pour les violations de règles métier"""
    
    def __init__(self, message: str = "Violation de règle métier"):
        super().__init__(message)

class DuplicateError(BaseAppException):
    """Exception pour les doublons"""
    
    def __init__(self, message: str = "Ressource déjà existante"):
        super().__init__(message)

class BusinessException(Exception):
    """Exception personnalisée pour les erreurs métier"""
    pass