import { useState, useEffect } from 'react';
import { useParams, useLocation, useNavigate } from 'react-router-dom';
import { getStationDetail, navigateToStation, bookSlot } from '../api';

export default function StationDetailsPage({ onBookingCreated }) {
  const { stationId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();

  const passedStation = location.state?.station;
  const passedResult = location.state?.result;
  const autoBook = location.state?.autoBook;
  const showNav = location.state?.showNav;

  const [stationData, setStationData] = useState(null);
  const [slotGrid, setSlotGrid] = useState([]);
  const [navData, setNavData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [navLoading, setNavLoading] = useState(false);
  const [showBookingForm, setShowBookingForm] = useState(autoBook || false);
  const [showNavSection, setShowNavSection] = useState(showNav || false);
  const [bookingSuccess, setBookingSuccess] = useState(null);
  const [bookingLoading, setBookingLoading] = useState(false);

  // Booking form state
  const [userName, setUserName] = useState('');
  const [phone, setPhone] = useState('');
  const [arrivalTime, setArrivalTime] = useState(
    new Date(Date.now() + 20 * 60000).toTimeString().slice(0, 5)
  );

  useEffect(() => {
    fetchStation();
  }, [stationId]);

  useEffect(() => {
    if (showNavSection && !navData) {
      fetchNavigation();
    }
  }, [showNavSection]);

  async function fetchStation() {
    try {
      setLoading(true);
      const data = await getStationDetail(stationId);
      setStationData(data.station);
      setSlotGrid(data.slot_grid || []);
    } catch (err) {
      console.error('Failed to load station:', err);
    } finally {
      setLoading(false);
    }
  }

  async function fetchNavigation() {
    try {
      setNavLoading(true);
      const data = await navigateToStation({
        station_id: stationId,
        user_lat: 23.2599,
        user_lon: 77.4126,
      });
      setNavData(data);
    } catch (err) {
      console.error('Navigation error:', err);
    } finally {
      setNavLoading(false);
    }
  }

  async function handleBooking(e) {
    e.preventDefault();
    if (!stationData) return;

    const slotAssignment = passedResult?.recommendation?.slot_assignment;
    const chargeDetails = passedResult?.recommendation?.charge_details;

    try {
      setBookingLoading(true);
      const res = await bookSlot({
        station_id: stationId,
        station_name: stationData.name,
        slot_number: slotAssignment?.slot_assigned || 1,
        user_name: userName,
        phone: phone,
        vehicle_model: passedResult?.vehicle?.model_name || 'Tata Nexon EV',
        expected_arrival: arrivalTime,
        battery_level: chargeDetails?.current_battery_pct || 45,
        required_charge: chargeDetails?.required_charge_pct || 80,
        charging_rate_kw: stationData.charging_rate_kw,
        estimated_charge_time_min: passedResult?.recommendation?.time_breakdown?.charging_time_min || 30,
      });
      setBookingSuccess(res.booking);
      onBookingCreated?.();
    } catch (err) {
      console.error('Booking error:', err);
    } finally {
      setBookingLoading(false);
    }
  }

  const station = stationData || passedStation;

  if (loading && !station) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-12 flex justify-center">
        <div className="spinner" style={{ width: 40, height: 40 }} />
      </div>
    );
  }

  if (!station) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-12 text-center">
        <div className="text-4xl mb-4">😕</div>
        <h2 className="text-xl font-bold text-text-primary">Station not found</h2>
        <button onClick={() => navigate('/')} className="btn-primary mt-6">
          Back to Dashboard
        </button>
      </div>
    );
  }

  return (
    <main className="max-w-5xl mx-auto px-4 sm:px-6 py-6 space-y-6">
      {/* Back Button */}
      <button
        onClick={() => navigate('/')}
        className="flex items-center gap-2 text-sm font-medium text-text-muted hover:text-text-primary transition-colors"
      >
        ← Back to Dashboard
      </button>

      {/* Station Header */}
      <div className="glass-card-static p-6 fade-in-up">
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
          <div>
            <h2 className="text-2xl font-black text-text-primary">{station.name}</h2>
            <p className="text-sm text-text-muted mt-1">{station.address}</p>
            <div className="flex flex-wrap gap-2 mt-3">
              <span className="badge badge-blue">⚡ {station.charging_rate_kw} kW</span>
              <span className={`badge ${station.available_slots > 0 ? 'badge-green' : 'badge-red'}`}>
                🔌 {station.available_slots}/{station.total_slots} slots
              </span>
              <span className="badge badge-cyan">
                🚀 {station.fast_chargers_available ?? station.fast_charger_count} fast chargers
              </span>
            </div>
          </div>
          {station.score !== undefined && (
            <div className="text-center px-5 py-3 rounded-2xl bg-accent-green/10">
              <div className="text-3xl font-black text-accent-green">
                {(station.score * 100).toFixed(0)}
              </div>
              <div className="text-[10px] text-text-muted font-semibold uppercase tracking-wider">Score</div>
            </div>
          )}
        </div>

        {/* Key Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-5">
          <StatBox icon="📍" label="Distance" value={`${station.distance_km?.toFixed(1) || '?'} km`} color="blue" />
          <StatBox icon="⏱" label="Wait Time" value={`${station.estimated_wait_min || 0} min`} color={station.estimated_wait_min === 0 ? 'green' : 'amber'} />
          <StatBox icon="🔌" label="Available" value={`${station.available_slots}/${station.total_slots}`} color={station.available_slots > 0 ? 'green' : 'red'} />
          <StatBox icon="👥" label="Vehicles" value={station.vehicles_charging ?? 0} color="purple" />
        </div>
      </div>

      {/* Slot Grid */}
      {slotGrid.length > 0 && (
        <div className="glass-card-static p-6 fade-in-up" style={{ animationDelay: '100ms' }}>
          <h3 className="text-sm font-bold text-text-primary flex items-center gap-2 mb-4">
            <span className="w-7 h-7 rounded-lg bg-accent-purple/20 flex items-center justify-center text-xs">🔌</span>
            Slot Availability
          </h3>
          <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-8 gap-2">
            {slotGrid.map(slot => (
              <div
                key={slot.slot_number}
                className={`slot-cell ${slot.is_occupied ? 'occupied' : 'available'} ${slot.is_fast_charger ? 'fast' : ''}`}
                title={slot.is_occupied ? `Occupied: ${slot.vehicle_model || 'Vehicle'}` : 'Available'}
              >
                <span className="text-base">{slot.is_occupied ? '🚗' : '✓'}</span>
                <span className="text-[10px] mt-0.5">#{slot.slot_number}</span>
                {slot.is_fast_charger && <span className="text-[8px] text-accent-cyan">FAST</span>}
              </div>
            ))}
          </div>
          <div className="flex gap-4 mt-3 text-[10px] text-text-muted">
            <span className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-accent-green/20 border border-accent-green/30" /> Available</span>
            <span className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-accent-red/20 border border-accent-red/30" /> Occupied</span>
            <span className="flex items-center gap-1"><span className="w-3 h-3 rounded border border-dashed border-accent-cyan/30" /> Fast Charger</span>
          </div>
        </div>
      )}

      {/* Action Buttons */}
      {!bookingSuccess && (
        <div className="flex gap-3 fade-in-up" style={{ animationDelay: '200ms' }}>
          <button
            onClick={() => { setShowBookingForm(true); setShowNavSection(false); }}
            className={`btn-success flex-1 flex items-center justify-center gap-2 ${showBookingForm ? 'opacity-70' : ''}`}
          >
            📅 Book Slot
          </button>
          <button
            onClick={() => { setShowNavSection(true); setShowBookingForm(false); }}
            className={`btn-primary flex-1 flex items-center justify-center gap-2 ${showNavSection ? 'opacity-70' : ''}`}
          >
            🧭 Navigate
          </button>
        </div>
      )}

      {/* Booking Form */}
      {showBookingForm && !bookingSuccess && (
        <div className="glass-card-static p-6 fade-in-up">
          <h3 className="text-sm font-bold text-text-primary flex items-center gap-2 mb-5">
            <span className="w-7 h-7 rounded-lg bg-accent-green/20 flex items-center justify-center text-xs">📅</span>
            Book a Charging Slot
          </h3>
          <form onSubmit={handleBooking} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-text-secondary mb-1.5">Your Name</label>
                <input
                  type="text"
                  value={userName}
                  onChange={e => setUserName(e.target.value)}
                  placeholder="Enter your name"
                  className="ev-input"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-text-secondary mb-1.5">Phone Number</label>
                <input
                  type="tel"
                  value={phone}
                  onChange={e => setPhone(e.target.value)}
                  placeholder="Enter phone number"
                  className="ev-input"
                  required
                />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-text-secondary mb-1.5">Expected Arrival Time</label>
              <input
                type="time"
                value={arrivalTime}
                onChange={e => setArrivalTime(e.target.value)}
                className="ev-input"
                required
              />
            </div>

            {/* Auto-filled info */}
            <div className="bg-bg-input rounded-xl p-4">
              <div className="text-xs font-semibold text-text-muted uppercase tracking-wider mb-2">Auto-filled Details</div>
              <div className="grid grid-cols-2 gap-2 text-xs text-text-secondary">
                <div>Station: <span className="font-medium text-text-primary">{station.name}</span></div>
                <div>Vehicle: <span className="font-medium text-text-primary">{passedResult?.vehicle?.model_name || 'Tata Nexon EV'}</span></div>
                <div>Charging Rate: <span className="font-medium text-text-primary">{station.charging_rate_kw} kW</span></div>
                <div>Slot: <span className="font-medium text-text-primary">#{passedResult?.recommendation?.slot_assignment?.slot_assigned || 1}</span></div>
              </div>
            </div>

            <div className="flex gap-3">
              <button type="submit" disabled={bookingLoading} className="btn-success flex-1 flex items-center justify-center gap-2">
                {bookingLoading ? (
                  <><div className="spinner" style={{ width: 16, height: 16, borderWidth: 2 }} /> Booking...</>
                ) : (
                  <>✓ Confirm Booking</>
                )}
              </button>
              <button type="button" onClick={() => setShowBookingForm(false)} className="btn-secondary">
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Booking Success */}
      {bookingSuccess && (
        <div className="glass-card-static p-6 text-center fade-in-up border-2 border-accent-green/50">
          <div className="success-check text-6xl mb-4">✅</div>
          <h3 className="text-xl font-black text-accent-green mb-1">Booking Confirmed!</h3>
          <p className="text-sm text-text-muted mb-4">Your charging slot has been reserved</p>

          <div className="bg-bg-input rounded-xl p-4 text-left space-y-2 mb-5">
            <div className="flex justify-between text-sm">
              <span className="text-text-muted">Booking ID</span>
              <span className="font-bold text-accent-blue">{bookingSuccess.booking_id}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-text-muted">Station</span>
              <span className="font-medium text-text-primary">{bookingSuccess.station_name}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-text-muted">Slot</span>
              <span className="font-medium text-text-primary">#{bookingSuccess.slot_number}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-text-muted">Arrival</span>
              <span className="font-medium text-text-primary">{bookingSuccess.expected_arrival}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-text-muted">End Time</span>
              <span className="font-medium text-text-primary">{bookingSuccess.estimated_end_time}</span>
            </div>
          </div>

          <div className="flex gap-3 justify-center">
            <button onClick={() => navigate('/bookings')} className="btn-primary">
              View Bookings
            </button>
            <button onClick={() => navigate('/')} className="btn-secondary">
              Back to Dashboard
            </button>
          </div>
        </div>
      )}

      {/* Navigation Section */}
      {showNavSection && (
        <div className="glass-card-static p-6 fade-in-up">
          <h3 className="text-sm font-bold text-text-primary flex items-center gap-2 mb-4">
            <span className="w-7 h-7 rounded-lg bg-accent-blue/20 flex items-center justify-center text-xs">🧭</span>
            Navigation to {station.name}
          </h3>

          {navLoading ? (
            <div className="flex items-center gap-3 py-6 justify-center">
              <div className="spinner" />
              <span className="text-sm text-text-secondary">Loading directions...</span>
            </div>
          ) : navData ? (
            <div>
              <div className="grid grid-cols-2 gap-3 mb-5">
                <div className="bg-bg-input rounded-xl p-3 text-center">
                  <div className="text-2xl font-bold text-accent-blue">{navData.distance_km} km</div>
                  <div className="text-[10px] text-text-muted">Distance</div>
                </div>
                <div className="bg-bg-input rounded-xl p-3 text-center">
                  <div className="text-2xl font-bold text-accent-cyan">{navData.travel_time_min} min</div>
                  <div className="text-[10px] text-text-muted">Travel Time</div>
                </div>
              </div>

              <div className="space-y-0">
                {navData.directions?.map(dir => (
                  <div key={dir.step} className="direction-step">
                    <div className="direction-step-number">{dir.step}</div>
                    <div className="flex-1">
                      <div className="text-sm text-text-primary font-medium">{dir.instruction}</div>
                      {dir.distance_km > 0 && (
                        <div className="text-xs text-text-muted mt-0.5">{dir.distance_km} km</div>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              <a
                href={navData.maps_url}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-primary mt-5 w-full flex items-center justify-center gap-2 text-center block"
              >
                🗺️ Open in Google Maps
              </a>
            </div>
          ) : (
            <button onClick={fetchNavigation} className="btn-primary w-full">
              Load Directions
            </button>
          )}
        </div>
      )}
    </main>
  );
}

function StatBox({ icon, label, value, color = 'blue' }) {
  const colorMap = {
    blue: 'text-accent-blue',
    green: 'text-accent-green',
    amber: 'text-accent-amber',
    red: 'text-accent-red',
    cyan: 'text-accent-cyan',
    purple: 'text-accent-purple',
  };

  return (
    <div className="bg-bg-input rounded-xl p-3 text-center">
      <div className="text-lg mb-1">{icon}</div>
      <div className={`text-xl font-bold ${colorMap[color]}`}>{value}</div>
      <div className="text-[10px] text-text-muted mt-0.5">{label}</div>
    </div>
  );
}
