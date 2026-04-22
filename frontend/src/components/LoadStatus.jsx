import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';

export default function LoadStatus({ loadAnalysis }) {
  if (!loadAnalysis) return null;

  const loads = loadAnalysis.station_loads || [];

  const chartData = loads.map(l => ({
    name: l.station_id,
    load: l.effective_load_pct,
    utilized: l.utilization_pct,
    level: l.load_level,
  }));

  const getBarColor = (level) => {
    if (level === 'critical') return '#ef4444';
    if (level === 'high') return '#f59e0b';
    if (level === 'moderate') return '#f59e0b';
    return '#10b981';
  };

  const CustomTooltip = ({ active, payload, label }) => {
    if (!active || !payload?.[0]) return null;
    const data = payload[0].payload;
    return (
      <div className="glass-card-static p-3 text-xs" style={{ minWidth: 140 }}>
        <div className="font-bold text-text-primary mb-1">{label}</div>
        <div className="text-text-secondary">Load: <span className="font-semibold text-text-primary">{data.load}%</span></div>
        <div className="text-text-secondary">Utilization: <span className="font-semibold text-text-primary">{data.utilized}%</span></div>
        <div className={`badge mt-1 ${
          data.level === 'critical' ? 'badge-red' :
          data.level === 'high' ? 'badge-amber' : 'badge-green'
        }`}>
          {data.level}
        </div>
      </div>
    );
  };

  return (
    <div className="glass-card-static p-5 fade-in-up">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-bold text-text-primary flex items-center gap-2">
          <span className="w-8 h-8 rounded-lg bg-accent-amber/20 flex items-center justify-center text-sm">📊</span>
          Station Load Status
        </h3>
        <span className={`badge ${
          loadAnalysis.system_status === 'critical' ? 'badge-red' : 'badge-green'
        }`}>
          System: {loadAnalysis.system_status}
        </span>
      </div>

      {/* Chart */}
      <div style={{ width: '100%', height: 200 }}>
        <ResponsiveContainer>
          <BarChart data={chartData} margin={{ top: 5, right: 5, left: -20, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#2a3550" strokeOpacity={0.3} />
            <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#94a3b8' }} />
            <YAxis domain={[0, 100]} tick={{ fontSize: 10, fill: '#94a3b8' }} />
            <Tooltip content={<CustomTooltip />} />
            <Bar dataKey="load" radius={[6, 6, 0, 0]} maxBarSize={40}>
              {chartData.map((entry, index) => (
                <Cell key={index} fill={getBarColor(entry.level)} fillOpacity={0.8} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Overloaded Warning */}
      {loadAnalysis.overloaded_stations?.length > 0 && (
        <div className="mt-3 bg-accent-red/10 border border-accent-red/30 rounded-xl p-3">
          <div className="text-xs font-semibold text-accent-red mb-1">
            ⚠️ Overloaded Stations Detected
          </div>
          {Object.entries(loadAnalysis.alternatives || {}).map(([sid, alt]) => (
            <div key={sid} className="text-xs text-text-secondary mt-1">
              {alt.message}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
