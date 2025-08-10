import urllib.parse
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, declarative_base

encoded_password = urllib.parse.quote_plus("Aya@2025db")

#DATABASE_URL = (
    #f"mssql+pyodbc://onesql_admin:{encoded_password}"
    #f"@onee-sql-server.database.windows.net/ONEE-SuiviDeplacement"
    #f"?driver=ODBC+Driver+17+for+SQL+Server&Encrypt=yes&TrustServerCertificate=no"
#)
DATABASE_URL = "mysql+pymysql://root:@localhost/ONEE_SuiviDeplacements"


engine = create_engine(DATABASE_URL)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
