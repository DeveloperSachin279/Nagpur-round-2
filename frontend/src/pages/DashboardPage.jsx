import { useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import EVInputPanel from '../components/EVInputPanel';
import StationCard from '../components/StationCard';
import RecommendedStation from '../components/RecommendedStation';
import EmergencyBanner from '../components/EmergencyBanner';
import TimeBreakdown from '../components/TimeBreakdown';
import LoadStatus from '../components/LoadStatus';
import AIExplanation from '../components/AIExplanation';
import MapView from '../components/MapView';
import { optimize, getExplanation } from '../api';

export default function DashboardPage({ onResultUpdate }) {
  const navigate = useNavigate();
  const [result, setResult] = useState(null);
  const [explanation, setExplanation] = useState(null);
  const [loading, setLoading] = useState(false);
  const [explainLoading, setExplainLoading] = useState(false);
  const [error, setError] = useState(null);
  const [selectedStation, setSelectedStation] = useState(null);
  const [userLocation, setUserLocation] = useState([23.2599, 77.4126]);

  const handleLocationChange = useCallback((lat, lon) => {
    setUserLocation([lat, lon]);
  }, []);

  const handleSubmit = useCallback(async (userInput) => {
    setLoading(true);
    setError(null);
    setExplanation(null);
    setSelectedStation(null);

    try {
      const data = await optimize(userInput);
      setResult(data);
      onResultUpdate?.(data);

      // Fetch AI explanation in background
      setExplainLoading(true);
      try {
        const explData = await getExplanation({
          recommended_station: data.recommendation.station,
          time_breakdown: data.recommendation.time_breakdown,
          charge_details: data.recommendation.charge_details,
          emergency_mode: data.emergency_mode,
        });
        setExplanation(explData);
      } catch (e) {
        console.error('Explanation error:', e);
        setExplanation({
          explanation: 'AI explanation unavailable. The recommendation is based on distance, wait time, charger speed, and battery urgency scoring.',
          source: 'fallback',
        });
      } finally {
        setExplainLoading(false);
      }
    } catch (e) {
      console.error('Optimization error:', e);
      setError(e.message || 'Failed to connect to backend. Make sure the server is running on port 8000.');
    } finally {
      setLoading(false);
    }
  }, [onResultUpdate]);

  const handleStationClick = (station) => {
    setSelectedStation(station);
  };

  const handleGoToDetails = (station) => {
    navigate(`/stations/${station.station_id}`, {
      state: { station, result }
    });
  };

  const handleBookClick = () => {
    if (recommendation) {
      navigate(`/stations/${recommendation.station.station_id}`, {
        state: { station: recommendation.station, result, autoBook: true }
      });
    }
  };

  const handleNavigateClick = () => {
    if (recommendation) {
      navigate(`/stations/${recommendation.station.station_id}`, {
        state: { station: recommendation.station, result, showNav: true }
      });
    }
  };

  const recommendation = result?.recommendation;
  const allStations = result?.all_stations;
  const emergencyMode = result?.emergency_mode;
  const batteryRange = result?.battery_range_km;
  const loadAnalysis = result?.load_analysis;

  return (
    <main className="max-w-[1600px] mx-auto px-4 sm:px-6 py-6">
      {/* Emergency Banner */}
      {emergencyMode && (
        <EmergencyBanner
          batteryLevel={recommendation?.charge_details?.current_battery_pct}
          range={batteryRange}
        />
      )}

      {/* Error Banner */}
      {error && (
        <div className="bg-accent-red/10 border border-accent-red/30 rounded-2xl p-4 mb-6 fade-in-up">
          <div className="flex items-center gap-3">
            <span className="text-2xl">❌</span>
            <div>
              <h3 className="text-sm font-bold text-accent-red">Connection Error</h3>
              <p className="text-xs text-text-secondary mt-1">{error}</p>
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Sidebar — Input Panel */}
        <div className="lg:col-span-3">
          <div className="lg:sticky lg:top-20">
            <EVInputPanel onSubmit={handleSubmit} loading={loading} onLocationChange={handleLocationChange} />
          </div>
        </div>

        {/* Center — Main Content */}
        <div className="lg:col-span-6 space-y-6">
          {/* Map */}
          <MapView
            stations={allStations}
            recommendedId={recommendation?.station?.station_id}
            selectedStation={selectedStation}
            userPosition={userLocation}
            batteryRange={batteryRange}
            onStationClick={handleStationClick}
            onGoToDetails={handleGoToDetails}
          />

          {/* Recommended Station */}
          {recommendation && (
            <RecommendedStation
              recommendation={recommendation}
              emergency={emergencyMode}
              onBook={handleBookClick}
              onNavigate={handleNavigateClick}
            />
          )}

          {/* AI Explanation */}
          {(explanation || explainLoading) && (
            <AIExplanation
              explanation={explanation}
              loading={explainLoading}
            />
          )}

          {/* Time Breakdown */}
          {recommendation && (
            <TimeBreakdown timeData={recommendation.time_breakdown} />
          )}

          {/* Load Status */}
          {loadAnalysis && (
            <LoadStatus loadAnalysis={loadAnalysis} />
          )}
        </div>

        {/* Right Sidebar — All Stations */}
        <div className="lg:col-span-3">
          <div className="lg:sticky lg:top-20">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-bold text-text-primary flex items-center gap-2">
                <span className="w-7 h-7 rounded-lg bg-accent-green/20 flex items-center justify-center text-xs">🏢</span>
                All Stations
              </h3>
              {allStations && (
                <span className="badge badge-blue text-[10px]">
                  {allStations.length} found
                </span>
              )}
            </div>

            {!allStations ? (
              <div className="glass-card-static p-8 text-center">
                <div className="text-4xl mb-3">🔍</div>
                <p className="text-sm text-text-muted">
                  Enter your EV details and search to see nearby charging stations
                </p>
              </div>
            ) : (
              <div className="space-y-3 max-h-[calc(100vh-120px)] overflow-y-auto pr-1">
                {allStations.map((station, i) => (
                  <StationCard
                    key={station.station_id}
                    station={station}
                    isRecommended={station.station_id === recommendation?.station?.station_id}
                    isSelected={selectedStation?.station_id === station.station_id}
                    onClick={handleStationClick}
                    onGoToDetails={handleGoToDetails}
                    index={i}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}
