import { useState, useEffect, useRef } from 'react';
import { useElevators } from '../context/ElevatorContext';
import { Play, Pause, AlertOctagon, Terminal, Flame, Zap, ShieldAlert, RotateCcw } from 'lucide-react';

export default function SimCenter() {
  const { elevators, lastUpdate, summary } = useElevators();
  const [config, setConfig] = useState({
    paused: false,
    degradationSpeed: 1,
    stressedRegion: '',
    stressedElevator: ''
  });
  const [logs, setLogs] = useState([
    { time: new Date().toLocaleTimeString(), type: 'system', message: 'System initialization complete.' },
    { time: new Date().toLocaleTimeString(), type: 'system', message: 'Connected to live KONE telemetry pipeline.' }
  ]);
  const [loading, setLoading] = useState(false);
  const [elevInput, setElevInput] = useState('');
  const terminalEndRef = useRef(null);

  // Fetch current config on load
  useEffect(() => {
    fetchConfig();
  }, []);

  // Log incoming telemetry ticks from WebSocket context updates
  useEffect(() => {
    if (!lastUpdate || config.paused) return;

    // Find any critical assets
    const criticals = elevators.filter(e => e.status === 'critical').map(e => e.elevator_id);
    const logMsg = `Received fleet update. Avg Health: ${summary.avg_health}%. Active units: ${summary.total}. Critical: ${summary.critical}`;
    
    appendLog('telemetry', logMsg);
    
    if (criticals.length > 0) {
      appendLog('warning', `Critical anomaly detected on units: ${criticals.slice(0, 5).join(', ')}${criticals.length > 5 ? '...' : ''}`);
    }
  }, [lastUpdate]);

  useEffect(() => {
    if (terminalEndRef.current) {
      terminalEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [logs]);

  const fetchConfig = async () => {
    try {
      const res = await fetch('http://localhost:5000/api/elevators/simulator/config');
      const data = await res.json();
      setConfig({
        paused: data.paused,
        degradationSpeed: data.degradationSpeed,
        stressedRegion: data.stressedRegion || '',
        stressedElevator: data.stressedElevator || ''
      });
      if (data.stressedElevator) {
        setElevInput(data.stressedElevator);
      }
    } catch (err) {
      console.error('Failed to fetch simulator config:', err);
    }
  };

  const updateConfig = async (newFields) => {
    setLoading(true);
    try {
      const res = await fetch('http://localhost:5000/api/elevators/simulator/config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newFields)
      });
      const data = await res.json();
      setConfig({
        paused: data.config.paused,
        degradationSpeed: data.config.degradationSpeed,
        stressedRegion: data.config.stressedRegion || '',
        stressedElevator: data.config.stressedElevator || ''
      });
      
      // Log actions
      if (newFields.paused !== undefined) {
        appendLog('system', newFields.paused ? 'Simulation PAUSED by operator.' : 'Simulation RESUMED. Ticking every 5s.');
      }
      if (newFields.degradationSpeed !== undefined) {
        appendLog('system', `Telemetry drift multiplier set to ${newFields.degradationSpeed}x.`);
      }
      if (newFields.stressedRegion !== undefined) {
        if (newFields.stressedRegion) {
          appendLog('stress', `ENVIRONMENT STRESS INJECTED: Thermal overload active in zone [${newFields.stressedRegion}].`);
        } else {
          appendLog('system', 'Regional environment stress cleared.');
        }
      }
      if (newFields.stressedElevator !== undefined) {
        if (newFields.stressedElevator) {
          appendLog('stress', `COMPONENT FAILURE INJECTED: Mechanical brake wear override on unit [${newFields.stressedElevator}].`);
        } else {
          appendLog('system', 'Elevator-specific mechanical stress cleared.');
        }
      }
    } catch (err) {
      appendLog('error', `Failed to apply configuration: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  const resetFleet = async () => {
    if (!window.confirm('WARNING: This will wipe all current alerts, scheduling data, and reset all 100 elevators to their baseline parameters. Proceed?')) {
      return;
    }
    setLoading(true);
    appendLog('system', 'Initiating full database purge and fleet re-seeding...');
    try {
      const res = await fetch('http://localhost:5000/api/elevators/simulator/reset', { method: 'POST' });
      const data = await res.json();
      appendLog('system', '✅ Fleet has been successfully re-seeded. DB clean.');
      alert(data.message);
    } catch (err) {
      appendLog('error', `Failed to reset fleet: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  const appendLog = (type, message) => {
    setLogs(prev => [...prev, {
      time: new Date().toLocaleTimeString(),
      type,
      message
    }].slice(-100)); // limit to 100 entries
  };

  const clearTerminal = () => {
    setLogs([{ time: new Date().toLocaleTimeString(), type: 'system', message: 'Terminal cleared by operator.' }]);
  };

  const regions = [
    'OMR Tech Corridor',
    'Central Business District',
    'Anna Nagar Zone',
    'Mount Road / Guindy Zone',
    'North Chennai Zone'
  ];

  return (
    <div style={{ paddingBottom: 40 }}>
      <div style={{ marginBottom: 24 }}>
        <h1 style={{ fontSize: 22, fontWeight: 800 }}>Simulation Admin Center</h1>
        <div style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 4 }}>
          Control live telemetry rates, inject climate/mechanical anomalies, and monitor core pipelines.
        </div>
      </div>

      <div className="two-col" style={{ gridTemplateColumns: '1fr 1.2fr', alignItems: 'stretch' }}>
        
        {/* Left Column: Controls & Injectors */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          
          {/* Controller Card */}
          <div className="card">
            <div className="card-header">
              <span className="card-title">⚙️ Simulator Controller</span>
              <span className={`badge ${config.paused ? 'CRITICAL' : 'LOW'}`} style={{ textTransform: 'uppercase' }}>
                {config.paused ? 'Paused' : 'Ticking'}
              </span>
            </div>
            <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div style={{ display: 'flex', gap: 12 }}>
                <button
                  disabled={loading}
                  onClick={() => updateConfig({ paused: !config.paused })}
                  style={{
                    flex: 1,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 8,
                    background: config.paused ? 'var(--healthy)' : 'var(--critical)',
                    border: 'none',
                    borderRadius: 'var(--radius)',
                    color: '#fff',
                    padding: '12px',
                    fontWeight: 700,
                    cursor: 'pointer',
                    opacity: loading ? 0.6 : 1
                  }}
                >
                  {config.paused ? (
                    <>
                      <Play size={16} /> Resume Simulation
                    </>
                  ) : (
                    <>
                      <Pause size={16} /> Pause Simulation
                    </>
                  )}
                </button>
              </div>

              <div>
                <label style={{ fontSize: 12, color: 'var(--text-secondary)', fontWeight: 600, display: 'block', marginBottom: 8 }}>
                  Telemetry Degradation Multiplier
                </label>
                <div style={{ display: 'flex', gap: 8 }}>
                  {[1, 5, 10].map(speed => (
                    <button
                      key={speed}
                      disabled={loading || config.paused}
                      onClick={() => updateConfig({ degradationSpeed: speed })}
                      style={{
                        flex: 1,
                        background: config.degradationSpeed === speed ? 'var(--accent)' : 'var(--bg-surface)',
                        border: `1px solid ${config.degradationSpeed === speed ? 'var(--accent)' : 'var(--border)'}`,
                        borderRadius: 8,
                        color: config.degradationSpeed === speed ? '#fff' : 'var(--text-secondary)',
                        padding: '8px',
                        cursor: 'pointer',
                        fontWeight: 600,
                        fontSize: 12
                      }}
                    >
                      {speed === 1 ? '1x Normal' : speed === 5 ? '5x Accelerated' : '10x Critical Stress'}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Anomaly Injector Card */}
          <div className="card">
            <div className="card-header">
              <span className="card-title">🚨 Telemetry Anomaly Injectors</span>
            </div>
            <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
              
              {/* Region Stress */}
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: 'var(--text-secondary)', fontWeight: 600, marginBottom: 8 }}>
                  <Flame size={14} style={{ color: 'var(--warning)' }} />
                  <span>Regional Environmental Stress (Overheating & Vibration)</span>
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
                  <select
                    disabled={loading || config.paused}
                    value={config.stressedRegion}
                    onChange={(e) => updateConfig({ stressedRegion: e.target.value })}
                    style={{
                      flex: 1,
                      background: 'var(--bg-surface)',
                      border: '1px solid var(--border)',
                      borderRadius: 8,
                      color: 'var(--text-primary)',
                      padding: '8px 12px',
                      fontSize: 12
                    }}
                  >
                    <option value="">-- Select Region to Overload --</option>
                    {regions.map(r => (
                      <option key={r} value={r}>{r}</option>
                    ))}
                  </select>
                  {config.stressedRegion && (
                    <button
                      onClick={() => updateConfig({ stressedRegion: '' })}
                      style={{
                        background: 'rgba(255, 71, 87, 0.1)',
                        border: '1px solid rgba(255, 71, 87, 0.3)',
                        color: 'var(--critical)',
                        padding: '0 12px',
                        borderRadius: 8,
                        cursor: 'pointer',
                        fontSize: 11,
                        fontWeight: 600
                      }}
                    >
                      Clear
                    </button>
                  )}
                </div>
                <p style={{ fontSize: 10, color: 'var(--text-muted)', marginTop: 4 }}>
                  Spikes temperatures and vibrations randomly for all units within the chosen zone.
                </p>
              </div>

              {/* Elevator Wear Stress */}
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: 'var(--text-secondary)', fontWeight: 600, marginBottom: 8 }}>
                  <Zap size={14} style={{ color: 'var(--accent)' }} />
                  <span>Individual Mechanical Failure (Brake Pad Wear)</span>
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
                  <input
                    disabled={loading || config.paused}
                    type="text"
                    placeholder="e.g. EL045"
                    value={elevInput}
                    onChange={(e) => setElevInput(e.target.value.toUpperCase())}
                    style={{
                      flex: 1,
                      background: 'var(--bg-surface)',
                      border: '1px solid var(--border)',
                      borderRadius: 8,
                      color: 'var(--text-primary)',
                      padding: '8px 12px',
                      fontSize: 12,
                      fontFamily: 'JetBrains Mono'
                    }}
                  />
                  <button
                    disabled={loading || config.paused || !elevInput}
                    onClick={() => updateConfig({ stressedElevator: elevInput })}
                    style={{
                      background: 'var(--accent)',
                      border: 'none',
                      borderRadius: 8,
                      color: '#fff',
                      padding: '0 14px',
                      cursor: 'pointer',
                      fontSize: 12,
                      fontWeight: 600
                    }}
                  >
                    Inject
                  </button>
                  {config.stressedElevator && (
                    <button
                      onClick={() => {
                        updateConfig({ stressedElevator: '' });
                        setElevInput('');
                      }}
                      style={{
                        background: 'rgba(255, 71, 87, 0.1)',
                        border: '1px solid rgba(255, 71, 87, 0.3)',
                        color: 'var(--critical)',
                        padding: '0 12px',
                        borderRadius: 8,
                        cursor: 'pointer',
                        fontSize: 11,
                        fontWeight: 600
                      }}
                    >
                      Clear
                    </button>
                  )}
                </div>
                <p style={{ fontSize: 10, color: 'var(--text-muted)', marginTop: 4 }}>
                  Overrides brake pad wear to accelerate rapid deterioration on the selected elevator.
                </p>
              </div>

              <div style={{ borderTop: '1px solid var(--border)', paddingTop: 16 }}>
                <button
                  disabled={loading}
                  onClick={resetFleet}
                  style={{
                    width: '100%',
                    background: 'rgba(255,71,87,0.1)',
                    border: '1px solid rgba(255,71,87,0.3)',
                    color: 'var(--critical)',
                    borderRadius: 'var(--radius)',
                    padding: '10px',
                    fontWeight: 700,
                    cursor: 'pointer',
                    fontSize: 12,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 8
                  }}
                >
                  <RotateCcw size={14} /> Factory Reset Fleet & Database
                </button>
              </div>

            </div>
          </div>

        </div>

        {/* Right Column: Retro CLI Terminal */}
        <div className="card" style={{ display: 'flex', flexDirection: 'column', height: '100%', minHeight: 450 }}>
          <div className="card-header" style={{ justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Terminal size={16} style={{ color: 'var(--healthy)' }} />
              <span className="card-title">Live Telemetry Terminal Console</span>
            </div>
            <button
              onClick={clearTerminal}
              style={{
                background: 'rgba(255,255,255,0.05)',
                border: '1px solid var(--border)',
                borderRadius: 4,
                color: 'var(--text-secondary)',
                fontSize: 10,
                padding: '2px 8px',
                cursor: 'pointer'
              }}
            >
              Clear
            </button>
          </div>
          <div className="card-body" style={{ flex: 1, padding: 0, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
            
            {/* Terminal Screen */}
            <div style={{
              flex: 1,
              background: '#02050c',
              fontFamily: '"JetBrains Mono", monospace',
              fontSize: 11,
              padding: '14px',
              overflowY: 'auto',
              display: 'flex',
              flexDirection: 'column',
              gap: 6,
              color: '#39ff14', // Matrix green
              textShadow: '0 0 2px rgba(57, 255, 20, 0.4)',
              maxHeight: '400px'
            }}>
              {logs.map((l, i) => (
                <div key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: 6 }}>
                  <span style={{ color: 'rgba(57, 255, 20, 0.4)' }}>[{l.time}]</span>
                  <span style={{
                    color: l.type === 'error' ? 'var(--critical)' : 
                           l.type === 'warning' ? 'var(--warning)' : 
                           l.type === 'stress' ? '#ff007f' : 
                           l.type === 'telemetry' ? '#00e5ff' : '#39ff14'
                  }}>
                    {l.type === 'stress' ? '⚡ [ANOMALY] ' : 
                     l.type === 'warning' ? '⚠️ [ALERT] ' : 
                     l.type === 'error' ? '❌ [ERROR] ' : '» '}
                    {l.message}
                  </span>
                </div>
              ))}
              <div ref={terminalEndRef} />
            </div>

            {/* Terminal Status bar */}
            <div style={{
              background: 'var(--bg-surface)',
              borderTop: '1px solid var(--border)',
              padding: '8px 14px',
              fontSize: 10,
              color: 'var(--text-secondary)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center'
            }}>
              <span>Status: Connected to ws://localhost:5000</span>
              <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                <span style={{ width: 6, height: 6, borderRadius: '50%', background: config.paused ? 'var(--critical)' : 'var(--healthy)', display: 'inline-block', animation: config.paused ? 'none' : 'ping 1.5s infinite' }} />
                {config.paused ? 'PAUSED' : 'LISTENING'}
              </span>
            </div>

          </div>
        </div>

      </div>
    </div>
  );
}
