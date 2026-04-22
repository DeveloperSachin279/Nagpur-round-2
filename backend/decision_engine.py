"""
Smart EV Charging Decision Engine — Core Decision Engine
Handles scoring, ranking, emergency mode, battery range filtering.
"""
import math
from datetime import datetime, timedelta


# ─── Constants ──────────────────────────────────────────
EMERGENCY_BATTERY_THRESHOLD = 15  # percent
FULL_RANGE_KM = 250  # average full-charge range
AVERAGE_SPEED_KPH = 30  # city driving speed
EARTH_RADIUS_KM = 6371

# Scoring weights
W_DISTANCE = 0.25
W_WAIT = 0.30
W_SPEED = 0.25
W_URGENCY = 0.20


def haversine(lat1, lon1, lat2, lon2):
    """Calculate distance between two coordinates in km."""
    dlat = math.radians(lat2 - lat1)
    dlon = math.radians(lon2 - lon1)
    a = (math.sin(dlat / 2) ** 2 +
         math.cos(math.radians(lat1)) * math.cos(math.radians(lat2)) *
         math.sin(dlon / 2) ** 2)
    return 2 * EARTH_RADIUS_KM * math.asin(math.sqrt(a))


def calculate_battery_range(battery_pct, efficiency_kwh_per_km=0.13, capacity_kwh=40.5):
    """Calculate remaining range in km based on battery percentage."""
    usable_energy = (battery_pct / 100) * capacity_kwh
    if efficiency_kwh_per_km <= 0:
        return 0
    return round(usable_energy / efficiency_kwh_per_km, 1)


def estimate_travel_time(distance_km):
    """Estimate travel time in minutes."""
    if distance_km <= 0:
        return 0
    return round((distance_km / AVERAGE_SPEED_KPH) * 60, 1)


def is_emergency(battery_pct):
    """Check if emergency mode should be activated."""
    return battery_pct < EMERGENCY_BATTERY_THRESHOLD


def filter_reachable_stations(stations, user_lat, user_lon, battery_pct,
                               efficiency=0.13, capacity=40.5):
    """Filter stations that are within battery range."""
    max_range = calculate_battery_range(battery_pct, efficiency, capacity)
    reachable = []
    for station in stations:
        dist = haversine(user_lat, user_lon,
                         station["latitude"], station["longitude"])
        station_copy = dict(station)
        station_copy["distance_km"] = round(dist, 2)
        station_copy["travel_time_min"] = estimate_travel_time(dist)
        if dist <= max_range * 0.9:  # 10% safety margin
            station_copy["reachable"] = True
        else:
            station_copy["reachable"] = False
        reachable.append(station_copy)
    return reachable, max_range


def calculate_station_score(station, battery_pct, max_distance, max_wait,
                             max_rate):
    """
    Calculate composite score for a station.
    Higher score = better option.
    """
    # Normalize values (0 to 1, inverted where lower is better)
    dist_score = 1 - (station["distance_km"] / max_distance) if max_distance > 0 else 1
    wait_score = 1 - (station["estimated_wait_min"] / max_wait) if max_wait > 0 else 1
    speed_score = station["charging_rate_kw"] / max_rate if max_rate > 0 else 0

    # Urgency score: lower battery = higher urgency bonus for fast chargers
    urgency_factor = 1 - (battery_pct / 100)
    fast_charger_bonus = (station["fast_chargers_available"] /
                          max(station["fast_charger_count"], 1))
    urgency_score = urgency_factor * fast_charger_bonus

    score = (W_DISTANCE * dist_score +
             W_WAIT * wait_score +
             W_SPEED * speed_score +
             W_URGENCY * urgency_score)

    return round(score, 4)


def rank_stations(stations, battery_pct):
    """Rank stations by composite score. Returns sorted list."""
    if not stations:
        return []

    reachable = [s for s in stations if s.get("reachable", True)]
    if not reachable:
        reachable = stations  # fallback: show all even if out of range

    max_distance = max(s["distance_km"] for s in reachable) or 1
    max_wait = max(s.get("estimated_wait_min", 1) for s in reachable) or 1
    max_rate = max(s["charging_rate_kw"] for s in reachable) or 1

    for station in reachable:
        station["score"] = calculate_station_score(
            station, battery_pct, max_distance, max_wait, max_rate
        )

    return sorted(reachable, key=lambda s: s["score"], reverse=True)


def emergency_mode_decision(stations):
    """
    Emergency mode: pick nearest station with fast charger available.
    Ignores long-term optimization.
    """
    # Prefer stations with fast chargers available
    fast_stations = [s for s in stations
                     if s.get("fast_chargers_available", 0) > 0 and s.get("reachable", True)]

    if fast_stations:
        return sorted(fast_stations, key=lambda s: s["distance_km"])[0]

    # Fallback: just nearest reachable station
    reachable = [s for s in stations if s.get("reachable", True)]
    if reachable:
        return sorted(reachable, key=lambda s: s["distance_km"])[0]

    # Last resort: nearest of all
    return sorted(stations, key=lambda s: s["distance_km"])[0]


def make_decision(stations, battery_pct, required_charge, user_lat, user_lon,
                   efficiency=0.13, capacity=40.5, current_time=None):
    """
    Main decision function. Returns recommendation dict.
    """
    if current_time is None:
        current_time = datetime.now().strftime("%H:%M")

    # Step 1: Filter by range
    enriched_stations, max_range = filter_reachable_stations(
        stations, user_lat, user_lon, battery_pct, efficiency, capacity
    )

    # Step 2: Check emergency mode
    emergency = is_emergency(battery_pct)

    if emergency:
        best = emergency_mode_decision(enriched_stations)
        best["recommendation_reason"] = "emergency"
    else:
        # Step 3: Rank by score
        ranked = rank_stations(enriched_stations, battery_pct)
        best = ranked[0] if ranked else enriched_stations[0]
        best["recommendation_reason"] = "optimal_score"

    # Step 4: Calculate charging time
    charge_needed_pct = required_charge - battery_pct
    charge_needed_kwh = (charge_needed_pct / 100) * capacity
    charging_rate = best["charging_rate_kw"]
    charging_time_min = round((charge_needed_kwh / charging_rate) * 60, 1) if charging_rate > 0 else 0

    # Step 5: Total time
    travel_time = best.get("travel_time_min", 0)
    wait_time = best.get("estimated_wait_min", 0)
    total_time = round(travel_time + wait_time + charging_time_min, 1)

    return {
        "recommended_station": best,
        "emergency_mode": emergency,
        "battery_range_km": max_range,
        "time_breakdown": {
            "travel_time_min": travel_time,
            "wait_time_min": wait_time,
            "charging_time_min": charging_time_min,
            "total_time_min": total_time,
        },
        "all_stations": sorted(enriched_stations,
                                key=lambda s: s.get("score", 0),
                                reverse=True),
        "charge_details": {
            "current_battery_pct": battery_pct,
            "required_charge_pct": required_charge,
            "charge_needed_kwh": round(charge_needed_kwh, 2),
            "charging_rate_kw": charging_rate,
        }
    }
