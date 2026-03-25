import { BrowserRouter, Routes, Route, NavLink, Navigate, useLocation } from 'react-router-dom';
import VesselsPage from './pages/VesselsPage';
import ServicesPage from './pages/ServicesPage';
import PortsPage from './pages/PortsPage';
import VesselSchedulesPage from './pages/VesselSchedulesPage';
import PortOfCallsPage from './pages/PortOfCallsPage';
import SlotOpeningsPage from './pages/SlotOpeningsPage';
import SailingsPage from './pages/linescape/SailingsPage';
import VesselTrackerPage from './pages/linescape/VesselTrackerPage';
import VoyagesPage from './pages/linescape/VoyagesPage';
import './styles.css';

const navItems = [
  { to: '/schedules',        label: 'Vessel Schedules', icon: '🗓️',  group: 'Local' },
  { to: '/slot-openings',    label: 'Slot Openings',    icon: '📦',  group: 'Local' },
  { to: '/vessels',          label: 'Vessels',          icon: '🚢',  group: 'Local' },
  { to: '/services',         label: 'Services',         icon: '🔗',  group: 'Local' },
  { to: '/ports',            label: 'Ports',            icon: '⚓',  group: 'Local' },
  { to: '/ls/sailings',      label: 'Sailings Search',  icon: '🌊',  group: 'Linescape' },
  { to: '/ls/vessel-tracker',label: 'Vessel Tracker',   icon: '📡',  group: 'Linescape' },
  { to: '/ls/voyages',       label: 'Voyage Schedules', icon: '🗺️',  group: 'Linescape' },
];

const pageTitles: Record<string, string> = {
  '/schedules':         'Vessel Schedules',
  '/slot-openings':     'Slot Openings',
  '/vessels':           'Vessels',
  '/services':          'Services',
  '/ports':             'Ports',
  '/ls/sailings':       'Sailings Search',
  '/ls/vessel-tracker': 'Vessel Tracker',
  '/ls/voyages':        'Voyage Schedules',
};

function TopBar() {
  const location = useLocation();
  const match = Object.keys(pageTitles).find(k => location.pathname.startsWith(k));
  const title = match ? pageTitles[match] : 'Capacity Planning';
  const item = navItems.find(n => location.pathname.startsWith(n.to));

  return (
    <header style={{
      height: 58,
      background: '#fff',
      borderBottom: '1px solid #e2e8f0',
      display: 'flex',
      alignItems: 'center',
      padding: '0 28px',
      gap: 12,
      flexShrink: 0,
      boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
    }}>
      {item && <span style={{ fontSize: 20 }}>{item.icon}</span>}
      <span style={{ fontSize: 17, fontWeight: 700, color: '#0f2744', letterSpacing: '-0.01em' }}>{title}</span>
      <span style={{ marginLeft: 'auto', fontSize: 12, color: '#94a3b8', fontWeight: 500 }}>
        Capacity Planning &amp; Tracking
      </span>
    </header>
  );
}

function Layout() {
  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: '#f0f4f8', fontFamily: 'Inter, system-ui, -apple-system, sans-serif' }}>
      {/* Sidebar */}
      <nav style={{
        width: 228,
        background: 'linear-gradient(180deg, #0a1929 0%, #0f2744 100%)',
        display: 'flex',
        flexDirection: 'column',
        flexShrink: 0,
        boxShadow: '2px 0 12px rgba(0,0,0,0.18)',
        zIndex: 10,
      }}>
        {/* Brand */}
        <div style={{
          padding: '22px 20px 20px',
          borderBottom: '1px solid rgba(255,255,255,0.08)',
          display: 'flex',
          alignItems: 'center',
          gap: 12,
        }}>
          <div style={{
            width: 38, height: 38,
            background: 'linear-gradient(135deg, #2563eb, #0891b2)',
            borderRadius: 10,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 20, flexShrink: 0,
            boxShadow: '0 2px 8px rgba(37,99,235,0.4)',
          }}>🚢</div>
          <div>
            <div style={{ fontSize: 15, fontWeight: 800, color: '#fff', letterSpacing: '-0.01em', lineHeight: 1.2 }}>CapPlan</div>
            <div style={{ fontSize: 11, color: '#60a5fa', marginTop: 1, fontWeight: 500 }}>Fleet & Slot Tracker</div>
          </div>
        </div>

        {/* Links — grouped */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '8px 0' }}>
          {(['Local', 'Linescape'] as const).map(group => (
            <div key={group}>
              <div style={{ padding: '12px 20px 4px', fontSize: 10, fontWeight: 700, color: '#475569', letterSpacing: '0.12em', textTransform: 'uppercase' }}>
                {group === 'Linescape' ? '🌐 Linescape API' : '📁 Local Data'}
              </div>
              <ul style={{ listStyle: 'none', margin: 0, padding: '0 10px' }}>
                {navItems.filter(n => n.group === group).map(item => (
                  <li key={item.to} style={{ marginBottom: 2 }}>
                    <NavLink
                      to={item.to}
                      style={({ isActive }) => ({
                        display: 'flex',
                        alignItems: 'center',
                        gap: 10,
                        padding: '9px 12px',
                        borderRadius: 8,
                        textDecoration: 'none',
                        fontSize: 13.5,
                        fontWeight: isActive ? 700 : 500,
                        color: isActive ? '#fff' : '#94a3b8',
                        background: isActive ? (group === 'Linescape' ? 'rgba(8,145,178,0.3)' : 'rgba(37,99,235,0.3)') : 'transparent',
                        boxShadow: isActive ? `inset 2px 0 0 ${group === 'Linescape' ? '#22d3ee' : '#3b82f6'}` : 'none',
                        transition: 'all 150ms ease',
                      })}
                    >
                      <span style={{ fontSize: 16, width: 20, textAlign: 'center', flexShrink: 0 }}>{item.icon}</span>
                      {item.label}
                    </NavLink>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {/* Footer */}
        <div style={{
          padding: '14px 20px',
          borderTop: '1px solid rgba(255,255,255,0.07)',
          fontSize: 11,
          color: '#475569',
          fontWeight: 500,
        }}>
          v1.0 · DCSA Standard
        </div>
      </nav>

      {/* Main content area */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
        <TopBar />
        <main style={{ flex: 1, padding: '24px 28px', overflowY: 'auto' }}>
          <div style={{
            background: '#fff',
            borderRadius: 12,
            padding: '24px 28px',
            boxShadow: '0 1px 4px rgba(0,0,0,0.06), 0 4px 16px rgba(0,0,0,0.04)',
            minHeight: 'calc(100vh - 58px - 48px)',
          }}>
            <Routes>
              <Route path="/" element={<Navigate to="/schedules" replace />} />
              <Route path="/vessels" element={<VesselsPage />} />
              <Route path="/services" element={<ServicesPage />} />
              <Route path="/ports" element={<PortsPage />} />
              <Route path="/schedules" element={<VesselSchedulesPage />} />
              <Route path="/schedules/:scheduleId/ports" element={<PortOfCallsPage />} />
              <Route path="/slot-openings" element={<SlotOpeningsPage />} />
              <Route path="/ls/sailings" element={<SailingsPage />} />
              <Route path="/ls/vessel-tracker" element={<VesselTrackerPage />} />
              <Route path="/ls/voyages" element={<VoyagesPage />} />
            </Routes>
          </div>
        </main>
      </div>
    </div>
  );
}

function App() {
  return (
    <BrowserRouter>
      <Layout />
    </BrowserRouter>
  );
}

export default App;
