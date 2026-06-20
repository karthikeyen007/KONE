import { useParams, useNavigate } from 'react-router-dom';
import { useElevators } from '../context/ElevatorContext';
import { ArrowLeft, Thermometer, Activity, Zap, Shield, Clock } from 'lucide-react';
import HealthRing from '../components/HealthRing';
import ElevatorVisualization from '../components/ElevatorVisualization';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, RadialBarChart, RadialBar, Cell
} from 'recharts';
import { useMemo } from 'react';

function generateMockHistory(elevator) {
  // Generate 24h fake history data for chart
  if (!elevator) return [];
  return Array.from({ length: 24 }, (_, i) => ({
    hour: `${String(23 - i).padStart(2, '0')}:00`,
    health: Math.max(20, elevator.health_score + (Math.random() - 0.5) * 15),
    temperature: Math.max(50, elevator.motor_temperature + (Math.random() - 0.5) * 12),
    trips: Math.floor(elevator.trips_today * (0.7 + Math.random() * 0.6))
  })).reverse();
}

const COMPONENT_RISKS = (elev) => {
  if (!elev) return [];
  const motorRisk = Math.min(99, Math.round((elev.motor_temperature - 50) / 60 * 100));
  const doorRisk = Math.min(99, Math.round(elev.door_cycles_today / 5));
  const brakeRisk = Math.min(99, Math.round(elev.brake_pad_wear * 100));
  const vibrationRisk = Math.min(99, Math.round(elev.vibration_level / 0.6 * 100));
  return [
    { name: 'Motor', risk: motorRisk },
    { name: 'Door', risk: doorRisk },
    { name: 'Brake', risk: brakeRisk },
    { name: 'Vibration', risk: vibrationRisk },
  ];
};

const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
    return (
      <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 8, padding: '8px 12px', fontSize: 12 }}>
        <div style={{ color: 'var(--text-muted)', marginBottom: 4 }}>{label}</div>
        {payload.map(p => (
          <div key={p.key} style={{ color: p.color }}>{p.name}: {Math.round(p.value)}{p.name === 'Health' ? '%' : p.name === 'Temp' ? '°C' : ''}</div>
        ))}
      </div>
    );
  }
  return null;
};

