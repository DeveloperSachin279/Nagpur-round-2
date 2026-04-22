import { useState, useEffect, useCallback } from 'react';
import { Routes, Route } from 'react-router-dom';
import Navbar from './components/Navbar';
import HomePage from './pages/HomePage';
import DashboardPage from './pages/DashboardPage';
import StationDetailsPage from './pages/StationDetailsPage';
import BookingsPage from './pages/BookingsPage';
import { getBookings } from './api';

export default function App() {
  const [theme, setTheme] = useState(() => {
    return localStorage.getItem('ev-theme') || 'light';
  });
  const [bookingCount, setBookingCount] = useState(0);
  const [vehicle, setVehicle] = useState(null);
  const [batteryRange, setBatteryRange] = useState(null);

  // Apply theme
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('ev-theme', theme);
  }, [theme]);

  // Fetch booking count
  const refreshBookingCount = useCallback(async () => {
    try {
      const data = await getBookings();
      setBookingCount(data.bookings?.length || 0);
    } catch {
      // Ignore - server may not be running
    }
  }, []);

  useEffect(() => {
    refreshBookingCount();
  }, [refreshBookingCount]);

  const toggleTheme = () => {
    setTheme(prev => prev === 'dark' ? 'light' : 'dark');
  };

  const handleResultUpdate = (data) => {
    setVehicle(data?.vehicle?.model_name || null);
    setBatteryRange(data?.battery_range_km ?? null);
  };

  return (
    <div className="min-h-screen bg-bg-primary">
      <Navbar
        bookingCount={bookingCount}
        vehicle={vehicle}
        batteryRange={batteryRange}
        theme={theme}
        onToggleTheme={toggleTheme}
      />

      <Routes>
        <Route
          path="/"
          element={<HomePage />}
        />
        <Route
          path="/dashboard"
          element={<DashboardPage onResultUpdate={handleResultUpdate} />}
        />
        <Route
          path="/stations/:stationId"
          element={
            <StationDetailsPage
              onBookingCreated={refreshBookingCount}
            />
          }
        />
        <Route
          path="/bookings"
          element={
            <BookingsPage
              onBookingChange={refreshBookingCount}
            />
          }
        />
      </Routes>

      {/* Footer */}
      <footer className="max-w-[1600px] mx-auto px-4 sm:px-6 mt-8 border-t border-border pt-6 pb-8">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <span className="text-xl">⚡</span>
            <span className="text-sm font-bold gradient-text">Smart EV Charging Decision Engine</span>
          </div>
          <p className="text-xs text-text-muted">
            AI-powered optimization • Real-time slot allocation • Emergency mode
          </p>
        </div>
      </footer>
    </div>
  );
}
