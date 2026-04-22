import { MapContainer, TileLayer, Marker, Popup, Circle, useMap } from 'react-leaflet';
import L from 'leaflet';
import { useEffect } from 'react';

// Fix default marker icon
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
});

// Custom station marker
function createStationIcon(isRecommended, loadLevel) {
  const color = isRecommended ? '#4A9E6E'
    : loadLevel === 'critical' ? '#C85A4A'
    : loadLevel === 'high' ? '#C8923A'
    : '#5A7EC8';

  return L.divIcon({
    className: '',
    html: `
      <div style="
        width: ${isRecommended ? 36 : 28}px;
        height: ${isRecommended ? 36 : 28}px;
        background: ${color};
        border: 3px solid white;
        border-radius: 50%;
        box-shadow: 0 2px ${isRecommended ? 10 : 6}px ${color}44;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: ${isRecommended ? 16 : 12}px;
        ${isRecommended ? 'animation: pulse 2s infinite;' : ''}
      ">⚡</div>
    `,
    iconSize: [isRecommended ? 36 : 28, isRecommended ? 36 : 28],
    iconAnchor: [isRecommended ? 18 : 14, isRecommended ? 18 : 14],
  });
}

// User location marker
const userIcon = L.divIcon({
  className: '',
  html: `
    <div style="
      width: 20px;
      height: 20px;
      background: #5A7EC8;
      border: 3px solid white;
      border-radius: 50%;
      box-shadow: 0 2px 8px rgba(90, 126, 200, 0.3);
    "></div>
  `,
  iconSize: [20, 20],
  iconAnchor: [10, 10],
});

function FitBounds({ stations, userPos }) {
  const map = useMap();

  useEffect(() => {
    if (stations?.length > 0) {
      const points = stations.map(s => [s.latitude, s.longitude]);
      if (userPos) points.push(userPos);
      const bounds = L.latLngBounds(points);
      map.fitBounds(bounds, { padding: [40, 40], maxZoom: 14 });
    }
  }, [stations, userPos, map]);

  return null;
}

function FocusStation({ selectedStation }) {
  const map = useMap();

  useEffect(() => {
    if (selectedStation) {
      map.flyTo([selectedStation.latitude, selectedStation.longitude], 15, {
        animate: true,
        duration: 1.5
      });
    }
  }, [selectedStation, map]);

  return null;
}

export default function MapView({ stations, recommendedId, selectedStation, userPosition, batteryRange, onStationClick, onGoToDetails }) {
  const center = userPosition || [23.2599, 77.4126];

  if (!stations || stations.length === 0) {
    return (
      <div className="glass-card-static p-5 flex items-center justify-center" style={{ height: 350 }}>
        <div className="text-center">
          <div className="text-4xl mb-2">🗺️</div>
          <p className="text-sm text-text-muted">Station map will appear after search</p>
        </div>
      </div>
    );
  }

  return (
    <div className="glass-card-static overflow-hidden" style={{ borderRadius: 16 }}>
      <div className="flex items-center justify-between px-5 py-3 border-b border-border">
        <h3 className="text-sm font-bold text-text-primary flex items-center gap-2">
          <span className="w-7 h-7 rounded-lg bg-accent-cyan/20 flex items-center justify-center text-xs">🗺️</span>
          Nearby Stations
        </h3>
        <div className="flex items-center gap-3 text-[10px]">
          <span className="flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-full bg-accent-green" /> Best
          </span>
          <span className="flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-full bg-accent-blue" /> Available
          </span>
          <span className="flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-full bg-accent-red" /> Overloaded
          </span>
        </div>
      </div>

      <MapContainer
        center={center}
        zoom={13}
        style={{ height: 320, width: '100%' }}
        zoomControl={false}
      >
        <TileLayer
          attribution='&copy; <a href="https://carto.com/">CARTO</a>'
          url="https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png"
        />

        <FitBounds stations={stations} userPos={center} />
        <FocusStation selectedStation={selectedStation} />

        {/* User Position */}
        <Marker position={center} icon={userIcon}>
          <Popup>
            <div style={{ color: '#2C2418' }}>
              <strong>📍 Your Location</strong>
              {batteryRange && <div style={{ marginTop: 4, fontSize: 12 }}>Range: {batteryRange} km</div>}
            </div>
          </Popup>
        </Marker>

        {/* Battery Range Circle */}
        {batteryRange && (
          <Circle
            center={center}
            radius={batteryRange * 1000}
            pathOptions={{
              color: '#5A7EC8',
              fillColor: '#5A7EC8',
              fillOpacity: 0.05,
              weight: 1,
              dashArray: '5 5',
            }}
          />
        )}

        {/* Station Markers */}
        {stations.map(station => {
          const isRec = station.station_id === recommendedId;
          const icon = createStationIcon(isRec, station.load_level);

          return (
            <Marker
              key={station.station_id}
              position={[station.latitude, station.longitude]}
              icon={icon}
            >
              <Popup>
                <div style={{ color: '#2C2418', minWidth: 160 }}>
                  <strong style={{ fontSize: 13 }}>
                    {isRec ? '★ ' : ''}{station.name}
                  </strong>
                  <div style={{ marginTop: 6, fontSize: 11, lineHeight: 1.6 }}>
                    📍 {station.distance_km?.toFixed(1)} km away<br/>
                    🔌 {station.available_slots}/{station.total_slots} slots<br/>
                    ⚡ {station.fast_chargers_available ?? station.fast_charger_count} fast chargers<br/>
                    🔋 {station.charging_rate_kw} kW<br/>
                    ⏱ {station.estimated_wait_min || 0} min wait
                  </div>
                  {isRec && (
                    <div style={{
                      marginTop: 6,
                      padding: '3px 8px',
                      background: 'rgba(74, 158, 110, 0.12)',
                      borderRadius: 6,
                      color: '#3D8A5C',
                      fontSize: 10,
                      fontWeight: 700,
                    }}>
                      ★ RECOMMENDED
                    </div>
                  )}
                  {onGoToDetails && (
                    <button
                      onClick={(e) => { e.stopPropagation(); onGoToDetails(station); }}
                      style={{
                        marginTop: 8,
                        width: '100%',
                        padding: '5px 10px',
                        background: 'linear-gradient(135deg, #5A7EC8, #7E6EB5)',
                        color: 'white',
                        border: 'none',
                        borderRadius: 8,
                        fontSize: 11,
                        fontWeight: 600,
                        cursor: 'pointer',
                      }}
                    >
                      View Details & Book →
                    </button>
                  )}
                </div>
              </Popup>
            </Marker>
          );
        })}
      </MapContainer>
    </div>
  );
}
