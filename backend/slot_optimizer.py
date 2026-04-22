"""
Smart EV Charging Decision Engine — Slot Optimizer
Handles charging slot assignment, scheduling, and multi-vehicle optimization.
"""
from datetime import datetime, timedelta


def parse_time(time_str):
    """Parse time string to datetime object."""
    try:
        return datetime.strptime(time_str, "%H:%M")
    except (ValueError, TypeError):
        return datetime.now().replace(second=0, microsecond=0)


def calculate_charging_duration(charge_needed_kwh, charging_rate_kw):
    """Calculate charging duration in minutes."""
    if charging_rate_kw <= 0:
        return 0
    return round((charge_needed_kwh / charging_rate_kw) * 60, 1)


def get_slot_availability(station_id, vehicles_queue, total_slots, current_time_str):
    """
    Determine slot availability and estimated wait time for a station.
    Returns dict with available slots, occupied slots, queue info, wait time.
    """
    current_time = parse_time(current_time_str)

    # Get vehicles at this station
    station_vehicles = [v for v in vehicles_queue
                        if v["station_id"] == station_id]

    # Determine which slots are occupied and when they free up
    slot_end_times = {}  # slot_id -> end_time
    queued_vehicles = []

    for v in station_vehicles:
        slot = v.get("slot_assigned", -1)
        if slot > 0:
            # Vehicle is in a slot — estimate when it finishes
            arrival = parse_time(v.get("arrival_time", "08:00"))
            charge_needed = ((v.get("required_charge", 80) - v.get("battery_level", 50)) / 100) * v.get("battery_capacity_kwh", 40)
            # Assume charging rate from station (will be overridden by caller)
            charging_rate = v.get("_charging_rate", 50)
            duration_min = calculate_charging_duration(charge_needed, charging_rate)
            end_time = arrival + timedelta(minutes=duration_min)

            if end_time > current_time:
                slot_end_times[slot] = end_time
        else:
            queued_vehicles.append(v)

    # Count available slots
    occupied_count = len(slot_end_times)
    available_count = max(0, total_slots - occupied_count)

    # Estimate wait time
    if available_count > 0:
        wait_time_min = 0
    else:
        # Wait until earliest slot frees up
        if slot_end_times:
            earliest_free = min(slot_end_times.values())
            wait_delta = earliest_free - current_time
            wait_time_min = max(0, round(wait_delta.total_seconds() / 60, 1))
        else:
            wait_time_min = 0

    # Account for queue ahead
    queue_ahead = len(queued_vehicles)
    if queue_ahead > 0 and available_count == 0:
        # Each queued vehicle adds ~avg charging time
        avg_charge_min = 30  # average estimate
        wait_time_min += queue_ahead * avg_charge_min

    return {
        "station_id": station_id,
        "total_slots": total_slots,
        "occupied_slots": occupied_count,
        "available_slots": available_count,
        "queue_length": queue_ahead,
        "estimated_wait_min": round(wait_time_min, 1),
        "slot_details": slot_end_times,
    }


def assign_slot(station_id, vehicles_queue, total_slots, current_time_str,
                user_charge_needed_kwh, charging_rate_kw):
    """
    Assign a charging slot to the user.
    Returns slot assignment with start/end times.
    """
    availability = get_slot_availability(
        station_id, vehicles_queue, total_slots, current_time_str
    )

    current_time = parse_time(current_time_str)
    charging_duration = calculate_charging_duration(user_charge_needed_kwh,
                                                     charging_rate_kw)

    if availability["available_slots"] > 0:
        # Find an available slot number
        occupied_slots = set(availability["slot_details"].keys())
        assigned_slot = None
        for slot_num in range(1, total_slots + 1):
            if slot_num not in occupied_slots:
                assigned_slot = slot_num
                break

        start_time = current_time
        end_time = start_time + timedelta(minutes=charging_duration)

        return {
            "slot_assigned": assigned_slot,
            "start_time": start_time.strftime("%H:%M"),
            "end_time": end_time.strftime("%H:%M"),
            "charging_duration_min": charging_duration,
            "wait_time_min": 0,
            "status": "immediate",
        }
    else:
        # Must wait — assign to earliest-freeing slot
        slot_end_times = availability["slot_details"]
        wait_min = availability["estimated_wait_min"]

        if slot_end_times:
            earliest_slot = min(slot_end_times, key=slot_end_times.get)
            start_time = slot_end_times[earliest_slot]

            # Account for queued vehicles ahead
            queue_bump = availability["queue_length"] * 30  # minutes per queued vehicle
            start_time += timedelta(minutes=queue_bump)
        else:
            start_time = current_time + timedelta(minutes=wait_min)
            earliest_slot = 1

        end_time = start_time + timedelta(minutes=charging_duration)

        return {
            "slot_assigned": earliest_slot,
            "start_time": start_time.strftime("%H:%M"),
            "end_time": end_time.strftime("%H:%M"),
            "charging_duration_min": charging_duration,
            "wait_time_min": wait_min,
            "status": "queued",
        }


def optimize_schedule(stations_with_vehicles, current_time_str):
    """
    Optimize charging schedule across all stations.
    Returns a summary of all stations' slot utilization.
    """
    schedule_summary = []

    for station_data in stations_with_vehicles:
        station_id = station_data["station_id"]
        total_slots = station_data["total_slots"]
        vehicles = station_data.get("vehicles", [])
        charging_rate = station_data.get("charging_rate_kw", 50)

        # Add charging rate to vehicles for calculation
        for v in vehicles:
            v["_charging_rate"] = charging_rate

        availability = get_slot_availability(
            station_id, vehicles, total_slots, current_time_str
        )

        utilization = (availability["occupied_slots"] / total_slots * 100
                       if total_slots > 0 else 0)

        schedule_summary.append({
            "station_id": station_id,
            "total_slots": total_slots,
            "occupied": availability["occupied_slots"],
            "available": availability["available_slots"],
            "queue_length": availability["queue_length"],
            "utilization_pct": round(utilization, 1),
            "estimated_wait_min": availability["estimated_wait_min"],
        })

    return schedule_summary
