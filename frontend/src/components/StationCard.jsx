export default function StationCard({ station, isRecommended, isSelected, onClick, onGoToDetails, index }) {
  const getLoadColor = () => {
    const level = station.load_level || 'low';
    if (level === 'critical') return { border: 'border-accent-red/60', badge: 'badge-red', text: 'Overloaded' };
    if (level === 'high') return { border: 'border-accent-amber/60', badge: 'badge-amber', text: 'High Load' };
    if (level === 'moderate') return { border: 'border-accent-amber/40', badge: 'badge-amber', text: 'Moderate' };
    return { border: 'border-accent-green/40', badge: 'badge-green', text: 'Low Load' };
  };

  const loadStyle = getLoadColor();
  const available = station.available_slots ?? 0;
  const total = station.total_slots ?? 0;
  const waitMin = station.estimated_wait_min ?? 0;

  return (
    <div
      onClick={() => onClick?.(station)}
      className={`glass-card p-4 cursor-pointer fade-in-up transition-all duration-300 ${
        isSelected ? 'border-accent-blue shadow-lg scale-[1.02] bg-bg-card-hover' : ''
      } ${
        isRecommended && !isSelected ? 'border-accent-green/60 glow-best' : ''
      }`}
      style={{ animationDelay: `${(index || 0) * 100}ms` }}
    >
      <div className="flex justify-between items-start mb-3">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            {isRecommended && (
              <span className="badge badge-green text-[10px]">★ BEST</span>
            )}
            <h3 className="text-sm font-bold text-text-primary truncate">
              {station.name}
            </h3>
          </div>
          <p className="text-xs text-text-muted truncate">{station.address}</p>
        </div>
        {station.score !== undefined && (
          <div className={`px-2.5 py-1 rounded-lg text-xs font-bold ${
            station.score > 0.7 ? 'bg-accent-green/20 text-accent-green' :
            station.score > 0.4 ? 'bg-accent-amber/20 text-accent-amber' :
            'bg-accent-red/20 text-accent-red'
          }`}>
            {(station.score * 100).toFixed(0)}
          </div>
        )}
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-3 gap-2 mb-3">
        <div className="bg-bg-input rounded-lg p-2 text-center">
          <div className={`text-base font-bold ${available > 0 ? 'text-accent-green' : 'text-accent-red'}`}>
            {available}/{total}
          </div>
          <div className="text-[10px] text-text-muted">Slots</div>
        </div>
        <div className="bg-bg-input rounded-lg p-2 text-center">
          <div className="text-base font-bold text-accent-cyan">
            {station.fast_chargers_available ?? station.fast_charger_count ?? 0}
          </div>
          <div className="text-[10px] text-text-muted">Fast ⚡</div>
        </div>
        <div className="bg-bg-input rounded-lg p-2 text-center">
          <div className="text-base font-bold text-accent-purple">
            {station.charging_rate_kw}
          </div>
          <div className="text-[10px] text-text-muted">kW</div>
        </div>
      </div>

      {/* Bottom Row */}
      <div className="flex items-center justify-between text-xs">
        <div className="flex items-center gap-3">
          {station.distance_km !== undefined && (
            <span className="text-text-secondary">
              📍 {station.distance_km.toFixed(1)} km
            </span>
          )}
          {waitMin > 0 ? (
            <span className="text-accent-amber">⏱ {waitMin} min wait</span>
          ) : (
            <span className="text-accent-green">✓ No wait</span>
          )}
        </div>
        <span className={`badge ${loadStyle.badge} text-[10px]`}>
          {loadStyle.text}
        </span>
      </div>

      {/* Overloaded Warning */}
      {station.is_overloaded && (
        <div className="mt-2 bg-accent-red/10 border border-accent-red/30 rounded-lg px-3 py-1.5 text-xs text-accent-red font-medium">
          ⚠️ Station overloaded — consider alternatives
        </div>
      )}

      {/* Selected Action */}
      {isSelected && (
        <div className="mt-3 pt-3 border-t border-border">
          <button
            onClick={(e) => { e.stopPropagation(); onGoToDetails?.(station); }}
            className="w-full py-2 bg-gradient-to-r from-accent-blue to-accent-purple text-white rounded-lg text-xs font-bold shadow-md hover:opacity-90 transition-opacity"
          >
            View Details & Book →
          </button>
        </div>
      )}
    </div>
  );
}
