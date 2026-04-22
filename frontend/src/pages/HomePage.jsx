import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';

const BRANDS = ['Tata', 'Mahindra', 'Hyundai', 'MG', 'Kia', 'BYD', 'Ather', 'Ola', 'BMW', 'Custom'];
const TABS = ['Performance', 'Design', 'Safety', 'Tech', 'Charging'];
const TAB_ICONS = { Performance: '🏎️', Design: '✨', Safety: '🛡️', Tech: '⚙️', Charging: '⚡' };

const VEHICLE_DATA = {
  Kia: { name: 'EV6', year: 2026, range: '708 km', battery: '77.4 kWh', power: '168 kW', chargeTime: '10–80% in 18 min', desc: 'Kia EV6 — engineered for intelligent range and zero-range-anxiety charging.', subtitle: '2026 • SIGNATURE' },
  Tata: { name: 'Nexon EV', year: 2025, range: '465 km', battery: '40.5 kWh', power: '106 kW', chargeTime: '10–80% in 56 min', desc: "India's most loved EV with extended range and seamless charging.", subtitle: '2025 • EMPOWERED' },
  Hyundai: { name: 'IONIQ 5', year: 2026, range: '631 km', battery: '72.6 kWh', power: '160 kW', chargeTime: '10–80% in 18 min', desc: 'Experience the future of mobility with ultra-fast charging.', subtitle: '2026 • PREMIUM' },
  Mahindra: { name: 'XUV400', year: 2025, range: '456 km', battery: '39.4 kWh', power: '110 kW', chargeTime: '10–80% in 50 min', desc: 'Exhilarating performance meets intelligent electric mobility.', subtitle: '2025 • ELITE' },
  MG: { name: 'ZS EV', year: 2025, range: '461 km', battery: '50.3 kWh', power: '130 kW', chargeTime: '10–80% in 60 min', desc: 'Global EV SUV offering premium features and smart tech.', subtitle: '2025 • EXCLUSIVE' },
  BYD: { name: 'Seal', year: 2026, range: '650 km', battery: '82.5 kWh', power: '230 kW', chargeTime: '10–80% in 26 min', desc: 'Aerodynamic design with revolutionary blade battery technology.', subtitle: '2026 • PERFORMANCE' },
  BMW: { name: 'i4', year: 2026, range: '590 km', battery: '83.9 kWh', power: '250 kW', chargeTime: '10–80% in 31 min', desc: 'Pure electric dynamics and progressive design.', subtitle: '2026 • M SPORT' },
};

const FEATURES = [
  { icon: '🔋', title: 'Smart battery range', desc: "Every recommendation checks reachability using your EV's real-world range." },
  { icon: '⚡', title: 'AI ranking', desc: 'Groq AI blends distance, wait time, and speed into one decisive score per station.' },
  { icon: '📍', title: 'One-tap navigation', desc: 'Get optimal routes and slot reservations in under 30 seconds.' },
  { icon: '🛡️', title: 'Emergency mode', desc: 'Low battery? We switch strategy to nearest fast charger instantly.' },
];

