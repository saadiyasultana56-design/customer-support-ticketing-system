from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker,declarative_base

Database_URL="sqlite:///../database.db"
#SQLITE database location

#create database engine
engine=create_engine(Database_URL,connect_args={"check_same_thread":False}) 

#create database session
SessionLocal=sessionmaker(autocommit=False,autoflush=False,bind=engine)

#create base class for sqlalchemy model
Base=declarative_base()

#database dependency
def get_db():
    db=SessionLocal()
    try:
        yield db
    finally:
        db.close()    

