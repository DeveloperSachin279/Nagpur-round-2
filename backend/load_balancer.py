"""
Smart EV Charging Decision Engine — Load Balancer
Handles peak load detection and station redirect logic.
"""

OVERLOAD_THRESHOLD = 0.80  # 80% utilization = overloaded


def calculate_load(station_schedule):
    """
    Calculate load metrics for a station.
    Returns load info dict.
    """
    total = station_schedule.get("total_slots", 1)
    occupied = station_schedule.get("occupied", 0)
    queue = station_schedule.get("queue_length", 0)

    # Effective load includes queued vehicles
    effective_load = (occupied + queue) / total if total > 0 else 0
    utilization = occupied / total if total > 0 else 0

    return {
        "station_id": station_schedule.get("station_id"),
        "utilization_pct": round(utilization * 100, 1),
        "effective_load_pct": round(effective_load * 100, 1),
        "is_overloaded": effective_load >= OVERLOAD_THRESHOLD,
        "load_level": _get_load_level(effective_load),
        "total_slots": total,
        "occupied": occupied,
        "queue_length": queue,
    }


def _get_load_level(load_ratio):
    """Get human-readable load level."""
    if load_ratio >= OVERLOAD_THRESHOLD:
        return "critical"
    elif load_ratio >= 0.60:
        return "high"
    elif load_ratio >= 0.40:
        return "moderate"
    else:
        return "low"


def analyze_all_stations(schedule_summaries):
    """
    Analyze load across all stations.
    Returns load info for each station + system-wide alerts.
    """
    load_results = []
    overloaded_stations = []

    for schedule in schedule_summaries:
        load_info = calculate_load(schedule)
        load_results.append(load_info)
        if load_info["is_overloaded"]:
            overloaded_stations.append(load_info["station_id"])

    # Find best alternative for overloaded stations
    alternatives = {}
    if overloaded_stations:
        non_overloaded = [l for l in load_results if not l["is_overloaded"]]
        if non_overloaded:
            best_alt = min(non_overloaded, key=lambda x: x["effective_load_pct"])
            for station_id in overloaded_stations:
                alternatives[station_id] = {
                    "redirect_to": best_alt["station_id"],
                    "redirect_load_pct": best_alt["effective_load_pct"],
                    "message": f"Station overloaded! Better option available: {best_alt['station_id']} ({best_alt['effective_load_pct']}% load)"
                }

    return {
        "station_loads": load_results,
        "overloaded_stations": overloaded_stations,
        "alternatives": alternatives,
        "system_status": "critical" if len(overloaded_stations) > len(load_results) / 2 else "normal",
    }


def adjust_scores_for_load(stations, load_analysis):
    """
    Adjust station scores based on load analysis.
    Penalizes overloaded stations, boosts underloaded ones.
    """
    load_map = {l["station_id"]: l for l in load_analysis["station_loads"]}

    for station in stations:
        sid = station.get("station_id")
        if sid in load_map:
            load_info = load_map[sid]
            station["load_level"] = load_info["load_level"]
            station["load_pct"] = load_info["effective_load_pct"]
            station["is_overloaded"] = load_info["is_overloaded"]

            # Adjust score
            if "score" in station:
                if load_info["is_overloaded"]:
                    station["score"] *= 0.5  # heavy penalty
                elif load_info["load_level"] == "high":
                    station["score"] *= 0.75
                elif load_info["load_level"] == "low":
                    station["score"] *= 1.15  # bonus for low load

    return stations
