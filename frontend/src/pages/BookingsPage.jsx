import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { getBookings, cancelBooking } from '../api';

export default function BookingsPage({ onBookingChange }) {
  const navigate = useNavigate();
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [cancellingId, setCancellingId] = useState(null);

  useEffect(() => {
    fetchBookings();
  }, []);

  // Refresh on page focus
  useEffect(() => {
    const handleFocus = () => fetchBookings();
    window.addEventListener('focus', handleFocus);
    return () => window.removeEventListener('focus', handleFocus);
  }, []);

  async function fetchBookings() {
    try {
      setLoading(true);
      const data = await getBookings();
      setBookings(data.bookings || []);
    } catch (err) {
      console.error('Failed to load bookings:', err);
    } finally {
      setLoading(false);
    }
  }

  async function handleCancel(bookingId) {
    if (!confirm('Cancel this booking?')) return;
    try {
      setCancellingId(bookingId);
      await cancelBooking(bookingId);
      await fetchBookings();
      onBookingChange?.();
    } catch (err) {
      console.error('Cancel error:', err);
    } finally {
      setCancellingId(null);
    }
  }

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-12 flex justify-center">
        <div className="spinner" style={{ width: 40, height: 40 }} />
      </div>
    );
  }

  return (
    <main className="max-w-4xl mx-auto px-4 sm:px-6 py-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-2xl font-black text-text-primary flex items-center gap-3">
            <span className="w-10 h-10 rounded-xl bg-accent-purple/20 flex items-center justify-center text-lg">📋</span>
            Active Bookings
          </h2>
          <p className="text-sm text-text-muted mt-1">
            Manage your charging slot reservations
          </p>
        </div>
        {bookings.length > 0 && (
          <span className="badge badge-green">{bookings.length} active</span>
        )}
      </div>

      {/* Empty State */}
      {bookings.length === 0 ? (
        <div className="glass-card-static empty-state">
          <div className="empty-state-icon">📭</div>
          <div className="empty-state-title">No Active Bookings</div>
          <div className="empty-state-text">
            You haven't booked any charging slots yet. Head to the dashboard to find a station and book.
          </div>
          <button onClick={() => navigate('/')} className="btn-primary mt-6">
            🔍 Find a Station
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {bookings.map((booking, i) => (
            <div
              key={booking.booking_id}
              className="booking-card fade-in-up"
              style={{ animationDelay: `${i * 80}ms` }}
            >
              <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 mb-4">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-xs font-mono text-accent-blue font-bold">
                      {booking.booking_id}
                    </span>
                    <span className={`badge text-[10px] ${
                      booking.status === 'confirmed' ? 'badge-green' : 'badge-red'
                    }`}>
                      {booking.status === 'confirmed' ? '✓ Confirmed' : '✗ Cancelled'}
                    </span>
                  </div>
                  <h3 className="text-lg font-bold text-text-primary">{booking.station_name}</h3>
                </div>
                <div className="text-center bg-bg-input rounded-xl px-4 py-2">
                  <div className="text-2xl font-black text-accent-purple">#{booking.slot_number}</div>
                  <div className="text-[10px] text-text-muted">Slot</div>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4">
                <InfoCell label="Name" value={booking.user_name} />
                <InfoCell label="Phone" value={booking.phone} />
                <InfoCell label="Arrival" value={booking.expected_arrival} />
                <InfoCell label="End Time" value={booking.estimated_end_time} />
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mb-4">
                <InfoCell label="Vehicle" value={booking.vehicle_model} />
                <InfoCell label="Battery" value={`${booking.battery_level}% → ${booking.required_charge}%`} />
                <InfoCell label="Charge Rate" value={`${booking.charging_rate_kw} kW`} />
              </div>

              <div className="flex items-center justify-between">
                <span className="text-[10px] text-text-muted">
                  Booked at {booking.booked_at}
                </span>
                {booking.status === 'confirmed' && (
                  <button
                    onClick={() => handleCancel(booking.booking_id)}
                    disabled={cancellingId === booking.booking_id}
                    className="btn-danger"
                  >
                    {cancellingId === booking.booking_id ? 'Cancelling...' : '✗ Cancel Booking'}
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </main>
  );
}

function InfoCell({ label, value }) {
  return (
    <div className="bg-bg-input rounded-lg p-2.5">
      <div className="text-[10px] text-text-muted uppercase tracking-wider">{label}</div>
      <div className="text-sm font-semibold text-text-primary mt-0.5 truncate">{value}</div>
    </div>
  );
}
