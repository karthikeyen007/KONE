import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useElevators } from '../context/ElevatorContext';
import ElevatorCard from '../components/ElevatorCard';
import AlertFeed from '../components/AlertFeed';
import { Building2, CheckCircle, AlertTriangle, XCircle, Activity } from 'lucide-react';

export default function Dashboard() {
  const { elevators, summary, regions = [], loading } = useElevators();
  const navigate = useNavigate();
  const [filter, setFilter] = useState('all');
  const [selectedRegion, setSelectedRegion] = useState(null);
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    let result = elevators;
    if (filter !== 'all') result = result.filter(e => e.status === filter);
    if (selectedRegion) result = result.filter(e => e.region === selectedRegion);
    if (search) result = result.filter(e =>
      e.elevator_id.toLowerCase().includes(search.toLowerCase()) ||
      e.building?.toLowerCase().includes(search.toLowerCase())
    );
    return result;
  }, [elevators, filter, selectedRegion, search]);

  const warningQueue = useMemo(() => {
    return elevators
      .filter(e => e.status === 'warning' || (e.operations && e.operations.type === 'preventive'))
      .sort((a, b) => a.health_score - b.health_score);
  }, [elevators]);

  if (loading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '60vh', flexDirection: 'column', gap: 16 }}>
        <div className="spinner" style={{ width: 40, height: 40 }} />
        <div style={{ color: 'var(--text-secondary)', fontSize: 14 }}>Connecting to ElevateIQ backend...</div>
        <div style={{ color: 'var(--text-muted)', fontSize: 12 }}>Make sure the backend server is running on port 5000</div>
      </div>
    );
  }

  return (
    <>
      {/* KPI Cards */}
      <div className="kpi-grid">
        <div className="kpi-card total">
          <div className="kpi-icon"><Building2 size={20} /></div>
          <div className="kpi-value">{summary.total || 0}</div>
          <div className="kpi-label">Total Elevators</div>
          <div className="kpi-sublabel">Chennai Fleet</div>
        </div>
        <div className="kpi-card healthy">
          <div className="kpi-icon"><CheckCircle size={20} /></div>
          <div className="kpi-value">{summary.healthy || 0}</div>
          <div className="kpi-label">Healthy</div>
          <div className="kpi-sublabel">Health score &gt; 75%</div>
        </div>
        <div className="kpi-card warning">
          <div className="kpi-icon"><AlertTriangle size={20} /></div>
          <div className="kpi-value">{summary.warning || 0}</div>
          <div className="kpi-label">Warning</div>
          <div className="kpi-sublabel">Needs monitoring</div>
        </div>
        <div className="kpi-card critical">
          <div className="kpi-icon"><XCircle size={20} /></div>
          <div className="kpi-value">{summary.critical || 0}</div>
          <div className="kpi-label">Critical</div>
          <div className="kpi-sublabel">Immediate action needed</div>
        </div>
        <div className="kpi-card total" style={{ '--accent': '#7c3aed', '--accent-light': '#a78bfa', '--accent-glow': 'rgba(124,58,237,0.2)' }}>
          <div className="kpi-icon" style={{ background: 'rgba(124,58,237,0.15)', color: '#a78bfa' }}>
            <Activity size={20} />
          </div>
          <div className="kpi-value" style={{ color: '#a78bfa' }}>{summary.avg_health || 0}%</div>
          <div className="kpi-label">Avg Health Score</div>
          <div className="kpi-sublabel">Fleet average</div>
        </div>
      </div>

      {/* Regional Cluster Cards & Map */}
      <div style={{ marginBottom: 20 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
          <div>
            <div className="section-title">📍 Regional Operations Map & Clusters</div>
            <div className="section-subtitle">Select a zone on the map or click a region card to filter localized fleet performance</div>
          </div>
          {selectedRegion && (
            <button
              onClick={() => setSelectedRegion(null)}
              style={{
                background: 'rgba(79, 127, 255, 0.1)',
                border: '1px solid var(--accent)',
                color: 'var(--accent-light)',
                padding: '4px 10px',
                borderRadius: 20,
                fontSize: 12,
                cursor: 'pointer',
                fontWeight: 600,
                transition: 'all 0.2s'
              }}
              className="clear-region-btn"
            >
              Clear Filter
            </button>
          )}
        </div>
        
        <div style={{ display: 'grid', gridTemplateColumns: '320px 1fr', gap: 20 }}>
          {/* SVG Map Card */}
          <div className="card" style={{ padding: '14px 16px', background: 'var(--bg-surface)', border: '1px solid var(--border)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
            <div style={{ fontSize: 11, color: 'var(--text-secondary)', fontWeight: 700, width: '100%', marginBottom: 10, display: 'flex', justifyContent: 'space-between' }}>
              <span>MAP VIEW: CHENNAI FLEET</span>
              {selectedRegion && <span style={{ color: 'var(--accent-light)', textTransform: 'uppercase' }}>{selectedRegion}</span>}
            </div>
            
            <svg viewBox="0 0 280 260" style={{ width: '100%', maxHeight: 210 }}>
              {/* Regional Polygons */}
              {[
                {
                  id: 'North Chennai Zone',
                  path: 'M 130 15 L 260 15 L 260 90 L 145 90 Z',
                  labelX: 195, labelY: 55, shortLabel: 'NORTH'
                },
                {
                  id: 'Anna Nagar Zone',
                  path: 'M 15 15 L 130 15 L 130 100 L 15 100 Z',
                  labelX: 72, labelY: 58, shortLabel: 'ANNA NAGAR'
                },
                {
                  id: 'Central Business District',
                  path: 'M 145 90 L 260 90 L 260 165 L 155 165 Z',
                  labelX: 202, labelY: 128, shortLabel: 'CBD'
                },
                {
                  id: 'Mount Road / Guindy Zone',
                  path: 'M 15 100 L 145 100 L 145 180 L 15 180 Z',
                  labelX: 80, labelY: 140, shortLabel: 'GUINDY / MT RD'
                },
                {
                  id: 'OMR Tech Corridor',
                  path: 'M 145 165 L 260 165 L 260 245 L 85 245 Z',
                  labelX: 172, labelY: 205, shortLabel: 'OMR METRO'
                }
              ].map(zone => {
                const zoneStats = regions.find(r => r.region === zone.id) || { total: 0, healthy: 0, warning: 0, critical: 0, avg_health: 100 };
                const isSelected = selectedRegion === zone.id;
                const hasCritical = zoneStats.critical > 0;
                
                // Color codes
                let fill = 'rgba(99, 130, 255, 0.04)';
                let stroke = 'var(--border)';
                let glow = 'none';
                
                if (isSelected) {
                  fill = 'rgba(79, 127, 255, 0.22)';
                  stroke = 'var(--accent-light)';
                  glow = 'drop-shadow(0 0 5px var(--accent-glow))';
                } else if (hasCritical) {
                  fill = 'rgba(255, 71, 87, 0.12)';
                  stroke = 'var(--critical)';
                  glow = 'drop-shadow(0 0 4px rgba(255, 71, 87, 0.15))';
                } else if (zoneStats.warning > 0) {
                  fill = 'rgba(245, 166, 35, 0.08)';
                  stroke = 'var(--warning)';
                }
                
                return (
                  <g key={zone.id} onClick={() => setSelectedRegion(isSelected ? null : zone.id)} style={{ cursor: 'pointer' }}>
                    <path
                      d={zone.path}
                      fill={fill}
                      stroke={stroke}
                      strokeWidth={isSelected || hasCritical ? 2 : 1}
                      style={{ transition: 'all 0.25s', filter: glow }}
                    />
                    <text
                      x={zone.labelX}
                      y={zone.labelY}
                      fill={isSelected ? '#fff' : stroke}
                      fontSize="9"
                      fontWeight="700"
                      textAnchor="middle"
                      style={{ transition: 'fill 0.25s', pointerEvents: 'none', userSelect: 'none' }}
                    >
                      {zone.shortLabel}
                    </text>
                    <text
                      x={zone.labelX}
                      y={zone.labelY + 11}
                      fill="var(--text-muted)"
                      fontSize="7"
                      fontWeight="500"
                      textAnchor="middle"
                      style={{ pointerEvents: 'none', userSelect: 'none' }}
                    >
                      {zoneStats.total} Units
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
          
          {/* Regions Cards list */}
          <div className="region-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12, height: 'fit-content' }}>
            {regions.map((reg) => {
              const isActive = selectedRegion === reg.region;
              return (
                <div
                  key={reg.region}
                  className={`region-card ${isActive ? 'active' : ''}`}
                  onClick={() => setSelectedRegion(isActive ? null : reg.region)}
                  style={{ margin: 0 }}
                >
                  <div className="region-name">{reg.region || 'Chennai General'}</div>
                  <div className="region-stats">
                    <span className="region-health" style={{
                      color: reg.avg_health >= 75 ? 'var(--healthy)' : reg.avg_health >= 50 ? 'var(--warning)' : 'var(--critical)'
                    }}>
                      {reg.avg_health?.toFixed(1)}%
                    </span>
                    <span className="region-total">
                      {reg.total} units
                    </span>
                  </div>
                  <div className="region-breakdown">
                    <span style={{ color: 'var(--healthy)' }}>● {reg.healthy}</span>
                    <span style={{ color: 'var(--warning)' }}>● {reg.warning}</span>
                    <span style={{ color: 'var(--critical)' }}>● {reg.critical}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Bottom section: elevator grid + alerts */}
      <div className="three-col">
        {/* Left: Elevator grid */}
        <div>
          <div className="section-header">
            <div>
              <div className="section-title">
                Fleet Overview {selectedRegion && <span style={{ color: 'var(--accent-light)' }}>— {selectedRegion}</span>}
              </div>
              <div className="section-subtitle">Click any elevator for detailed analysis</div>
            </div>
            <input
              className="search-input"
              placeholder="Search elevators..."
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>

          <div className="filter-bar">
            {['all', 'healthy', 'warning', 'critical'].map(f => (
              <button
                key={f}
                className={`filter-btn ${f} ${filter === f ? 'active' : ''}`}
                onClick={() => setFilter(f)}
              >
                {f === 'all' ? `All (${summary.total || 0})` :
                  f === 'healthy' ? `✅ Healthy (${summary.healthy || 0})` :
                  f === 'warning' ? `⚠️ Warning (${summary.warning || 0})` :
                  `🔴 Critical (${summary.critical || 0})`}
              </button>
            ))}
          </div>

          <div className="elevator-grid">
            {filtered.map(elev => (
              <ElevatorCard key={elev.elevator_id} elevator={elev} />
            ))}
          </div>

          {filtered.length === 0 && (
            <div style={{ textAlign: 'center', padding: '40px 0', color: 'var(--text-muted)' }}>
              No elevators match the current filter.
            </div>
          )}
        </div>

        {/* Right: Alerts & Queue Sidebar */}
        <div>
          <div className="card">
            <div className="card-header">
              <span className="card-title">⚡ Live Alerts</span>
              <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Auto-refreshing</span>
            </div>
            <div className="card-body">
              <AlertFeed maxItems={8} />
            </div>
          </div>

          <div className="card" style={{ marginTop: 20 }}>
            <div className="card-header">
              <span className="card-title">📅 Preventive Queue ({warningQueue.length})</span>
              <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Warning Assets</span>
            </div>
            <div className="card-body" style={{ padding: '12px 16px', maxHeight: 350, overflowY: 'auto' }}>
              {warningQueue.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '20px 0', color: 'var(--text-muted)', fontSize: 13 }}>
                  No assets in preventive queue.
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {warningQueue.map(e => (
                    <div
                      key={e.elevator_id}
                      onClick={() => navigate(`/elevator/${e.elevator_id}`)}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        padding: '10px 12px',
                        background: 'var(--bg-surface)',
                        border: '1px solid var(--border)',
                        borderRadius: 'var(--radius)',
                        cursor: 'pointer',
                        transition: 'all 0.2s'
                      }}
                      className="queue-item"
                    >
                      <div style={{ flex: 1, minWidth: 0, marginRight: 8 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                          <span style={{ fontFamily: 'JetBrains Mono', fontSize: 12, fontWeight: 700, color: 'var(--text-primary)' }}>
                            {e.elevator_id}
                          </span>
                          <span style={{
                            padding: '2px 5px',
                            background: 'var(--warning-bg)',
                            color: 'var(--warning)',
                            borderRadius: 4,
                            fontSize: 10,
                            fontWeight: 700
                          }}>
                            {e.health_score?.toFixed(0)}%
                          </span>
                        </div>
                        <div style={{ fontSize: 11, color: 'var(--text-muted)', textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap', marginTop: 2 }}>
                          {e.building}
                        </div>
                      </div>
                      <div style={{ textAlign: 'right', fontSize: 11, color: 'var(--text-secondary)' }}>
                        <div style={{ fontWeight: 600 }}>{e.operations?.queue_day || 'Pending'}</div>
                        <div style={{ fontSize: 10, color: 'var(--text-muted)' }}>{e.operations?.queue_slot || '--'}</div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
