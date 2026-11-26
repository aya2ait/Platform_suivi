import os
import time
from sqlalchemy import create_engine, text
from sqlalchemy.orm import sessionmaker
from app.core.database import Base
# Import des modèles spécifiques depuis les modèles que vous avez fournis
from app.models.models import (
    TypeCollaborateur, Direction, BudgetMensuel, Utilisateur, 
    Directeur, TauxIndemnite, Collaborateur, Vehicule, Mission,
    Affectation, Trajet, Anomalie, Remboursement
)

def migrate_to_azure_sql():
    import urllib.parse
    
    # Encoder le mot de passe
    encoded_password = urllib.parse.quote_plus(os.environ["AZURE_SQL_PASSWORD"])
    
    # Configuration de connexion plus robuste
    DATABASE_URL = (
        f"mssql+pyodbc://{os.environ['AZURE_SQL_USER']}:{encoded_password}"
        f"@{os.environ['AZURE_SQL_SERVER']}/ONEE-SuiviDeplacement"  # Fixed database name
        f"?driver=ODBC+Driver+17+for+SQL+Server"
        f"&Encrypt=yes"
        f"&TrustServerCertificate=no"
        f"&Connection+Timeout=30"
        f"&CommandTimeout=120"
        f"&ConnectRetryCount=3"
        f"&ConnectRetryInterval=10"
    )
    
    try:
        print("🔗 Connexion à Azure SQL...")
        
        # Configuration de l'engine avec paramètres de robustesse
        engine = create_engine(
            DATABASE_URL,
            echo=False,  # Désactiver le debug pour éviter le spam
            pool_pre_ping=True,
            pool_recycle=300,
            pool_timeout=30,
            max_overflow=0,
            pool_size=1,  # Limiter le pool pour éviter les conflits
            connect_args={
                "timeout": 30,
                "autocommit": False
            }
        )
        
        # Test de connexion avec retry
        max_retries = 3
        for attempt in range(max_retries):
            try:
                print(f"Tentative de connexion {attempt + 1}/{max_retries}...")
                with engine.connect() as conn:
                    # Fixed SQL syntax - SQL Server doesn't require explicit alias
                    result = conn.execute(text("SELECT 1"))
                    test_result = result.fetchone()
                    if test_result:
                        print("✅ Connexion réussie!")
                        break
            except Exception as retry_error:
                print(f"❌ Tentative {attempt + 1} échouée: {retry_error}")
                if attempt < max_retries - 1:
                    print("⏳ Attente avant nouvelle tentative...")
                    time.sleep(5)
                else:
                    raise retry_error
        
        # Créer toutes les tables
        print("🏗️ Création des tables...")
        Base.metadata.create_all(bind=engine)
        print("✅ Tables créées avec succès!")
        
        # Vérifier les tables créées
        print("\n📋 Tables créées:")
        with engine.connect() as conn:
            result = conn.execute(text("""
                SELECT TABLE_NAME 
                FROM INFORMATION_SCHEMA.TABLES 
                WHERE TABLE_TYPE = 'BASE TABLE' AND TABLE_SCHEMA = 'dbo'
                ORDER BY TABLE_NAME
            """))
            tables = result.fetchall()
            for row in tables:
                print(f"  - {row[0]}")
        
        return engine
        
    except Exception as e:
        print(f"❌ Erreur lors de la migration: {e}")
        print("\n🔧 Solutions possibles:")
        print("1. Vérifier que le serveur Azure SQL est accessible")
        print("2. Vérifier les règles de pare-feu Azure")
        print("3. Vérifier les identifiants de connexion")
        print("4. Essayer avec une connexion VPN si nécessaire")
        raise

def test_connection_only():
    """Test de connexion simple pour diagnostiquer le problème"""
    import urllib.parse
    
    encoded_password = urllib.parse.quote_plus(os.environ["AZURE_SQL_PASSWORD"])
    
    # Version simplifiée de la chaîne de connexion
    simple_url = (
        f"mssql+pyodbc://{os.environ['AZURE_SQL_USER']}:{encoded_password}"
        f"@{os.environ['AZURE_SQL_SERVER']}/ONEE-SuiviDeplacement"  # Fixed database name
        f"?driver=ODBC+Driver+17+for+SQL+Server&Encrypt=yes"
    )
    
    try:
        print("🧪 Test de connexion simple...")
        engine = create_engine(simple_url, pool_pre_ping=True)
        
        with engine.connect() as conn:
            # Fixed SQL syntax - proper way to get current time in SQL Server
            result = conn.execute(text("SELECT GETDATE()"))
            current_time = result.fetchone()
            print(f"✅ Test réussi! Heure serveur: {current_time[0]}")
            return True
            
    except Exception as e:
        print(f"❌ Test de connexion échoué: {e}")
        return False

