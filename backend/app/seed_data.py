from sqlalchemy.orm import Session
from .database import Ambulance, Emergency

def seed_initial_data(db: Session):
    # Only seed if database is empty
    if db.query(Ambulance).count() == 0:
        ambulances = [
            Ambulance(
                callsign="AMB-101",
                driver_name="Tariq Mahmood",
                sector="F-6",
                lat=33.7294,
                lng=73.0762,
                status="Available"
            ),
            Ambulance(
                callsign="AMB-102",
                driver_name="Bilal Ahmed",
                sector="F-7",
                lat=33.7215,
                lng=73.0575,
                status="Available"
            ),
            Ambulance(
                callsign="AMB-103",
                driver_name="Kamran Khan",
                sector="G-6",
                lat=33.7138,
                lng=73.0858,
                status="Available"
            ),
            Ambulance(
                callsign="AMB-104",
                driver_name="Usman Ali",
                sector="G-7",
                lat=33.7042,
                lng=73.0685,
                status="Available"
            ),
            Ambulance(
                callsign="AMB-105",
                driver_name="Zeeshan Raza",
                sector="F-7",
                lat=33.7160,
                lng=73.0510,
                status="Unavailable"
            ),
        ]
        db.add_all(ambulances)

    if db.query(Emergency).count() == 0:
        emergencies = [
            Emergency(
                title="Minor Fall Injury",
                sector="G-6",
                lat=33.7155,
                lng=73.0910,
                severity=2,  # Medium
                status="Pending"
            ),
            Emergency(
                title="Multi-Vehicle Collision",
                sector="F-7",
                lat=33.7192,
                lng=73.0635,
                severity=4,  # Critical
                status="Pending"
            ),
            Emergency(
                title="Acute Chest Pain",
                sector="F-6",
                lat=33.7320,
                lng=73.0815,
                severity=3,  # High
                status="Pending"
            ),
        ]
        db.add_all(emergencies)

    db.commit()