export default function ElevatorDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { elevators, dispatchEngineer, resolveRepair } = useElevators();
  const elevator = elevators.find(e => e.elevator_id === id);
  const history = useMemo(() => generateMockHistory(elevator), [elevator?.elevator_id]);
  const componentRisks = useMemo(() => COMPONENT_RISKS(elevator), [elevator]);

  const handleTriggerDispatch = async () => {
    await dispatchEngineer(elevator.elevator_id);
  };

  const handleResolveRepair = async () => {
    await resolveRepair(elevator.elevator_id);
  };

  const steps = [
    { label: 'Scheduled', desc: 'Technician Assigned' },
    { label: 'En Route', desc: 'Transit to Site' },
    { label: 'Repairing', desc: 'Active Maintenance' },
    { label: 'Completed', desc: 'Diagnostic Clearance' }
  ];

  let activeStep = -1;
  if (elevator?.operations && elevator.operations.type !== 'none') {
    const status = elevator.operations.status;
    if (status === 'scheduled') activeStep = 0;
    else if (status === 'en_route') activeStep = 1;
    else if (status === 'repairing') activeStep = 2;
  }

  if (!elevator) {
    return (
      <div style={{ textAlign: 'center', padding: '60px 0' }}>
        <div style={{ color: 'var(--text-muted)' }}>Elevator {id} not found.</div>
        <button className="back-btn" style={{ margin: '16px auto' }} onClick={() => navigate('/')}>← Back to Dashboard</button>
      </div>
    );
  }

  return (
    <>
      {/* Header */}
      <div className="detail-header">
        <button className="back-btn" onClick={() => navigate('/')}>
          <ArrowLeft size={15} /> Back
        </button>
        <div>
          <h1 style={{ fontSize: 22, fontWeight: 800, color: 'var(--text-primary)', fontFamily: 'JetBrains Mono, monospace' }}>
            {elevator.elevator_id}
          </h1>
          <div style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 2 }}>
            {elevator.building} · {elevator.location} · {elevator.floor_count} floors
          </div>
        </div>
        <span className={`badge ${elevator.status}`} style={{ marginLeft: 'auto', fontSize: 13, padding: '6px 14px' }}>
          {elevator.status.toUpperCase()}
        </span>
      </div>

      {/* Top row */}
      <div className="two-col" style={{ marginBottom: 20 }}>
        {/* 3D Visualization */}
        <div className="card">
          <div className="card-header">
            <span className="card-title">🏗️ 3D Digital Twin</span>
            <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>Real-time simulation</span>
          </div>
          <div className="card-body" style={{ padding: '16px' }}>
            <ElevatorVisualization elevator={elevator} />
          </div>
        </div>

        {/* Stats */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {/* Health score */}
          <div className="card" style={{ flex: 1 }}>
            <div className="card-header">
              <span className="card-title"><Shield size={16} /> Health Score</span>
            </div>
            <div className="card-body" style={{ display: 'flex', alignItems: 'center', gap: 24 }}>
              <HealthRing score={elevator.health_score} size={90} strokeWidth={7} />
              <div>
                <div style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 8 }}>Component Risk</div>
                {componentRisks.map(c => (
                  <div key={c.name} style={{ marginBottom: 8 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 3 }}>
                      <span style={{ color: 'var(--text-secondary)' }}>{c.name}</span>
                      <span style={{ color: c.risk > 70 ? 'var(--critical)' : c.risk > 40 ? 'var(--warning)' : 'var(--healthy)', fontWeight: 700 }}>{c.risk}%</span>
                    </div>
                    <div className="progress-bar-wrap">
                      <div className="progress-bar-fill" style={{
                        width: `${c.risk}%`,
                        background: c.risk > 70 ? 'var(--critical)' : c.risk > 40 ? 'var(--warning)' : 'var(--healthy)'
                      }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Quick stats */}
          <div className="card" style={{ flex: 0 }}>
            <div className="card-body" style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 12 }}>
              <div style={{ textAlign: 'center' }}>
                <Thermometer size={18} color={elevator.motor_temperature > 85 ? 'var(--critical)' : 'var(--warning)'} />
                <div style={{ fontSize: 20, fontWeight: 800, color: 'var(--text-primary)', marginTop: 4 }}>{elevator.motor_temperature?.toFixed(0)}°</div>
                <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>Motor Temp</div>
              </div>
              <div style={{ textAlign: 'center' }}>
                <Activity size={18} color="var(--accent)" />
                <div style={{ fontSize: 20, fontWeight: 800, color: 'var(--text-primary)', marginTop: 4 }}>{elevator.trips_today}</div>
                <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>Trips Today</div>
              </div>
              <div style={{ textAlign: 'center' }}>
                <Zap size={18} color={elevator.failure_probability > 0.7 ? 'var(--critical)' : 'var(--text-muted)'} />
                <div style={{ fontSize: 20, fontWeight: 800, color: elevator.failure_probability > 0.7 ? 'var(--critical)' : 'var(--text-primary)', marginTop: 4 }}>
                  {(elevator.failure_probability * 100).toFixed(0)}%
                </div>
                <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>Fail Risk</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Predictive Dispatch Control Center */}
      <div className="card" style={{ marginBottom: 20 }}>
        <div className="card-header">
          <span className="card-title">🏢 Predictive Dispatch Control Center</span>
          <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>Operational Intelligence Twin</span>
        </div>
        <div className="card-body">
          {elevator.operations && elevator.operations.type !== 'none' ? (
            <div style={{ display: 'grid', gridTemplateColumns: '3fr 2fr', gap: 24 }}>
              {/* Stepper & Active dispatch details */}
              <div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span style={{
                      padding: '3px 8px',
                      borderRadius: 12,
                      fontSize: 10,
                      fontWeight: 700,
                      textTransform: 'uppercase',
                      background: elevator.operations.type === 'emergency' ? 'var(--critical-bg)' : 'rgba(124, 58, 237, 0.15)',
                      color: elevator.operations.type === 'emergency' ? 'var(--critical)' : '#a78bfa',
                      border: `1px solid ${elevator.operations.type === 'emergency' ? 'rgba(255, 71, 87, 0.2)' : 'rgba(124, 58, 237, 0.2)'}`
                    }}>
                      {elevator.operations.type} SLA
                    </span>
                    <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
                      Active Ticket: <strong style={{ color: 'var(--text-primary)' }}>TK-{(elevator.elevator_id.replace('EL', '90'))}</strong>
                    </span>
                  </div>
                  {elevator.operations.status === 'idle' && (
                    <span style={{ fontSize: 12, color: 'var(--warning)', fontWeight: 600 }}>
                      🕒 Enqueued in Maintenance Queue
                    </span>
                  )}
                  {elevator.operations.status === 'en_route' && (
                    <span style={{ fontSize: 12, color: 'var(--warning)', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 4 }}>
                      <Clock size={12} /> Dispatch ETA: {elevator.operations.eta_seconds}s
                    </span>
                  )}
                  {elevator.operations.status === 'repairing' && (
                    <span style={{ fontSize: 12, color: 'var(--healthy)', fontWeight: 600, animation: 'pulse-dot 1.5s infinite' }}>
                      ● Actively Servicing ({elevator.health_score?.toFixed(0)}%)
                    </span>
                  )}
                </div>

                {/* Stepper Component */}
                <div className="stepper">
                  {steps.map((step, idx) => {
                    const isCompleted = idx < activeStep;
                    const isCurrent = idx === activeStep;
                    return (
                      <div key={step.label} className={`step-item ${isCompleted ? 'completed' : ''} ${isCurrent ? 'current' : ''}`}>
                        <div className="step-circle">{isCompleted ? '✓' : idx + 1}</div>
                        <div className="step-content">
                          <div className="step-title">{step.label}</div>
                          <div className="step-desc">{step.desc}</div>
                        </div>
                        {idx < 3 && <div className="step-line" />}
                      </div>
                    );
                  })}
                </div>

                {/* Engineer details & actions */}
                <div style={{ display: 'flex', gap: 16, marginTop: 12 }}>
                  <div style={{ flex: 1, padding: 12, background: 'var(--bg-surface)', border: '1px solid var(--border)', borderRadius: 8 }}>
                    <div style={{ fontSize: 11, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Assigned Specialist</div>
                    <div style={{ fontSize: 15, fontWeight: 700, color: 'var(--text-primary)', marginTop: 2 }}>
                      {elevator.operations.engineer || 'Unassigned (Queued)'}
                    </div>
                    {elevator.operations.status === 'idle' ? (
                      <div style={{ fontSize: 12, color: 'var(--warning)', fontWeight: 600, marginTop: 2 }}>
                        📅 Scheduled: {elevator.operations.queue_day} at {elevator.operations.queue_slot}
                      </div>
                    ) : (
                      <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 2 }}>
                        Master Systems Engineer · Chennai Field Force
                      </div>
                    )}
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
                    {elevator.operations.status === 'idle' ? (
                      <button
                        onClick={() => handleTriggerDispatch()}
                        style={{
                          padding: '10px 16px',
                          background: 'linear-gradient(135deg, var(--accent), #7c3aed)',
                          border: 'none',
                          color: 'white',
                          borderRadius: 8,
                          fontSize: 13,
                          fontWeight: 700,
                          cursor: 'pointer',
                          transition: 'all 0.2s'
                        }}
                        className="dispatch-btn"
                      >
                        🚨 Dispatch Technician Now
                      </button>
                    ) : (
                      <button
                        onClick={() => handleResolveRepair()}
                        style={{
                          padding: '10px 16px',
                          background: 'linear-gradient(135deg, var(--healthy), #00b89c)',
                          border: 'none',
                          color: '#050914',
                          borderRadius: 8,
                          fontSize: 13,
                          fontWeight: 700,
                          cursor: 'pointer',
                          transition: 'all 0.2s'
                        }}
                        className="complete-repair-btn"
                      >
                        Complete Repair (Force Reset)
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* Audit trail */}
              <div style={{ borderLeft: '1px solid var(--border)', paddingLeft: 24, display: 'flex', flexDirection: 'column', height: '100%' }}>
                <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-secondary)', marginBottom: 10 }}>📜 Telemetry Log & Audit Trail</div>
                <div style={{
                  flex: 1,
                  background: 'var(--bg-surface)',
                  border: '1px solid var(--border)',
                  borderRadius: 8,
                  padding: 12,
                  fontFamily: 'JetBrains Mono, monospace',
                  fontSize: 11,
                  color: 'var(--text-secondary)',
                  maxHeight: 180,
                  overflowY: 'auto'
                }}>
                  {elevator.operations.logs && elevator.operations.logs.length > 0 ? (
                    elevator.operations.logs.map((log, index) => (
                      <div key={index} style={{ marginBottom: 8, lineHeight: 1.4 }}>
                        <span style={{ color: 'var(--accent-light)' }}>
                          [{new Date(log.timestamp).toLocaleTimeString('en-IN')}]
                        </span>{' '}
                        <span style={{ color: 'var(--text-secondary)' }}>{log.message}</span>
                      </div>
                    ))
                  ) : (
                    <div style={{ color: 'var(--text-muted)' }}>No diagnostic logs generated yet.</div>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 16px', background: 'rgba(79, 127, 255, 0.05)', border: '1px solid rgba(79, 127, 255, 0.15)', borderRadius: 8 }}>
              <div>
                <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-primary)' }}>System Nominal — No Active Maintenance</div>
                <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 2 }}>This elevator twin is operating under normal telemetry drift.</div>
              </div>
              <button
                onClick={() => handleTriggerDispatch()}
                style={{
                  padding: '10px 18px',
                  background: 'linear-gradient(135deg, var(--accent), #7c3aed)',
                  border: 'none',
                  color: 'white',
                  borderRadius: 8,
                  fontSize: 13,
                  fontWeight: 700,
                  cursor: 'pointer',
                  transition: 'all 0.2s'
                }}
                className="dispatch-btn"
              >
                🚨 Trigger Emergency Dispatch
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Charts */}
      <div className="two-col">
        {/* Health history */}
        <div className="card">
          <div className="card-header">
            <span className="card-title">📈 Health & Temperature (24h)</span>
          </div>
          <div className="card-body">
            <ResponsiveContainer width="100%" height={200}>
              <LineChart data={history}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(99,130,255,0.08)" />
                <XAxis dataKey="hour" tick={{ fill: '#4a5978', fontSize: 10 }} tickLine={false} interval={3} />
                <YAxis tick={{ fill: '#4a5978', fontSize: 10 }} tickLine={false} axisLine={false} />
                <Tooltip content={<CustomTooltip />} />
                <Line type="monotone" dataKey="health" name="Health" stroke="#22d989" strokeWidth={2} dot={false} />
                <Line type="monotone" dataKey="temperature" name="Temp" stroke="#f5a623" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Faults & Info */}
        <div className="card">
          <div className="card-header">
            <span className="card-title">🔧 Elevator Details</span>
          </div>
          <div className="card-body">
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <tbody>
                {[
                  ['Elevator ID', elevator.elevator_id],
                  ['Building', elevator.building],
                  ['Age', `${elevator.age_years?.toFixed(1)} years`],
                  ['Brake Wear', `${(elevator.brake_pad_wear * 100).toFixed(1)}%`],
                  ['Vibration', `${elevator.vibration_level?.toFixed(3)} g`],
                  ['Door Cycles', elevator.door_cycles_today],
                  ['Risk Level', <span key="r" className={`risk-badge ${elevator.risk_level}`}>{elevator.risk_level}</span>],
                  ['Last Maintenance', elevator.last_maintenance ? new Date(elevator.last_maintenance).toLocaleDateString('en-IN') : 'N/A'],
                ].map(([k, v]) => (
                  <tr key={k} style={{ borderBottom: '1px solid rgba(99,130,255,0.06)' }}>
                    <td style={{ padding: '8px 0', fontSize: 12, color: 'var(--text-muted)', width: '45%' }}>{k}</td>
                    <td style={{ padding: '8px 0', fontSize: 13, color: 'var(--text-primary)', fontWeight: 500, fontFamily: typeof v === 'string' && v.includes('EL') ? 'JetBrains Mono, monospace' : 'inherit' }}>{v}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            {elevator.fault_codes?.length > 0 && (
              <div style={{ marginTop: 12 }}>
                <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 6 }}>Active Faults:</div>
                {elevator.fault_codes.map(f => (
                  <span key={f} className="fault-tag">{f.replace(/_/g, ' ')}</span>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
