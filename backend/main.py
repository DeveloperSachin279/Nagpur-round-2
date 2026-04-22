"""
Smart EV Charging Decision Engine — FastAPI Backend
Main application with all API endpoints.
"""
import csv
import os
from datetime import datetime
from typing import Optional

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from decision_engine import (
    make_decision, filter_reachable_stations, is_emergency,
    calculate_battery_range, haversine, estimate_travel_time
)
from slot_optimizer import get_slot_availability, assign_slot, optimize_schedule
from load_balancer import analyze_all_stations, adjust_scores_for_load
from groq_service import get_ai_explanation

# ─── App Setup ──────────────────────────────────────────
app = FastAPI(
    title="Smart EV Charging Decision Engine",
    description="AI-powered EV charging optimization system",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ─── Data Store (in-memory from CSV) ─────────────────────
stations_data = []
vehicles_queue = []
ev_models = []


def load_csv(filepath):
    """Load CSV file into list of dicts with type conversion."""
    rows = []
    with open(filepath, "r", encoding="utf-8") as f:
        reader = csv.DictReader(f)
        for row in reader:
            converted = {}
            for key, value in row.items():
                key = key.strip()
                value = value.strip()
                # Try numeric conversion
                try:
                    if "." in value:
                        converted[key] = float(value)
                    else:
                        converted[key] = int(value)
                except ValueError:
                    converted[key] = value
            rows.append(converted)
    return rows


@app.on_event("startup")
def load_data():
    """Load all CSV data on startup."""
    global stations_data, vehicles_queue, ev_models

    data_dir = os.path.join(os.path.dirname(__file__), "data")

    stations_data = load_csv(os.path.join(data_dir, "stations.csv"))
    vehicles_queue = load_csv(os.path.join(data_dir, "vehicles_queue.csv"))
    ev_models = load_csv(os.path.join(data_dir, "ev_models.csv"))

    print(f"[OK] Loaded {len(stations_data)} stations")
    print(f"[OK] Loaded {len(vehicles_queue)} vehicles in queue")
    print(f"[OK] Loaded {len(ev_models)} EV models")


# ─── Request/Response Models ────────────────────────────
class UserInput(BaseModel):
    battery_level: float  # current battery %
    required_charge: float = 80  # target charge %
    current_time: Optional[str] = None  # HH:MM format
    latitude: float = 23.2599  # default: Bhopal center
    longitude: float = 77.4126
    vehicle_model: Optional[str] = "Tata Nexon EV"
    urgency: Optional[str] = "normal"  # normal / urgent


class ExplainRequest(BaseModel):
    decision_data: dict


# ─── API Endpoints ──────────────────────────────────────

@app.get("/")
def root():
    return {
        "app": "Smart EV Charging Decision Engine",
        "version": "1.0.0",
        "status": "running",
        "endpoints": ["/api/stations", "/api/input", "/api/optimize", "/api/explain"]
    }


@app.get("/api/stations")
def get_stations():
    """Return all charging stations with current availability."""
    current_time = datetime.now().strftime("%H:%M")

    enriched = []
    for station in stations_data:
        # Get vehicles at this station
        station_vehicles = [v for v in vehicles_queue
                           if v["station_id"] == station["station_id"]]

        # Add charging rate to vehicles
        for v in station_vehicles:
            v["_charging_rate"] = station["charging_rate_kw"]

        avail = get_slot_availability(
            station["station_id"],
            station_vehicles,
            station["total_slots"],
            current_time
        )

        # Count fast chargers in use
        fast_in_use = sum(1 for v in station_vehicles
                          if v.get("slot_assigned", -1) > 0
                          and v.get("slot_assigned", 0) <= station["fast_charger_count"])
        fast_available = max(0, station["fast_charger_count"] - fast_in_use)

        enriched.append({
            **station,
            "available_slots": avail["available_slots"],
            "occupied_slots": avail["occupied_slots"],
            "queue_length": avail["queue_length"],
            "estimated_wait_min": avail["estimated_wait_min"],
            "fast_chargers_available": fast_available,
            "vehicles_charging": len(station_vehicles),
        })

    return {"stations": enriched, "total": len(enriched)}

def mock_station_coordinates(stations_list, user_lat, user_lon):
    """Offset station coordinates to be near the user if they are far from Bhopal."""
    bhopal_lat, bhopal_lon = 23.2599, 77.4126
    
    # Check if user is > 50km from Bhopal
    if haversine(user_lat, user_lon, bhopal_lat, bhopal_lon) > 50:
        lat_offset = user_lat - bhopal_lat
        lon_offset = user_lon - bhopal_lon
        
        mocked = []
        for st in stations_list:
            st_copy = dict(st)
            st_copy["latitude"] = st_copy["latitude"] + lat_offset
            st_copy["longitude"] = st_copy["longitude"] + lon_offset
            mocked.append(st_copy)
        return mocked
    return stations_list


@app.post("/api/input")
def receive_input(user_input: UserInput):
    """Validate and process user input. Returns user profile + EV specs."""
    # Find EV model specs
    model_spec = None
    for m in ev_models:
        if m["model_name"].lower() == user_input.vehicle_model.lower():
            model_spec = m
            break

    if model_spec is None:
        # Default to Tata Nexon EV
        model_spec = {
            "model_name": user_input.vehicle_model or "Tata Nexon EV",
            "battery_capacity_kwh": 40.5,
            "range_km": 312,
            "efficiency_kwh_per_km": 0.130,
        }

    current_time = user_input.current_time or datetime.now().strftime("%H:%M")
    battery_range = calculate_battery_range(
        user_input.battery_level,
        model_spec["efficiency_kwh_per_km"],
        model_spec["battery_capacity_kwh"]
    )

    return {
        "status": "ok",
        "user_profile": {
            "battery_level": user_input.battery_level,
            "required_charge": user_input.required_charge,
            "current_time": current_time,
            "location": {
                "latitude": user_input.latitude,
                "longitude": user_input.longitude,
            },
            "urgency": user_input.urgency,
        },
        "vehicle": model_spec,
        "battery_range_km": battery_range,
        "emergency_mode": is_emergency(user_input.battery_level),
    }


@app.post("/api/optimize")
def optimize(user_input: UserInput):
    """
    Main optimization endpoint.
    Runs the full decision pipeline and returns the best recommendation.
    """
    current_time = user_input.current_time or datetime.now().strftime("%H:%M")

    # Get EV model specs
    model_spec = None
    for m in ev_models:
        if m["model_name"].lower() == user_input.vehicle_model.lower():
            model_spec = m
            break

    if model_spec is None:
        model_spec = {
            "model_name": user_input.vehicle_model or "Tata Nexon EV",
            "battery_capacity_kwh": 40.5,
            "range_km": 312,
            "efficiency_kwh_per_km": 0.130,
        }

    capacity = model_spec["battery_capacity_kwh"]
    efficiency = model_spec["efficiency_kwh_per_km"]

    # Step 1: Enrich stations with availability
    enriched_stations = []
    schedule_data = []
    
    local_stations = mock_station_coordinates(stations_data, user_input.latitude, user_input.longitude)

    for station in local_stations:
        station_vehicles = [v for v in vehicles_queue
                           if v["station_id"] == station["station_id"]]

        for v in station_vehicles:
            v["_charging_rate"] = station["charging_rate_kw"]

        avail = get_slot_availability(
            station["station_id"],
            station_vehicles,
            station["total_slots"],
            current_time
        )

        fast_in_use = sum(1 for v in station_vehicles
                          if v.get("slot_assigned", -1) > 0
                          and v.get("slot_assigned", 0) <= station["fast_charger_count"])
        fast_available = max(0, station["fast_charger_count"] - fast_in_use)

        enriched_stations.append({
            **station,
            "available_slots": avail["available_slots"],
            "occupied_slots": avail["occupied_slots"],
            "queue_length": avail["queue_length"],
            "estimated_wait_min": avail["estimated_wait_min"],
            "fast_chargers_available": fast_available,
        })

        schedule_data.append({
            "station_id": station["station_id"],
            "total_slots": station["total_slots"],
            "vehicles": station_vehicles,
            "charging_rate_kw": station["charging_rate_kw"],
        })

    # Step 2: Run decision engine
    decision = make_decision(
        enriched_stations,
        user_input.battery_level,
        user_input.required_charge,
        user_input.latitude,
        user_input.longitude,
        efficiency,
        capacity,
        current_time
    )

    # Step 3: Load balancing
    schedule_summary = optimize_schedule(schedule_data, current_time)
    load_analysis = analyze_all_stations(schedule_summary)

    # Adjust scores based on load
    if decision.get("all_stations"):
        decision["all_stations"] = adjust_scores_for_load(
            decision["all_stations"], load_analysis
        )
        # Re-sort after load adjustment
        decision["all_stations"].sort(
            key=lambda s: s.get("score", 0), reverse=True
        )

    # Step 4: Slot assignment for recommended station
    recommended = decision["recommended_station"]
    charge_needed_kwh = (
        (user_input.required_charge - user_input.battery_level) / 100
    ) * capacity

    station_vehicles = [v for v in vehicles_queue
                       if v["station_id"] == recommended["station_id"]]

    slot_assignment = assign_slot(
        recommended["station_id"],
        station_vehicles,
        recommended["total_slots"],
        current_time,
        charge_needed_kwh,
        recommended["charging_rate_kw"]
    )

    # Step 5: Build response
    return {
        "recommendation": {
            "station": recommended,
            "slot_assignment": slot_assignment,
            "time_breakdown": decision["time_breakdown"],
            "charge_details": decision["charge_details"],
        },
        "emergency_mode": decision["emergency_mode"],
        "battery_range_km": decision["battery_range_km"],
        "all_stations": decision["all_stations"],
        "load_analysis": load_analysis,
        "vehicle": model_spec,
    }


@app.post("/api/explain")
async def explain(request: ExplainRequest):
    """Get AI-powered explanation for the charging decision."""
    try:
        explanation = await get_ai_explanation(request.decision_data)
        return explanation
    except Exception as e:
        return {
            "explanation": "Unable to generate explanation at this time.",
            "source": "error",
            "error": str(e),
        }


@app.get("/api/models")
def get_models():
    """Return list of supported EV models."""
    return {"models": ev_models, "total": len(ev_models)}


@app.get("/api/stations/{station_id}")
def get_station_detail(station_id: str):
    """Return detailed info for a single station."""
    current_time = datetime.now().strftime("%H:%M")

    station = None
    for s in stations_data:
        if s["station_id"] == station_id:
            station = s
            break

    if station is None:
        raise HTTPException(status_code=404, detail="Station not found")

    station_vehicles = [v for v in vehicles_queue
                        if v["station_id"] == station_id]

    for v in station_vehicles:
        v["_charging_rate"] = station["charging_rate_kw"]

    avail = get_slot_availability(
        station_id, station_vehicles,
        station["total_slots"], current_time
    )

    fast_in_use = sum(1 for v in station_vehicles
                      if v.get("slot_assigned", -1) > 0
                      and v.get("slot_assigned", 0) <= station["fast_charger_count"])
    fast_available = max(0, station["fast_charger_count"] - fast_in_use)

    # Build slot grid
    slot_grid = []
    for slot_num in range(1, station["total_slots"] + 1):
        occupied = slot_num in avail["slot_details"]
        is_fast = slot_num <= station["fast_charger_count"]
        vehicle_in_slot = None
        for v in station_vehicles:
            if v.get("slot_assigned") == slot_num:
                vehicle_in_slot = v.get("vehicle_model", "Unknown")
                break
        slot_grid.append({
            "slot_number": slot_num,
            "is_occupied": occupied,
            "is_fast_charger": is_fast,
            "vehicle_model": vehicle_in_slot,
        })

    return {
        "station": {
            **station,
            "available_slots": avail["available_slots"],
            "occupied_slots": avail["occupied_slots"],
            "queue_length": avail["queue_length"],
            "estimated_wait_min": avail["estimated_wait_min"],
            "fast_chargers_available": fast_available,
            "vehicles_charging": len(station_vehicles),
        },
        "slot_grid": slot_grid,
    }


class NavigateRequest(BaseModel):
    user_lat: float = 23.2599
    user_lon: float = 77.4126
    station_id: str


@app.post("/api/navigate")
def navigate(req: NavigateRequest):
    """Return simulated navigation directions to a station."""
    station = None
    for s in stations_data:
        if s["station_id"] == req.station_id:
            station = s
            break

    if station is None:
        raise HTTPException(status_code=404, detail="Station not found")

    dist = haversine(req.user_lat, req.user_lon,
                     station["latitude"], station["longitude"])
    travel_time = estimate_travel_time(dist)

    # Simulated turn-by-turn directions
    directions = [
        {"step": 1, "instruction": "Head north on current road", "distance_km": round(dist * 0.2, 1)},
        {"step": 2, "instruction": "Turn right at the main intersection", "distance_km": round(dist * 0.3, 1)},
        {"step": 3, "instruction": "Continue straight for the next stretch", "distance_km": round(dist * 0.3, 1)},
        {"step": 4, "instruction": f"Turn left — {station['name']} will be on your right", "distance_km": round(dist * 0.2, 1)},
        {"step": 5, "instruction": f"Arrive at {station['name']}, {station['address']}", "distance_km": 0},
    ]

    return {
        "station": station,
        "distance_km": round(dist, 2),
        "travel_time_min": travel_time,
        "directions": directions,
        "maps_url": f"https://www.google.com/maps/dir/{req.user_lat},{req.user_lon}/{station['latitude']},{station['longitude']}",
    }


# ─── Booking System ─────────────────────────────────────
import uuid

bookings_store = []  # In-memory booking storage


class BookingRequest(BaseModel):
    station_id: str
    station_name: str
    slot_number: int
    user_name: str
    phone: str
    vehicle_model: str = "Tata Nexon EV"
    expected_arrival: str  # HH:MM
    battery_level: float
    required_charge: float = 80
    charging_rate_kw: float = 50
    estimated_charge_time_min: float = 30


@app.post("/api/book-slot")
def book_slot(booking: BookingRequest):
    """Book a charging slot at a station."""
    # Generate booking ID
    booking_id = f"BK-{uuid.uuid4().hex[:8].upper()}"

    # Calculate charge end time
    arrival = datetime.strptime(booking.expected_arrival, "%H:%M")
    from datetime import timedelta
    end_time = arrival + timedelta(minutes=booking.estimated_charge_time_min)

    booking_record = {
        "booking_id": booking_id,
        "station_id": booking.station_id,
        "station_name": booking.station_name,
        "slot_number": booking.slot_number,
        "user_name": booking.user_name,
        "phone": booking.phone,
        "vehicle_model": booking.vehicle_model,
        "expected_arrival": booking.expected_arrival,
        "estimated_end_time": end_time.strftime("%H:%M"),
        "battery_level": booking.battery_level,
        "required_charge": booking.required_charge,
        "charging_rate_kw": booking.charging_rate_kw,
        "estimated_charge_time_min": booking.estimated_charge_time_min,
        "status": "confirmed",
        "booked_at": datetime.now().strftime("%H:%M:%S"),
    }

    bookings_store.append(booking_record)
    print(f"[BOOKING] {booking_id} - {booking.user_name} at {booking.station_name}")

    return {
        "status": "success",
        "message": "Slot booked successfully!",
        "booking": booking_record,
    }


@app.get("/api/bookings")
def get_bookings():
    """Return all active bookings."""
    active = [b for b in bookings_store if b["status"] != "cancelled"]
    return {"bookings": active, "total": len(active)}


@app.delete("/api/bookings/{booking_id}")
def cancel_booking(booking_id: str):
    """Cancel a booking."""
    for booking in bookings_store:
        if booking["booking_id"] == booking_id:
            booking["status"] = "cancelled"
            return {"status": "success", "message": "Booking cancelled"}
    raise HTTPException(status_code=404, detail="Booking not found")