export default function HomePage() {
  const navigate = useNavigate();
  const [selectedBrand, setSelectedBrand] = useState('Kia');
  const [selectedTab, setSelectedTab] = useState('Performance');
  const [visibleSections, setVisibleSections] = useState({});
  const sectionRefs = useRef({});

  const v = VEHICLE_DATA[selectedBrand] || {
    name: selectedBrand + ' EV', year: 2026, range: '500 km', battery: '60 kWh',
    power: '150 kW', chargeTime: '10–80% in 30 min',
    desc: `Intelligent routing and seamless charging with ${selectedBrand}.`,
    subtitle: '2026 • STANDARD',
  };

  // Scroll-triggered fade-in
  useEffect(() => {
    const obs = new IntersectionObserver(
      (entries) => entries.forEach((e) => {
        if (e.isIntersecting) setVisibleSections((p) => ({ ...p, [e.target.id]: true }));
      }),
      { threshold: 0.12 }
    );
    Object.values(sectionRefs.current).forEach((el) => el && obs.observe(el));
    return () => obs.disconnect();
  }, []);

  const ref = (id) => (el) => { sectionRefs.current[id] = el; };
  const vis = (id) => visibleSections[id]
    ? 'opacity-100 translate-y-0'
    : 'opacity-0 translate-y-10';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: 'calc(100vh - 60px)' }}>

      {/* ════════ Brand Bar ════════ */}
      <div style={{
        borderBottom: '1px solid var(--color-border)',
        background: 'var(--color-bg-primary)',
        position: 'relative', zIndex: 20,
      }}>
        <div style={{
          maxWidth: 1200, margin: '0 auto',
          padding: '12px 24px',
          display: 'flex', gap: 8, overflowX: 'auto',
          scrollbarWidth: 'none',
        }}>
          {BRANDS.map((b) => (
            <button
              key={b}
              onClick={() => setSelectedBrand(b)}
              style={{
                padding: '8px 20px',
                borderRadius: 999,
                fontSize: 14, fontWeight: 600,
                whiteSpace: 'nowrap',
                border: 'none', cursor: 'pointer',
                transition: 'all .25s ease',
                background: selectedBrand === b ? 'var(--color-text-primary)' : 'transparent',
                color: selectedBrand === b ? 'var(--color-bg-primary)' : 'var(--color-text-secondary)',
                boxShadow: selectedBrand === b ? '0 2px 8px rgba(0,0,0,.12)' : 'none',
              }}
              onMouseEnter={(e) => { if (selectedBrand !== b) e.target.style.background = 'var(--color-bg-input)'; }}
              onMouseLeave={(e) => { if (selectedBrand !== b) e.target.style.background = 'transparent'; }}
            >
              {b}
            </button>
          ))}
        </div>
      </div>

      {/* ════════ Hero Section ════════ */}
      <section style={{ maxWidth: 1200, margin: '0 auto', padding: '20px 24px 32px', width: '100%' }}>
        {/* Vehicle Title */}
        <p style={{
          fontSize: 16, fontWeight: 500,
          color: 'var(--color-text-muted)',
          marginBottom: 16,
        }}>
          {v.name} · {v.year}
        </p>

        {/* Three-column grid */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: '140px 1fr 260px',
          gap: 16,
          alignItems: 'start',
        }}>

          {/* ─ Left Tabs ─ */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {TABS.map((tab) => {
              const active = selectedTab === tab;
              return (
                <button
                  key={tab}
                  onClick={() => setSelectedTab(tab)}
                  style={{
                    display: 'flex', alignItems: 'center', gap: 10,
                    padding: '12px 16px',
                    borderRadius: 14,
                    border: active ? 'none' : '1px solid var(--color-border)',
                    background: active ? 'var(--color-text-primary)' : 'var(--color-bg-card)',
                    color: active ? 'var(--color-bg-primary)' : 'var(--color-text-secondary)',
                    fontWeight: 700, fontSize: 13,
                    cursor: 'pointer',
                    transition: 'all .25s ease',
                    textAlign: 'left',
                    boxShadow: active ? '0 4px 12px rgba(0,0,0,.1)' : 'none',
                  }}
                >
                  <span style={{ fontSize: 15 }}>{TAB_ICONS[tab]}</span>
                  {tab}
                </button>
              );
            })}
          </div>

          {/* ─ Center Hero Image ─ */}
          <div style={{
            position: 'relative',
            borderRadius: 24,
            overflow: 'hidden',
            border: '1px solid var(--color-border)',
            background: '#111',
            minHeight: 440,
          }}>
            {/* BG image */}
            <div style={{
              position: 'absolute', inset: 0,
              backgroundImage: "url('/hero_image.png')",
              backgroundSize: 'cover', backgroundPosition: 'center',
              transition: 'transform 6s ease-out',
            }}
              className="hero-bg-img"
            />
            {/* Dark overlay */}
            <div style={{
              position: 'absolute', inset: 0,
              background: 'linear-gradient(to top, rgba(0,0,0,.75) 0%, rgba(0,0,0,.2) 50%, rgba(0,0,0,.15) 100%)',
            }} />

            {/* Center text */}
            <div style={{
              position: 'relative', zIndex: 2,
              display: 'flex', flexDirection: 'column',
              alignItems: 'center', justifyContent: 'center',
              height: '100%', minHeight: 440,
              padding: '40px 24px', textAlign: 'center',
            }}>
              <p style={{
                fontSize: 12, fontWeight: 700,
                letterSpacing: '0.25em',
                color: 'rgba(255,255,255,.5)',
                textTransform: 'uppercase', marginBottom: 12,
              }}>
                {v.subtitle}
              </p>
              <h2
                key={v.name}
                className="scale-in"
                style={{
                  fontSize: 'clamp(60px, 10vw, 110px)',
                  fontWeight: 900, color: '#fff',
                  lineHeight: .9, letterSpacing: '-0.04em',
                  textShadow: '0 4px 30px rgba(0,0,0,.4)',
                }}
              >
                {v.name.toUpperCase()}
              </h2>
              <p className="slide-in-right" style={{
                marginTop: 20, fontSize: 15,
                color: 'rgba(255,255,255,.65)',
                maxWidth: 380, fontWeight: 500, lineHeight: 1.6,
              }}>
                {v.desc}
              </p>
            </div>

            {/* Floating Stat Badges */}
            <Badge top="16px" left="16px" label="Range" val={v.range} />
            <Badge top="16px" right="16px" label="Battery" val={v.battery} />
            <Badge bottom="16px" left="16px" label="Power" val={v.power} />
            <Badge bottom="16px" right="16px" label="Fast Charge" val={v.chargeTime} />
          </div>

          {/* ─ Right Column ─ */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>

            {/* Feature card (dark) */}
            <div style={{
              background: 'var(--color-text-primary)',
              color: 'var(--color-bg-primary)',
              borderRadius: 22, padding: 20,
              position: 'relative', overflow: 'hidden',
              display: 'flex', flexDirection: 'column',
            }}>
              {/* Glow blob */}
              <div style={{
                position: 'absolute', top: -40, right: -40,
                width: 120, height: 120,
                background: 'rgba(255,255,255,.04)',
                borderRadius: '50%', filter: 'blur(30px)',
                pointerEvents: 'none',
              }} />

              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
                <div style={{
                  width: 28, height: 28, borderRadius: '50%',
                  background: 'rgba(255,255,255,.1)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: 13,
                }}>✨</div>
                <span style={{ fontSize: 9, fontWeight: 700, letterSpacing: '0.15em', textTransform: 'uppercase', opacity: .55 }}>Feature</span>
              </div>

              <h3 style={{ fontSize: 20, fontWeight: 900, marginBottom: 8, lineHeight: 1.2 }}>Responsive drive</h3>
              <p style={{ fontSize: 12.5, opacity: .7, lineHeight: 1.6, marginBottom: 16 }}>
                {v.power} motor delivers smooth torque across the urban cycle — ideal for daily commutes and weekend runs.
              </p>

              {/* Mini stats */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 16 }}>
                <div style={{
                  background: 'rgba(255,255,255,.06)', borderRadius: 10,
                  padding: '8px 10px', border: '1px solid rgba(255,255,255,.08)',
                }}>
                  <p style={{ fontSize: 9, textTransform: 'uppercase', letterSpacing: '0.1em', opacity: .5, marginBottom: 2 }}>Range</p>
                  <p style={{ fontSize: 13, fontWeight: 700 }}>{v.range}</p>
                </div>
                <div style={{
                  background: 'rgba(255,255,255,.06)', borderRadius: 10,
                  padding: '8px 10px', border: '1px solid rgba(255,255,255,.08)',
                }}>
                  <p style={{ fontSize: 9, textTransform: 'uppercase', letterSpacing: '0.1em', opacity: .5, marginBottom: 2 }}>Battery</p>
                  <p style={{ fontSize: 13, fontWeight: 700 }}>{v.battery}</p>
                </div>
              </div>

              {/* Launch Dashboard */}
              <button
                onClick={() => navigate('/dashboard')}
                style={{
                  width: '100%', padding: '12px 16px',
                  borderRadius: 12,
                  background: 'rgba(255,255,255,.1)',
                  border: '1px solid rgba(255,255,255,.1)',
                  color: 'inherit', cursor: 'pointer',
                  display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                  fontWeight: 700, fontSize: 13,
                  transition: 'background .2s ease',
                }}
                onMouseEnter={(e) => { e.currentTarget.style.background = 'rgba(255,255,255,.2)'; }}
                onMouseLeave={(e) => { e.currentTarget.style.background = 'rgba(255,255,255,.1)'; }}
              >
                Launch Dashboard
                <span style={{ fontSize: 16 }}>→</span>
              </button>
            </div>

            {/* Accessories row */}
            <button
              style={{
                background: 'var(--color-bg-card)',
                border: '1px solid var(--color-border)',
                borderRadius: 16, padding: '14px 16px',
                display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                cursor: 'pointer', transition: 'border-color .2s ease',
                fontSize: 13, fontWeight: 700,
                color: 'var(--color-text-primary)',
              }}
              onMouseEnter={(e) => { e.currentTarget.style.borderColor = 'var(--color-warm-tan)'; }}
              onMouseLeave={(e) => { e.currentTarget.style.borderColor = 'var(--color-border)'; }}
            >
              <span style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <span style={{ opacity: .4, fontSize: 16 }}>+</span>
                ev-accessories
              </span>
              <span style={{ color: 'var(--color-text-muted)' }}>→</span>
            </button>
          </div>
        </div>
      </section>

      {/* ════════ Feature Highlights ════════ */}
      <section
        id="sec-features"
        ref={ref('sec-features')}
        style={{
          maxWidth: 1200, margin: '0 auto', width: '100%',
          padding: '48px 24px 32px',
          transition: 'all .7s ease-out',
        }}
        className={vis('sec-features')}
      >
        <p style={{
          color: 'var(--color-accent-green)',
          fontWeight: 700, fontSize: 11,
          letterSpacing: '0.15em', textTransform: 'uppercase',
          marginBottom: 8,
        }}>
          Feature Highlights
        </p>
        <h2 style={{
          fontSize: 'clamp(28px, 4vw, 44px)',
          fontWeight: 900,
          color: 'var(--color-text-primary)',
          letterSpacing: '-0.02em', lineHeight: 1.15,
          marginBottom: 32,
        }}>
          Designed for intelligent charging
        </h2>

        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(4, 1fr)',
          gap: 16,
        }}>
          {FEATURES.map((f, i) => (
            <div
              key={f.title}
              className="glass-card"
              style={{
                padding: 24,
                transition: `all .3s ease ${i * 60}ms`,
                cursor: 'default',
              }}
            >
              <div style={{
                width: 40, height: 40, borderRadius: '50%',
                background: 'var(--color-accent-green-glow)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                marginBottom: 16, fontSize: 17,
              }}>
                {f.icon}
              </div>
              <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 8, color: 'var(--color-text-primary)' }}>{f.title}</h3>
              <p style={{ fontSize: 13, color: 'var(--color-text-secondary)', lineHeight: 1.65 }}>{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ════════ CTA Banner ════════ */}
      <section
        id="sec-cta"
        ref={ref('sec-cta')}
        style={{
          maxWidth: 1200, margin: '0 auto', width: '100%',
          padding: '16px 24px 48px',
          transition: 'all .7s ease-out',
        }}
        className={vis('sec-cta')}
      >
        <div style={{
          position: 'relative',
          borderRadius: 28, overflow: 'hidden',
          minHeight: 340,
          display: 'flex', alignItems: 'flex-end',
          padding: 36,
          border: '1px solid var(--color-border)',
        }}>
          {/* BG */}
          <div style={{
            position: 'absolute', inset: 0,
            backgroundImage: "url('/banner_image.png')",
            backgroundSize: 'cover', backgroundPosition: 'center',
            transition: 'transform 12s ease-out',
          }} className="banner-bg-img" />
          <div style={{
            position: 'absolute', inset: 0,
            background: 'linear-gradient(to top, rgba(0,0,0,.82) 0%, rgba(0,0,0,.35) 55%, transparent 100%)',
          }} />

          {/* Text */}
          <div style={{ position: 'relative', zIndex: 2, maxWidth: 560 }}>
            <p style={{
              color: 'rgba(255,255,255,.6)',
              fontWeight: 700, fontSize: 11,
              letterSpacing: '0.15em', textTransform: 'uppercase',
              marginBottom: 10,
            }}>
              One Click To Charge
            </p>
            <h2 style={{
              fontSize: 'clamp(28px, 5vw, 52px)',
              fontWeight: 900, color: '#fff',
              lineHeight: 1.1, letterSpacing: '-0.02em',
              marginBottom: 16,
              textShadow: '0 2px 20px rgba(0,0,0,.3)',
            }}>
              Charge smarter.<br />Arrive worry-free.
            </h2>
            <p style={{
              color: 'rgba(255,255,255,.65)',
              fontSize: 15, lineHeight: 1.6,
              marginBottom: 24, maxWidth: 420,
            }}>
              Tell VoltRoute your battery and destination — we'll pick the best station and book your slot.
            </p>
            <button
              onClick={() => navigate('/dashboard')}
              style={{
                background: 'var(--color-accent-green)',
                color: '#fff', border: 'none',
                borderRadius: 999, padding: '13px 28px',
                fontWeight: 700, fontSize: 15,
                cursor: 'pointer',
                display: 'flex', alignItems: 'center', gap: 10,
                transition: 'all .3s ease',
                boxShadow: '0 4px 20px rgba(74,158,110,.3)',
              }}
              onMouseEnter={(e) => { e.currentTarget.style.transform = 'translateY(-2px)'; e.currentTarget.style.boxShadow = '0 6px 24px rgba(74,158,110,.4)'; }}
              onMouseLeave={(e) => { e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.boxShadow = '0 4px 20px rgba(74,158,110,.3)'; }}
            >
              Find best station <span style={{ fontSize: 18 }}>→</span>
            </button>
          </div>
        </div>
      </section>

      {/* ════════ Floating Pill ════════ */}
      <div style={{
        position: 'fixed', bottom: 20, left: 20, zIndex: 50,
        background: 'var(--color-bg-card)',
        border: '1px solid var(--color-accent-green)',
        borderRadius: 999, padding: '8px 16px',
        display: 'flex', alignItems: 'center', gap: 8,
        boxShadow: '0 4px 16px rgba(0,0,0,.1)',
        backdropFilter: 'blur(12px)',
      }}>
        <span style={{ fontSize: 14 }}>🚗</span>
        <span style={{ fontWeight: 700, fontSize: 13, color: 'var(--color-accent-green)' }}>{v.name}</span>
        <span style={{ fontSize: 13, color: 'var(--color-text-muted)' }}>{v.range}</span>
      </div>
    </div>
  );
}

/* ── Floating badge on hero image ── */
function Badge({ label, val, ...pos }) {
  return (
    <div
      className="fade-in-up"
      style={{
        position: 'absolute', ...pos,
        background: 'rgba(0,0,0,.55)',
        backdropFilter: 'blur(10px)',
        border: '1px solid rgba(255,255,255,.1)',
        borderRadius: 14, padding: '8px 14px',
        zIndex: 3,
      }}
    >
      <p style={{ fontSize: 9, fontWeight: 700, color: 'rgba(255,255,255,.45)', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 2 }}>{label}</p>
      <p style={{ fontSize: 15, fontWeight: 900, color: '#fff' }}>{val}</p>
    </div>
  );
}