def check_firewall_and_network():
    """Vérifications réseau et pare-feu"""
    import socket
    
    print("🔍 Vérification de la connectivité réseau...")
    
    # Test de résolution DNS
    try:
        import socket
        server_ip = socket.gethostbyname(os.environ["AZURE_SQL_SERVER"])
        print(f"✅ DNS résolu: {server_ip}")
    except Exception as e:
        print(f"❌ Erreur DNS: {e}")
        return False
    
    # Test de connectivité sur le port 1433
    try:
        sock = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
        sock.settimeout(10)
        result = sock.connect_ex((os.environ["AZURE_SQL_SERVER"], 1433))
        sock.close()
        
        if result == 0:
            print("✅ Port 1433 accessible")
            return True
        else:
            print("❌ Port 1433 non accessible - vérifier le pare-feu")
            return False
    except Exception as e:
        print(f"❌ Test de port échoué: {e}")
        return False

def test_database_access():
    """Test d'accès à la base de données spécifique"""
    import urllib.parse
    
    encoded_password = urllib.parse.quote_plus(os.environ["AZURE_SQL_PASSWORD"])
    
    # Test avec master database d'abord
    master_url = (
        f"mssql+pyodbc://{os.environ['AZURE_SQL_USER']}:{encoded_password}"
        f"@{os.environ['AZURE_SQL_SERVER']}/master"
        f"?driver=ODBC+Driver+17+for+SQL+Server&Encrypt=yes"
    )
    
    try:
        print("🧪 Test d'accès à la base master...")
        engine = create_engine(master_url, pool_pre_ping=True)
        
        with engine.connect() as conn:
            result = conn.execute(text("SELECT name FROM sys.databases WHERE name = 'ONEE-SuiviDeplacement'"))
            db_exists = result.fetchone()
            
            if db_exists:
                print("✅ Base de données 'ONEE-SuiviDeplacement' trouvée")
                return True
            else:
                print("❌ Base de données 'ONEE-SuiviDeplacement' non trouvée")
                
                # Lister toutes les bases disponibles
                result = conn.execute(text("SELECT name FROM sys.databases"))
                databases = result.fetchall()
                print("📋 Bases de données disponibles:")
                for db in databases:
                    print(f"  - {db[0]}")
                return False
                
    except Exception as e:
        print(f"❌ Test d'accès à master échoué: {e}")
        return False

def seed_basic_data(engine):
    """Ajouter des données de base si nécessaire"""
    SessionLocal = sessionmaker(bind=engine)
    session = SessionLocal()
    
    try:
        print("🌱 Vérification et ajout des données de base...")
        
        # Créer des types de collaborateurs de base
        existing_types = session.query(TypeCollaborateur).count()
        if existing_types == 0:
            types_collab = [
                TypeCollaborateur(nom="Cadre"),
                TypeCollaborateur(nom="Collaborateur"), 
                TypeCollaborateur(nom="Execution")
            ]
            session.add_all(types_collab)
            session.commit()
            print("✅ Types de collaborateurs créés (3 types)")
        else:
            print(f"ℹ️  Types de collaborateurs déjà présents ({existing_types} types)")
        
        # Créer des taux d'indemnités de base pour chaque type
        existing_taux = session.query(TauxIndemnite).count()
        if existing_taux == 0:
            types = session.query(TypeCollaborateur).all()
            taux_defaults = {
                "Cadre": {"dejeuner": 50.00, "dinner": 75.00, "accouchement": 150.00},
                "Collaborateur": {"dejeuner": 40.00, "dinner": 60.00, "accouchement": 120.00},
                "Execution": {"dejeuner": 35.00, "dinner": 50.00, "accouchement": 100.00}
            }
            
            for type_collab in types:
                if type_collab.nom in taux_defaults:
                    taux = taux_defaults[type_collab.nom]
                    taux_indemnite = TauxIndemnite(
                        type_collaborateur_id=type_collab.id,
                        tauxDejeuner=taux["dejeuner"],
                        tauxDinner=taux["dinner"],
                        tauxAccouchement=taux["accouchement"]
                    )
                    session.add(taux_indemnite)
            
            session.commit()
            print(f"✅ Taux d'indemnités créés pour {len(types)} types")
        else:
            print(f"ℹ️  Taux d'indemnités déjà présents ({existing_taux} taux)")
        
    except Exception as e:
        session.rollback()
        print(f"❌ Erreur lors du seed: {e}")
        import traceback
        traceback.print_exc()
    finally:
        session.close()

