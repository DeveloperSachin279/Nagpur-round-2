export default function RecommendedStation({ recommendation, emergency, onBook, onNavigate }) {
  if (!recommendation) return null;

  const station = recommendation.station;
  const slot = recommendation.slot_assignment;
  const time = recommendation.time_breakdown;
  const charge = recommendation.charge_details;

  return (
    <div className={`glass-card-static p-6 fade-in-up ${
      emergency ? 'border-accent-red/50' : 'border-accent-green/50'
    }`} style={{ borderWidth: 2 }}>
      {/* Header */}
      <div className="flex items-start justify-between mb-5">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className={`badge ${emergency ? 'badge-red' : 'badge-green'} text-xs`}>
              {emergency ? '🚨 EMERGENCY PICK' : '★ RECOMMENDED'}
            </span>
          </div>
          <h2 className="text-2xl font-black text-text-primary">{station.name}</h2>
          <p className="text-sm text-text-muted mt-1">{station.address}</p>
        </div>
        <div className={`text-center px-4 py-2 rounded-2xl ${
          emergency ? 'bg-accent-red/20' : 'bg-accent-green/20'
        }`}>
          <div className={`text-3xl font-black ${
            emergency ? 'text-accent-red' : 'text-accent-green'
          }`}>
            {station.score !== undefined ? (station.score * 100).toFixed(0) : '—'}
          </div>
          <div className="text-[10px] text-text-muted font-semibold uppercase tracking-wider">Score</div>
        </div>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-5">
        <MetricCard icon="📍" label="Distance" value={`${station.distance_km?.toFixed(1)} km`} sub={`${time.travel_time_min} min drive`} />
        <MetricCard icon="🔌" label="Slots" value={`${station.available_slots}/${station.total_slots}`} sub={station.available_slots > 0 ? 'Available now' : 'Queued'} color={station.available_slots > 0 ? 'green' : 'amber'} />
        <MetricCard icon="⚡" label="Fast Chargers" value={station.fast_chargers_available} sub={`${station.charging_rate_kw} kW`} color="cyan" />
        <MetricCard icon="⏱" label="Wait Time" value={`${time.wait_time_min} min`} sub={time.wait_time_min === 0 ? 'No queue!' : 'In queue'} color={time.wait_time_min === 0 ? 'green' : 'amber'} />
      </div>

      {/* Slot Assignment */}
      {slot && (
        <div className="bg-bg-input rounded-xl p-4 mb-5">
          <h4 className="text-xs font-semibold text-text-muted uppercase tracking-wider mb-3">
            Slot Assignment
          </h4>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <div className="text-xs text-text-muted">Slot #</div>
              <div className="text-lg font-bold text-accent-blue">{slot.slot_assigned}</div>
            </div>
            <div>
              <div className="text-xs text-text-muted">Start Time</div>
              <div className="text-lg font-bold text-text-primary">{slot.start_time}</div>
            </div>
            <div>
              <div className="text-xs text-text-muted">End Time</div>
              <div className="text-lg font-bold text-text-primary">{slot.end_time}</div>
            </div>
            <div>
              <div className="text-xs text-text-muted">Status</div>
              <div className={`badge text-xs mt-1 ${
                slot.status === 'immediate' ? 'badge-green' : 'badge-amber'
              }`}>
                {slot.status === 'immediate' ? '✓ Immediate' : '⏳ Queued'}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Charge Info */}
      <div className="bg-bg-input rounded-xl p-4">
        <h4 className="text-xs font-semibold text-text-muted uppercase tracking-wider mb-3">
          Charging Details
        </h4>
        <div className="flex items-center gap-4">
          <div className="flex-1">
            <div className="flex justify-between text-xs text-text-muted mb-1">
              <span>{charge.current_battery_pct}%</span>
              <span>{charge.required_charge_pct}%</span>
            </div>
            <div className="h-3 bg-bg-primary rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-accent-amber via-accent-green to-accent-cyan rounded-full progress-animate"
                style={{ width: `${charge.required_charge_pct}%` }}
              />
            </div>
          </div>
          <div className="text-right">
            <div className="text-lg font-bold text-accent-cyan">{charge.charge_needed_kwh} kWh</div>
            <div className="text-[10px] text-text-muted">at {charge.charging_rate_kw} kW</div>
          </div>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex gap-3 mt-5">
        <button
          onClick={onBook}
          className="btn-success flex-1 flex items-center justify-center gap-2 text-sm"
        >
          📅 Book Slot
        </button>
        <button
          onClick={onNavigate}
          className="btn-primary flex-1 flex items-center justify-center gap-2 text-sm"
        >
          🧭 Navigate
        </button>
      </div>
    </div>
  );
}

function MetricCard({ icon, label, value, sub, color = 'blue' }) {
  const colorMap = {
    blue: 'text-accent-blue',
    green: 'text-accent-green',
    amber: 'text-accent-amber',
    red: 'text-accent-red',
    cyan: 'text-accent-cyan',
  };

  return (
    <div className="bg-bg-input rounded-xl p-3">
      <div className="text-lg mb-1">{icon}</div>
      <div className={`text-xl font-bold ${colorMap[color]}`}>{value}</div>
      <div className="text-[10px] text-text-muted mt-0.5">{label}</div>
      {sub && <div className="text-[10px] text-text-secondary">{sub}</div>}
    </div>
  );
}
