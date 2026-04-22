import { useState } from 'react';

const EV_MODELS = [
  'Tata Nexon EV', 'Tata Nexon EV Max', 'Tata Tiago EV', 'Tata Punch EV',
  'MG ZS EV', 'MG Comet', 'Mahindra XUV400', 'Hyundai Kona',
  'Hyundai Ioniq 5', 'BYD Atto 3', 'BYD Seal', 'Citroen eC3',
  'Kia EV6', 'BMW iX1'
];

export default function EVInputPanel({ onSubmit, loading, onLocationChange }) {
  const [battery, setBattery] = useState(45);
  const [requiredCharge, setRequiredCharge] = useState(80);
  const [currentTime, setCurrentTime] = useState(
    new Date().toTimeString().slice(0, 5)
  );
  const [vehicleModel, setVehicleModel] = useState('Tata Nexon EV');
  const [urgency, setUrgency] = useState('normal');
  const [address, setAddress] = useState('Bhopal, MP');
  const [latitude, setLatitude] = useState(23.2599);
  const [longitude, setLongitude] = useState(77.4126);
  const [locationStatus, setLocationStatus] = useState('');

  const isEmergency = battery < 15;

  const handleGetCurrentLocation = () => {
    if (!navigator.geolocation) {
      setLocationStatus('error');
      return;
    }
    setLocationStatus('loading');
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const lat = position.coords.latitude;
        const lon = position.coords.longitude;
        setLatitude(lat);
        setLongitude(lon);
        onLocationChange?.(lat, lon);

        try {
          const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lon}`);
          const data = await res.json();
          if (data && data.address) {
            const city = data.address.city || data.address.town || data.address.village || data.address.suburb || 'Unknown Area';
            const state = data.address.state || '';
            setAddress(`${city}${state ? ', ' + state : ''}`);
          } else {
            setAddress(`${lat.toFixed(4)}, ${lon.toFixed(4)}`);
          }
        } catch (e) {
          setAddress(`${lat.toFixed(4)}, ${lon.toFixed(4)}`);
        }

        setLocationStatus('success');
        setTimeout(() => setLocationStatus(''), 3000);
      },
      (error) => {
        console.error("Error getting location:", error);
        setLocationStatus('error');
      }
    );
  };

  const handleAddressBlur = async () => {
    if (!address) return;
    // Don't search if it looks like coordinates
    if (address.match(/^[\d.-]+,\s*[\d.-]+$/)) return;
    
    setLocationStatus('loading');
    try {
      const res = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(address)}&limit=1`);
      const data = await res.json();
      if (data && data.length > 0) {
        const lat = parseFloat(data[0].lat);
        const lon = parseFloat(data[0].lon);
        setLatitude(lat);
        setLongitude(lon);
        onLocationChange?.(lat, lon);
        setLocationStatus('');
      } else {
        setLocationStatus('error');
      }
    } catch (e) {
      setLocationStatus('error');
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit({
      battery_level: battery,
      required_charge: requiredCharge,
      current_time: currentTime,
      vehicle_model: vehicleModel,
      urgency,
      latitude,
      longitude,
    });
  };

  const getBatteryColor = () => {
    if (battery < 15) return 'text-accent-red';
    if (battery < 40) return 'text-accent-amber';
    return 'text-accent-green';
  };

  const getBatteryBg = () => {
    if (battery < 15) return 'bg-accent-red';
    if (battery < 40) return 'bg-accent-amber';
    return 'bg-accent-green';
  };

  return (
    <div className="glass-card-static p-6">
      {/* Header */}
      <div className="flex items-center gap-3 mb-6">
        <div className="w-10 h-10 rounded-xl bg-accent-blue/20 flex items-center justify-center">
          <svg className="w-5 h-5 text-accent-blue" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" />
          </svg>
        </div>
        <div>
          <h2 className="text-lg font-bold text-text-primary">EV Input Panel</h2>
          <p className="text-xs text-text-muted">Enter your vehicle details</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        {/* Vehicle Model */}
        <div>
          <label className="block text-sm font-medium text-text-secondary mb-2">
            Vehicle Model
          </label>
          <select
            value={vehicleModel}
            onChange={(e) => setVehicleModel(e.target.value)}
            className="ev-input cursor-pointer"
          >
            {EV_MODELS.map(m => (
              <option key={m} value={m} className="bg-bg-card">{m}</option>
            ))}
          </select>
        </div>

        {/* Location */}
        <div>
          <label className="block text-sm font-medium text-text-secondary mb-2">
            Your Location
          </label>
          <div className="flex flex-col gap-2">
            <input
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              onBlur={handleAddressBlur}
              className="ev-input w-full"
              placeholder="e.g. Nagpur, MH"
            />
            <button
              type="button"
              onClick={handleGetCurrentLocation}
              disabled={locationStatus === 'loading'}
              className="py-2 px-4 rounded-xl text-xs font-bold bg-bg-input text-accent-blue border border-accent-blue/30 hover:bg-accent-blue/10 transition-colors flex items-center justify-center gap-2"
            >
              {locationStatus === 'loading' ? (
                <><div className="spinner" style={{ width: 14, height: 14, borderWidth: 2 }} /> Loading...</>
              ) : (
                '📍 Use Current Location'
              )}
            </button>
            {locationStatus === 'error' && (
              <span className="text-[10px] text-accent-red px-1">Failed to get location. Please allow permissions.</span>
            )}
            {locationStatus === 'success' && (
              <span className="text-[10px] text-accent-green px-1">Location updated successfully!</span>
            )}
          </div>
        </div>

        {/* Battery Level */}
        <div>
          <div className="flex justify-between items-center mb-2">
            <label className="text-sm font-medium text-text-secondary">
              Battery Level
            </label>
            <span className={`text-2xl font-bold ${getBatteryColor()}`}>
              {battery}%
            </span>
          </div>
          <input
            type="range"
            min="0"
            max="100"
            value={battery}
            onChange={(e) => setBattery(Number(e.target.value))}
            className="w-full"
          />
          {/* Battery bar */}
          <div className="mt-2 h-3 bg-bg-input rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-300 ${getBatteryBg()}`}
              style={{ width: `${battery}%` }}
            />
          </div>
          {isEmergency && (
            <div className="mt-2 flex items-center gap-2 text-accent-red text-xs font-semibold">
              <span className="inline-block w-2 h-2 rounded-full bg-accent-red animate-pulse" />
              Critical Battery — Emergency Mode will activate
            </div>
          )}
        </div>

        {/* Required Charge */}
        <div>
          <div className="flex justify-between items-center mb-2">
            <label className="text-sm font-medium text-text-secondary">
              Required Charge
            </label>
            <span className="text-lg font-semibold text-accent-cyan">{requiredCharge}%</span>
          </div>
          <input
            type="range"
            min={Math.max(battery + 1, 20)}
            max="100"
            value={requiredCharge}
            onChange={(e) => setRequiredCharge(Number(e.target.value))}
            className="w-full"
          />
        </div>

        {/* Current Time */}
        <div>
          <label className="block text-sm font-medium text-text-secondary mb-2">
            Current Time
          </label>
          <input
            type="time"
            value={currentTime}
            onChange={(e) => setCurrentTime(e.target.value)}
            className="ev-input"
          />
        </div>

        {/* Urgency */}
        <div>
          <label className="block text-sm font-medium text-text-secondary mb-2">
            Destination Urgency
          </label>
          <div className="grid grid-cols-2 gap-2">
            {['normal', 'urgent'].map(u => (
              <button
                key={u}
                type="button"
                onClick={() => setUrgency(u)}
                className={`py-2.5 px-4 rounded-xl text-sm font-semibold transition-all duration-200 capitalize ${
                  urgency === u
                    ? u === 'urgent'
                      ? 'bg-accent-red/20 text-accent-red border border-accent-red/50'
                      : 'bg-accent-blue/20 text-accent-blue border border-accent-blue/50'
                    : 'bg-bg-input text-text-muted border border-border hover:border-text-muted'
                }`}
              >
                {u === 'urgent' ? '🚨 ' : '🔋 '}{u}
              </button>
            ))}
          </div>
        </div>

        {/* Submit */}
        <button
          type="submit"
          disabled={loading}
          className={`w-full py-3.5 rounded-xl font-bold text-base transition-all duration-300 flex items-center justify-center gap-2 ${
            isEmergency
              ? 'btn-emergency'
              : 'btn-primary'
          }`}
        >
          {loading ? (
            <>
              <div className="spinner" style={{ width: 18, height: 18, borderWidth: 2 }} />
              Optimizing...
            </>
          ) : isEmergency ? (
            <>⚡ FIND NEAREST STATION NOW</>
          ) : (
            <>🔍 Find Best Station</>
          )}
        </button>
      </form>
    </div>
  );
}
