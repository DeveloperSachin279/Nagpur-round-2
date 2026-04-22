import { NavLink, Link } from 'react-router-dom';

export default function Navbar({ bookingCount, vehicle, batteryRange, theme, onToggleTheme }) {
  return (
    <nav className="navbar">
      <div className="max-w-[1600px] mx-auto px-4 sm:px-6 py-3 flex items-center justify-between">
        {/* Logo */}
        <Link to="/" className="flex items-center gap-3 hover:opacity-80 transition-opacity">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-accent-blue to-accent-purple flex items-center justify-center shadow-lg">
            <span className="text-xl">⚡</span>
          </div>
          <div>
            <h1 className="text-lg font-black gradient-text tracking-tight">
              Smart EV Charging
            </h1>
            <p className="text-[10px] text-text-muted font-medium tracking-wider uppercase">
              AI-Powered Decision Engine
            </p>
          </div>
        </Link>

        {/* Nav Links */}
        <div className="flex items-center gap-1">
          <NavLink
            to="/"
            end
            className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
          >
            <span className="text-base">🏠</span>
            <span className="hidden sm:inline">Home</span>
          </NavLink>
          <NavLink
            to="/dashboard"
            end
            className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
          >
            <span className="text-base">🏠</span>
            <span className="hidden sm:inline">Dashboard</span>
          </NavLink>
          <NavLink
            to="/bookings"
            className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
          >
            <span className="text-base">📋</span>
            <span className="hidden sm:inline">Bookings</span>
            {bookingCount > 0 && (
              <span className="booking-badge">{bookingCount}</span>
            )}
          </NavLink>
        </div>

        {/* Right Side */}
        <div className="flex items-center gap-3">
          {vehicle && (
            <div className="hidden md:flex items-center gap-2 bg-bg-input rounded-xl px-3 py-1.5">
              <span className="text-sm">🚗</span>
              <span className="text-xs text-text-secondary font-medium">{vehicle}</span>
            </div>
          )}
          {batteryRange !== undefined && batteryRange !== null && (
            <div className="badge badge-blue text-xs hidden sm:flex">
              🔋 Range: {batteryRange} km
            </div>
          )}

          {/* Theme Toggle */}
          <button
            onClick={onToggleTheme}
            className="theme-toggle"
            aria-label="Toggle theme"
            title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          >
            <div className="theme-toggle-knob">
              {theme === 'dark' ? '🌙' : '☀️'}
            </div>
          </button>
        </div>
      </div>
    </nav>
  );
}
