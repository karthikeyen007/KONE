import { Outlet, NavLink } from 'react-router-dom';
import { LayoutDashboard, BarChart3, Bot, Building2, Bell, Wrench, Users, Sliders, Settings } from 'lucide-react';
import { useElevators } from '../context/ElevatorContext';
import { useState, useEffect } from 'react';

export default function Layout() {
  const { connected, alerts, summary } = useElevators();
  const [time, setTime] = useState(new Date());
  const [showTeamModal, setShowTeamModal] = useState(false);

  useEffect(() => {
    const t = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  const criticalCount = alerts.filter(a => a.severity === 'critical').length;

  return (
    <div className="app-layout">
      {/* Sidebar */}
      <aside className="sidebar">
        <div className="sidebar-logo">
          <div className="logo-mark">
            <div className="logo-icon">🏢</div>
            <div>
              <div className="logo-text">ElevateIQ</div>
              <div className="logo-sub">KONE MAINTENANCE AI</div>
            </div>
          </div>
        </div>

        <nav className="sidebar-nav">
          <div className="nav-section-label">Main</div>

          <NavLink to="/" end className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
            <LayoutDashboard className="nav-icon" size={18} />
            <span>Dashboard</span>
          </NavLink>

          <NavLink to="/analytics" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
            <BarChart3 className="nav-icon" size={18} />
            <span>Analytics</span>
          </NavLink>

          <NavLink to="/operations" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
            <Wrench className="nav-icon" size={18} />
            <span>Dispatch Hub</span>
          </NavLink>

          <div className="nav-section-label">AI Tools</div>

          <NavLink to="/copilot" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
            <Bot className="nav-icon" size={18} />
            <span>Maintenance Copilot</span>
          </NavLink>

          <NavLink to="/ai-sandbox" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
            <Sliders className="nav-icon" size={18} />
            <span>AI Sandbox</span>
          </NavLink>

          <div className="nav-section-label">Operations</div>

          <NavLink to="/tech-portal" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
            <Users className="nav-icon" size={18} />
            <span>Tech Workspace</span>
          </NavLink>

          <NavLink to="/sim-center" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
            <Settings className="nav-icon" size={18} />
            <span>Simulation Center</span>
          </NavLink>

          {criticalCount > 0 && (
            <>
              <div className="nav-section-label">Alerts</div>
              <div className="nav-item" style={{ color: 'var(--critical)', borderColor: 'rgba(255,71,87,0.2)', background: 'rgba(255,71,87,0.06)' }}>
                <Bell size={18} />
                <span>{criticalCount} Critical</span>
              </div>
            </>
          )}
        </nav>

        <div className="sidebar-footer">
          <button 
            onClick={() => setShowTeamModal(true)}
            style={{
              width: 'calc(100% - 24px)',
              margin: '0 12px 10px 12px',
              background: 'rgba(79, 127, 255, 0.08)',
              border: '1px solid var(--border)',
              borderRadius: 8,
              color: 'var(--accent-light)',
              padding: '6px 10px',
              fontSize: 11,
              fontWeight: 600,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 6,
              transition: 'all 0.2s'
            }}
            className="team-info-btn"
          >
            <Users size={12} /> Project Team Profiles
          </button>

          <div className="live-badge">
            <div className={`live-dot ${connected ? '' : 'disconnected'}`}
              style={!connected ? { background: 'var(--warning)', boxShadow: '0 0 6px var(--warning)', animation: 'none' } : {}}
            />
            <span>{connected ? 'Live Data' : 'Connecting...'}</span>
          </div>
          <div style={{ marginTop: 8, fontSize: 11, color: 'var(--text-muted)' }}>
            {summary.total} elevators · Chennai
          </div>
        </div>
      </aside>

      {/* Main */}
      <div className="main-content">
        <header className="topbar">
          <div>
            <div className="topbar-title">KONE ElevateIQ Platform</div>
            <div className="topbar-subtitle">Chennai Fleet — Predictive Maintenance</div>
          </div>
          <div className="topbar-right">
            <div className="time-display">{time.toLocaleTimeString('en-IN')}</div>
            {criticalCount > 0 && (
              <div style={{
                display: 'flex', alignItems: 'center', gap: 6,
                background: 'var(--critical-bg)', border: '1px solid rgba(255,71,87,0.3)',
                borderRadius: 8, padding: '4px 12px', fontSize: 12,
                color: 'var(--critical)', fontWeight: 600
              }}>
                <Bell size={13} />
                {criticalCount} Critical Alert{criticalCount > 1 ? 's' : ''}
              </div>
            )}
          </div>
        </header>

        <main className="page">
          <Outlet />
        </main>
      </div>

      {/* Team profiles glass modal overlay */}
      {showTeamModal && (
        <div style={{
          position: 'fixed', inset: 0, background: 'rgba(5,9,20,0.85)',
          backdropFilter: 'blur(10px)', zIndex: 1000, display: 'flex',
          alignItems: 'center', justifyContent: 'center', padding: 20
        }} onClick={() => setShowTeamModal(false)}>
          <div style={{
            background: 'var(--bg-card)', border: '1px solid var(--border)',
            borderRadius: 'var(--radius-lg)', padding: '30px 40px', width: '100%',
            maxWidth: 640, boxShadow: 'var(--shadow-glow)', position: 'relative'
          }} onClick={e => e.stopPropagation()}>
            <div style={{ textAlign: 'center', marginBottom: 24 }}>
              <h2 style={{ fontSize: 22, fontWeight: 800, background: 'linear-gradient(135deg, #fff, var(--accent-light))', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
                ElevateIQ Engineering Team
              </h2>
              <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 4 }}>
                KONE Fleet Maintenance & Operational Forecasting System (2-Member Project)
              </p>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20, marginBottom: 24 }}>
              <div style={{ background: 'var(--bg-surface)', border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: 20 }}>
                <div style={{ fontWeight: 700, color: 'var(--accent-light)', fontSize: 14 }}>Karthikeyan V</div>
                <div style={{ fontSize: 10, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: 0.5, marginTop: 4 }}>Systems Architect & Machine Learning Engineer</div>
                <p style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 12, lineHeight: 1.5 }}>
                  Architected the Express.js real-time telemetry pipelines and WebSocket data-mesh. Developed the physics-based degradation simulation equations and automated dispatch priority scheduling queues. Trained the RandomForest Classifier (99.9% accuracy) on 18,000 logs and built the FastAPI prediction microservice.
                </p>
              </div>

              <div style={{ background: 'var(--bg-surface)', border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: 20 }}>
                <div style={{ fontWeight: 700, color: '#22d989', fontSize: 14 }}>Guruprasath</div>
                <div style={{ fontSize: 10, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: 0.5, marginTop: 4 }}>Frontend Developer & UI/UX Designer</div>
                <p style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 12, lineHeight: 1.5 }}>
                  Designed the premium dark-theme interface with glassmorphic tokens, custom CSS layout engines, and Recharts analytics dashboard views. Integrated the interactive Chennai regional map, Three.js digital twins visualizer components, and built the live Technician Mobile Workspace simulation workflows.
                </p>
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'center' }}>
              <button
                onClick={() => setShowTeamModal(false)}
                style={{
                  background: 'var(--accent)', color: '#fff', border: 'none',
                  borderRadius: 8, padding: '8px 20px', fontWeight: 600,
                  cursor: 'pointer', fontSize: 12
                }}
              >
                Close Team Panel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
