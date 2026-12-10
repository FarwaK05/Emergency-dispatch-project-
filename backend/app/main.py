from fastapi import FastAPI, Depends, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from sqlalchemy.orm import Session

from .database import init_db, get_db, Ambulance, Emergency, DispatchLog, SessionLocal
from .map_loader import road_network
from .algorithms import EmergencyPriorityQueue, greedy_assign_ambulance, astar_shortest_path
from .seed_data import seed_initial_data

app = FastAPI(title="Smart Emergency Dispatch & Route Optimization API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("startup")
def startup_event():
    init_db()
    road_network.load_graph()
    db = SessionLocal()
    try:
        seed_initial_data(db)
    finally:
        db.close()

class EmergencyCreate(BaseModel):
    title: str
    sector: str
    lat: float
    lng: float
    severity: int

class AmbulanceCreate(BaseModel):
    callsign: str
    driver_name: str
    sector: str
    lat: float
    lng: float
    status: str = "Available"

class StatusUpdate(BaseModel):
    status: str

@app.get("/api/dashboard")
def get_dashboard_stats(db: Session = Depends(get_db)):
    emergencies = db.query(Emergency).all()
    ambulances = db.query(Ambulance).all()
    logs = db.query(DispatchLog).order_by(DispatchLog.id.desc()).limit(10).all()

    # Build active route polylines for all currently dispatched emergencies
    active_routes = []
    graph = road_network.load_graph()
    amb_map = {a.id: a for a in ambulances}

    for em in emergencies:
        if em.status == "Dispatched" and em.assigned_ambulance_id in amb_map:
            amb = amb_map[em.assigned_ambulance_id]
            start_node = road_network.get_nearest_node(amb.lat, amb.lng)
            goal_node = road_network.get_nearest_node(em.lat, em.lng)
            route_res = astar_shortest_path(graph, start_node, goal_node)
            active_routes.append({
                "emergency_id": em.id,
                "emergency_title": em.title,
                "severity": em.severity,
                "ambulance_id": amb.id,
                "ambulance_callsign": amb.callsign,
                "distance_meters": route_res["distance_meters"],
                "coordinates": route_res["path"],
            })

    return {
        "emergencies": {
            "total": len(emergencies),
            "pending": sum(1 for e in emergencies if e.status == "Pending"),
            "dispatched": sum(1 for e in emergencies if e.status == "Dispatched"),
            "completed": sum(1 for e in emergencies if e.status == "Completed"),
        },
        "ambulances": {
            "total": len(ambulances),
            "available": sum(1 for a in ambulances if a.status == "Available"),
            "busy": sum(1 for a in ambulances if a.status == "Busy"),
            "unavailable": sum(1 for a in ambulances if a.status == "Unavailable"),
        },
        "active_routes": active_routes,
        "recent_logs": [
            {
                "id": log.id,
                "emergency_id": log.emergency_id,
                "ambulance_callsign": log.ambulance_callsign,
                "distance_meters": log.distance_meters,
                "dijkstra_time_ms": log.dijkstra_time_ms,
                "astar_time_ms": log.astar_time_ms,
                "dijkstra_nodes_visited": log.dijkstra_nodes_visited,
                "astar_nodes_visited": log.astar_nodes_visited,
            }
            for log in reversed(logs)
        ]
    }

@app.get("/api/emergencies")
def list_emergencies(db: Session = Depends(get_db)):
    all_emergencies = db.query(Emergency).all()
    pq = EmergencyPriorityQueue()
    non_pending = []

    for e in all_emergencies:
        item = {
            "id": e.id,
            "title": e.title,
            "sector": e.sector,
            "lat": e.lat,
            "lng": e.lng,
            "severity": e.severity,
            "status": e.status,
            "assigned_ambulance_id": e.assigned_ambulance_id,
            "created_at": e.created_at.isoformat() if e.created_at else None,
        }
        if e.status == "Pending":
            pq.push(item)
        else:
            non_pending.append(item)

    return pq.get_ordered_list() + non_pending

@app.post("/api/emergencies")
def create_emergency(payload: EmergencyCreate, db: Session = Depends(get_db)):
    if payload.severity not in [1, 2, 3, 4]:
        raise HTTPException(status_code=400, detail="Severity must be between 1 and 4")

    new_em = Emergency(
        title=payload.title,
        sector=payload.sector,
        lat=payload.lat,
        lng=payload.lng,
        severity=payload.severity,
        status="Pending"
    )
    db.add(new_em)
    db.commit()
    db.refresh(new_em)
    return new_em

@app.get("/api/ambulances")
def list_ambulances(db: Session = Depends(get_db)):
    return db.query(Ambulance).all()

@app.post("/api/ambulances")
def create_ambulance(payload: AmbulanceCreate, db: Session = Depends(get_db)):
    existing = db.query(Ambulance).filter(Ambulance.callsign == payload.callsign).first()
    if existing:
        raise HTTPException(status_code=400, detail="Ambulance callsign already exists")

    new_amb = Ambulance(**payload.model_dump())
    db.add(new_amb)
    db.commit()
    db.refresh(new_amb)
    return new_amb

@app.patch("/api/ambulances/{ambulance_id}/status")
def update_ambulance_status(ambulance_id: int, payload: StatusUpdate, db: Session = Depends(get_db)):
    amb = db.query(Ambulance).filter(Ambulance.id == ambulance_id).first()
    if not amb:
        raise HTTPException(status_code=404, detail="Ambulance not found")
    amb.status = payload.status
    if payload.status == "Available":
        amb.assigned_emergency_id = None
    db.commit()
    db.refresh(amb)
    return amb

@app.post("/api/dispatch/next")
def dispatch_next_emergency(db: Session = Depends(get_db)):
    pending = db.query(Emergency).filter(Emergency.status == "Pending").all()
    if not pending:
        raise HTTPException(status_code=400, detail="No pending emergencies in the priority queue.")

    available_ambulances = db.query(Ambulance).filter(Ambulance.status == "Available").all()
    if not available_ambulances:
        raise HTTPException(status_code=400, detail="No available ambulances to dispatch.")

    pq = EmergencyPriorityQueue()
    for em in pending:
        pq.push({"id": em.id, "severity": em.severity, "obj": em})

    top_item = pq.pop()
    target_emergency = top_item["obj"]

    graph = road_network.load_graph()
    result = greedy_assign_ambulance(graph, road_network, available_ambulances, target_emergency)

    if not result:
        raise HTTPException(status_code=500, detail="Could not calculate a valid road route.")

    chosen_amb = result["ambulance"]
    astar_data = result["astar"]
    dijkstra_data = result["dijkstra"]

    target_emergency.status = "Dispatched"
    target_emergency.assigned_ambulance_id = chosen_amb.id

    chosen_amb.status = "Busy"
    chosen_amb.assigned_emergency_id = target_emergency.id

    log_entry = DispatchLog(
        emergency_id=target_emergency.id,
        ambulance_callsign=chosen_amb.callsign,
        distance_meters=astar_data["distance_meters"],
        dijkstra_time_ms=dijkstra_data["time_ms"],
        astar_time_ms=astar_data["time_ms"],
        dijkstra_nodes_visited=dijkstra_data["nodes_visited"],
        astar_nodes_visited=astar_data["nodes_visited"],
    )
    db.add(log_entry)
    db.commit()

    return {
        "message": f"Dispatched {chosen_amb.callsign} ({chosen_amb.driver_name}) to {target_emergency.title} [Severity {target_emergency.severity}]",
        "emergency": {
            "id": target_emergency.id,
            "title": target_emergency.title,
            "sector": target_emergency.sector,
            "severity": target_emergency.severity,
            "lat": target_emergency.lat,
            "lng": target_emergency.lng,
        },
        "ambulance": {
            "id": chosen_amb.id,
            "callsign": chosen_amb.callsign,
            "driver_name": chosen_amb.driver_name,
            "sector": chosen_amb.sector,
            "start_lat": chosen_amb.lat,
            "start_lng": chosen_amb.lng,
        },
        "route": {
            "distance_meters": astar_data["distance_meters"],
            "coordinates": astar_data["path"],
        },
        "benchmark": {
            "astar_time_ms": astar_data["time_ms"],
            "dijkstra_time_ms": dijkstra_data["time_ms"],
            "astar_nodes_visited": astar_data["nodes_visited"],
            "dijkstra_nodes_visited": dijkstra_data["nodes_visited"],
        }
    }

@app.post("/api/emergencies/{emergency_id}/complete")
def complete_emergency(emergency_id: int, db: Session = Depends(get_db)):
    em = db.query(Emergency).filter(Emergency.id == emergency_id).first()
    if not em:
        raise HTTPException(status_code=404, detail="Emergency not found")

    em.status = "Completed"
    if em.assigned_ambulance_id:
        amb = db.query(Ambulance).filter(Ambulance.id == em.assigned_ambulance_id).first()
        if amb:
            amb.status = "Available"
            amb.assigned_emergency_id = None
            amb.lat = em.lat
            amb.lng = em.lng
            amb.sector = em.sector

    db.commit()
    return {"message": f"Emergency '{em.title}' resolved. Assigned unit relocated and back on duty."}

@app.post("/api/reset")
def reset_simulation(db: Session = Depends(get_db)):
    db.query(DispatchLog).delete()
    db.query(Emergency).delete()
    db.query(Ambulance).delete()
    db.commit()
    seed_initial_data(db)
    return {"message": "Simulation reset to initial Islamabad baseline."}