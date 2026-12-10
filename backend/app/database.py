from sqlalchemy import create_engine, Column, Integer, String, Float, DateTime
from sqlalchemy.orm import declarative_base, sessionmaker
from datetime import datetime
import os

# Ensure data directory exists
os.makedirs("data", exist_ok=True)
DATABASE_URL = "sqlite:///./data/dispatch.db"

engine = create_engine(DATABASE_URL, connect_args={"check_same_thread": False})
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()

class Ambulance(Base):
    __tablename__ = "ambulances"

    id = Column(Integer, primary_key=True, index=True)
    callsign = Column(String, unique=True, index=True)      # e.g., "AMB-101"
    driver_name = Column(String)
    sector = Column(String)                                 # e.g., "F-6", "F-7", "G-6", "G-7"
    lat = Column(Float)
    lng = Column(Float)
    status = Column(String, default="Available")            # Available, Busy, Unavailable
    assigned_emergency_id = Column(Integer, nullable=True)

class Emergency(Base):
    __tablename__ = "emergencies"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String)                                  # e.g., "Cardiac Arrest", "Road Accident"
    sector = Column(String)
    lat = Column(Float)
    lng = Column(Float)
    severity = Column(Integer)                              # 1 = Low, 2 = Medium, 3 = High, 4 = Critical
    status = Column(String, default="Pending")              # Pending, Dispatched, Completed
    created_at = Column(DateTime, default=datetime.utcnow)
    assigned_ambulance_id = Column(Integer, nullable=True)

class DispatchLog(Base):
    __tablename__ = "dispatch_logs"

    id = Column(Integer, primary_key=True, index=True)
    emergency_id = Column(Integer)
    ambulance_callsign = Column(String)
    distance_meters = Column(Float)
    dijkstra_time_ms = Column(Float)
    astar_time_ms = Column(Float)
    dijkstra_nodes_visited = Column(Integer)
    astar_nodes_visited = Column(Integer)
    timestamp = Column(DateTime, default=datetime.utcnow)

def init_db():
    Base.metadata.create_all(bind=engine)

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()