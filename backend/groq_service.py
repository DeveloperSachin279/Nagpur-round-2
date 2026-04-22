"""
Smart EV Charging Decision Engine — Groq AI Explanation Service
Generates natural language explanations for charging decisions.
Falls back to rule-based explanation if Groq is unavailable.
"""
import os
from dotenv import load_dotenv

load_dotenv()

GROQ_API_KEY = os.getenv("GROQ_API_KEY", "")


def _build_prompt(decision_data):
    """Build a prompt for Groq to explain the decision."""
    station = decision_data.get("recommended_station", {})
    time_info = decision_data.get("time_breakdown", {})
    charge_info = decision_data.get("charge_details", {})
    emergency = decision_data.get("emergency_mode", False)

    prompt = f"""You are an intelligent EV charging assistant. Explain the following charging recommendation to the user in a clear, friendly, and concise manner (3-4 sentences max).

Decision Data:
- Recommended Station: {station.get('name', 'Unknown')}
- Distance: {station.get('distance_km', 0)} km
- Available Slots: {station.get('available_slots', 0)} / {station.get('total_slots', 0)}
- Fast Chargers Available: {station.get('fast_chargers_available', 0)}
- Charging Rate: {station.get('charging_rate_kw', 0)} kW
- User Battery Level: {charge_info.get('current_battery_pct', 0)}%
- Required Charge: {charge_info.get('required_charge_pct', 80)}%
- Emergency Mode: {'YES - CRITICAL' if emergency else 'No'}
- Travel Time: {time_info.get('travel_time_min', 0)} min
- Estimated Wait: {time_info.get('wait_time_min', 0)} min
- Charging Time: {time_info.get('charging_time_min', 0)} min
- Total Time: {time_info.get('total_time_min', 0)} min
- Station Load Level: {station.get('load_level', 'unknown')}
- Station Score: {station.get('score', 0)}

{'EMERGENCY: Battery is critically low! Emphasize urgency and why this station was chosen for emergency.' if emergency else ''}

Explain WHY this station was chosen over others. Be specific about the factors that made it the best choice. Use a helpful, reassuring tone."""

    return prompt


async def get_ai_explanation(decision_data):
    """
    Get AI-generated explanation using Groq API.
    Falls back to rule-based explanation on failure.
    """
    if not GROQ_API_KEY or GROQ_API_KEY == "your_key_here":
        return generate_fallback_explanation(decision_data)

    try:
        from groq import AsyncGroq

        client = AsyncGroq(api_key=GROQ_API_KEY)
        prompt = _build_prompt(decision_data)

        chat_completion = await client.chat.completions.create(
            messages=[
                {"role": "system", "content": "You are a smart EV charging assistant. Be concise and helpful."},
                {"role": "user", "content": prompt}
            ],
            model="llama-3.3-70b-versatile",
            temperature=0.7,
            max_tokens=300,
        )

        explanation = chat_completion.choices[0].message.content
        return {
            "explanation": explanation,
            "source": "groq_ai",
            "model": "llama-3.3-70b-versatile",
        }
    except Exception as e:
        print(f"Groq API error: {e}")
        return generate_fallback_explanation(decision_data)


def generate_fallback_explanation(decision_data):
    """Generate a rule-based explanation when Groq is unavailable."""
    station = decision_data.get("recommended_station", {})
    time_info = decision_data.get("time_breakdown", {})
    charge_info = decision_data.get("charge_details", {})
    emergency = decision_data.get("emergency_mode", False)

    name = station.get("name", "the recommended station")
    distance = station.get("distance_km", 0)
    available = station.get("available_slots", 0)
    fast = station.get("fast_chargers_available", 0)
    rate = station.get("charging_rate_kw", 0)
    wait = time_info.get("wait_time_min", 0)
    total = time_info.get("total_time_min", 0)
    battery = charge_info.get("current_battery_pct", 0)

    if emergency:
        explanation = (
            f"🚨 EMERGENCY MODE: Your battery is critically low at {battery}%! "
            f"We've selected {name} as it's the nearest station at just {distance} km away"
        )
        if fast > 0:
            explanation += f" with {fast} fast charger(s) available for rapid charging at {rate} kW."
        else:
            explanation += f" with charging available at {rate} kW."
        explanation += f" You'll be fully charged in approximately {total} minutes total. Head there immediately!"
    else:
        reasons = []
        if distance < 5:
            reasons.append(f"it's conveniently close at {distance} km")
        elif distance < 10:
            reasons.append(f"it's within easy reach at {distance} km")
        else:
            reasons.append(f"despite being {distance} km away, it offers the best overall value")

        if wait == 0:
            reasons.append("there's no waiting time")
        elif wait < 15:
            reasons.append(f"the wait time is minimal at just {wait} minutes")

        if fast > 0:
            reasons.append(f"it has {fast} fast charger(s) running at {rate} kW")

        if available > 0:
            reasons.append(f"{available} slot(s) are currently available")

        explanation = (
            f"✅ We recommend {name} because "
            + ", ".join(reasons) + ". "
            + f"Your total time including travel, waiting, and charging will be approximately {total} minutes."
        )

    return {
        "explanation": explanation,
        "source": "rule_based",
        "model": None,
    }