def verify_migration(engine):
    """Vérifier que la migration s'est bien passée"""
    SessionLocal = sessionmaker(bind=engine)
    session = SessionLocal()
    
    try:
        print("\n🔍 Vérification des tables créées:")
        
        # Vérification des tables avec gestion d'erreur pour chaque table
        tables_to_check = [
            ("TypeCollaborateur", TypeCollaborateur),
            ("TauxIndemnite", TauxIndemnite),
            ("Direction", Direction),
            ("BudgetMensuel", BudgetMensuel),
            ("Utilisateur", Utilisateur),
            ("Directeur", Directeur),
            ("Collaborateur", Collaborateur),
            ("Vehicule", Vehicule),
            ("Mission", Mission),
            ("Affectation", Affectation),
            ("Trajet", Trajet),
            ("Anomalie", Anomalie),
            ("Remboursement", Remboursement)
        ]
        
        tables_ok = 0
        for table_name, model_class in tables_to_check:
            try:
                count = session.query(model_class).count()
                print(f"  ✅ {table_name}: {count} enregistrements")
                tables_ok += 1
            except Exception as table_error:
                print(f"  ❌ {table_name}: Erreur - {table_error}")
        
        print(f"\n📊 Résumé: {tables_ok}/{len(tables_to_check)} tables vérifiées avec succès")
        
        if tables_ok == len(tables_to_check):
            print("✅ Migration complètement vérifiée!")
        else:
            print("⚠️  Certaines tables ont des problèmes")
        
    except Exception as e:
        print(f"❌ Erreur générale lors de la vérification: {e}")
        import traceback
        traceback.print_exc()
    finally:
        session.close()

if __name__ == "__main__":
    print("🚀 Début de la migration vers Azure SQL")
    print("=" * 50)
    
    # Étape 1: Vérifications préliminaires
    print("\n1️⃣ Vérifications préliminaires...")
    if not check_firewall_and_network():
        print("❌ Problème de connectivité réseau détecté")
        print("\n🔧 Actions à effectuer:")
        print("- Vérifier les règles de pare-feu Azure SQL")
        print("- Ajouter votre IP publique aux règles autorisées")
        print("- Vérifier que le serveur Azure SQL est actif")
        exit(1)
    
    # Étape 1.5: Test d'accès à la base de données
    print("\n1️⃣.5️⃣ Test d'accès à la base de données...")
    if not test_database_access():
        print("❌ Problème d'accès à la base de données")
        print("\n🔧 Actions possibles:")
        print("- Vérifier que la base 'ONEE-SuiviDeplacement' existe")
        print("- Créer la base si elle n'existe pas")
        print("- Vérifier les permissions de l'utilisateur")
    
    # Étape 2: Test de connexion simple
    print("\n2️⃣ Test de connexion...")
    if not test_connection_only():
        print("❌ Impossible de se connecter à Azure SQL")
        exit(1)
    
    # Étape 3: Migration complète
    print("\n3️⃣ Migration des tables...")
    try:
        engine = migrate_to_azure_sql()
        
        # Étape 4: Données de base (optionnel)
        print("\n4️⃣ Ajout des données de base...")
        seed_basic_data(engine)
        
        # Étape 5: Vérification
        print("\n5️⃣ Vérification finale...")
        verify_migration(engine)
        
        print("\n🎉 Migration terminée avec succès!")
        print("\n📝 Prochaines étapes:")
        print("  1. Mettre à jour la chaîne de connexion dans votre application")
        print("  2. Tester votre application avec la nouvelle base")
        print("  3. Configurer les sauvegardes automatiques sur Azure")
        
    except Exception as e:
        print(f"\n❌ Échec de la migration: {e}")
        print("\n🆘 Support supplémentaire:")
        print("- Vérifier les logs Azure SQL dans le portail Azure")
        print("- Contacter le support Azure si le problème persiste")
        print("- Essayer depuis un autre réseau/connexion")