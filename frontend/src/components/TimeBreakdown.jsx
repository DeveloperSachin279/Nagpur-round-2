export default function TimeBreakdown({ timeData }) {
  if (!timeData) return null;

  const segments = [
    { label: 'Travel', value: timeData.travel_time_min, icon: '🚗', color: 'bg-accent-blue', textColor: 'text-accent-blue' },
    { label: 'Waiting', value: timeData.wait_time_min, icon: '⏳', color: 'bg-accent-amber', textColor: 'text-accent-amber' },
    { label: 'Charging', value: timeData.charging_time_min, icon: '⚡', color: 'bg-accent-green', textColor: 'text-accent-green' },
  ];

  const total = timeData.total_time_min || 1;

  return (
    <div className="glass-card-static p-5 fade-in-up">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-bold text-text-primary flex items-center gap-2">
          <span className="w-8 h-8 rounded-lg bg-accent-purple/20 flex items-center justify-center text-sm">⏱</span>
          Time Breakdown
        </h3>
        <div className="text-right">
          <div className="text-2xl font-black gradient-text">{total} min</div>
          <div className="text-[10px] text-text-muted uppercase tracking-wider">Total Time</div>
        </div>
      </div>

      {/* Visual Timeline */}
      <div className="h-4 rounded-full bg-bg-input overflow-hidden flex mb-4">
        {segments.map((seg, i) => (
          <div
            key={i}
            className={`${seg.color} h-full transition-all duration-1000 progress-animate ${
              i === 0 ? 'rounded-l-full' : ''
            } ${i === segments.length - 1 ? 'rounded-r-full' : ''}`}
            style={{
              width: `${(seg.value / total) * 100}%`,
              opacity: seg.value > 0 ? 1 : 0,
              animationDelay: `${i * 300}ms`
            }}
            title={`${seg.label}: ${seg.value} min`}
          />
        ))}
      </div>

      {/* Detail Cards */}
      <div className="grid grid-cols-3 gap-3">
        {segments.map((seg, i) => (
          <div key={i} className="bg-bg-input rounded-xl p-3 text-center">
            <div className="text-xl mb-1">{seg.icon}</div>
            <div className={`text-xl font-bold ${seg.textColor}`}>
              {seg.value}
              <span className="text-xs font-normal text-text-muted ml-0.5">min</span>
            </div>
            <div className="text-[10px] text-text-muted mt-0.5">{seg.label}</div>
            <div className="text-[10px] text-text-secondary">
              {((seg.value / total) * 100).toFixed(0)}%
            </div>
          </div>
        ))}
      </div>

      {/* Total Summary */}
      <div className="mt-4 bg-bg-input rounded-xl p-3 flex items-center justify-between">
        <span className="text-sm text-text-secondary">
          You'll be ready to go in:
        </span>
        <span className="text-lg font-bold text-accent-cyan">
          {total < 60
            ? `${total} minutes`
            : `${Math.floor(total / 60)}h ${Math.round(total % 60)}m`
          }
        </span>
      </div>
    </div>
  );
}
