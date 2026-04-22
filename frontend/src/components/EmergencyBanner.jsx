export default function EmergencyBanner({ batteryLevel, range }) {
  if (batteryLevel >= 15) return null;

  return (
    <div className="emergency-banner bg-gradient-to-r from-accent-red/8 via-accent-red/12 to-accent-red/8 border border-accent-red/30 rounded-2xl p-4 mb-6">
      <div className="flex items-center gap-4">
        <div className="flex-shrink-0">
          <div className="w-12 h-12 rounded-full bg-accent-red/15 flex items-center justify-center">
            <span className="text-2xl">⚡</span>
          </div>
        </div>
        <div className="flex-1">
          <h3 className="text-lg font-black text-accent-red tracking-wide">
            EMERGENCY MODE ACTIVATED
          </h3>
          <p className="text-sm text-accent-red/80 mt-0.5">
            Battery critically low at <span className="font-bold text-text-primary">{batteryLevel}%</span>
            {range !== undefined && (
              <> — Estimated range: <span className="font-bold text-text-primary">{range} km</span></>
            )}
          </p>
          <p className="text-xs text-accent-red/60 mt-1">
            Prioritizing nearest station with fast charger. Long-term optimization bypassed.
          </p>
        </div>
        <div className="flex-shrink-0 hidden sm:block">
          <div className="text-4xl font-black text-accent-red/40">
            {batteryLevel}%
          </div>
        </div>
      </div>
    </div>
  );
}
