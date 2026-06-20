import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useElevators } from '../context/ElevatorContext';
import { Wrench, Calendar, Clock, UserCheck, ShieldAlert, ArrowRight, Play, CheckCircle2 } from 'lucide-react';

const ENGINEERS = ['Priya Sundar', 'Ramesh Kumar', 'Anand Pillai', 'Sathish Raj'];
const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
const SLOTS = ['09:00 AM', '11:00 AM', '02:00 PM', '04:00 PM'];

export default function Operations() {
  const { elevators, dispatchEngineer, resolveRepair, rescheduleAppointment } = useElevators();
  const navigate = useNavigate();
  const [editingId, setEditingId] = useState(null);
  const [editForm, setEditForm] = useState({ queueDay: '', queueSlot: '', engineer: '' });

  // 1. Calculate Active Technicians dynamically
  const technicianStates = useMemo(() => {
    const activeMapping = {};
    elevators.forEach(e => {
      if (e.operations && e.operations.type !== 'none' && e.operations.status !== 'idle') {
        const eng = e.operations.engineer;
        if (eng) {
          activeMapping[eng] = {
            status: e.operations.status,
            elevator_id: e.elevator_id,
            building: e.building
          };
        }
      }
    });

    return ENGINEERS.map(eng => {
      const active = activeMapping[eng];
      return {
        name: eng,
        status: active ? (active.status === 'en_route' ? 'En Route' : 'Repairing') : 'Idle',
        assignment: active ? `${active.elevator_id} (${active.building})` : 'None',
        completedToday: Math.floor(Math.random() * 3) + 2 // static mock counter
      };
    });
  }, [elevators]);

  // 2. Filter enqueued warning/critical elevators
  const queuedAppointments = useMemo(() => {
    return elevators
      .filter(e => e.operations && e.operations.type !== 'none' && e.operations.status === 'idle')
      .sort((a, b) => a.health_score - b.health_score);
  }, [elevators]);

  // 3. Filter active dispatches
  const activeDispatches = useMemo(() => {
    return elevators
      .filter(e => e.operations && e.operations.type !== 'none' && e.operations.status !== 'idle');
  }, [elevators]);

  const handleStartEdit = (e) => {
    setEditingId(e.elevator_id);
    setEditForm({
      queueDay: e.operations.queue_day || DAYS[0],
      queueSlot: e.operations.queue_slot || SLOTS[0],
      engineer: e.operations.engineer || ENGINEERS[0]
    });
  };

  const handleSaveReschedule = async (id) => {
    await rescheduleAppointment(id, editForm.queueDay, editForm.queueSlot, editForm.engineer);
    setEditingId(null);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      {/* Header Banner */}
      <div>
        <h1 style={{ fontSize: 24, fontWeight: 800, color: 'var(--text-primary)' }}>🛠️ Specialist Dispatch Hub</h1>
        <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 2 }}>
          Chennai regional technician scheduler, SLA tracking, and real-time maintenance manager
        </p>
      </div>

      {/* KPI Stats */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 16 }}>
        <div className="kpi-card total" style={{ '--accent': '#7c3aed', '--accent-light': '#a78bfa' }}>
          <div className="kpi-icon" style={{ background: 'rgba(124,58,237,0.15)', color: '#a78bfa' }}>
            <Wrench size={18} />
          </div>
          <div className="kpi-value" style={{ color: '#a78bfa' }}>{activeDispatches.length}</div>
          <div className="kpi-label">Active Dispatches</div>
          <div className="kpi-sublabel">Units currently being serviced</div>
        </div>
        <div className="kpi-card healthy">
          <div className="kpi-icon"><Calendar size={18} /></div>
          <div className="kpi-value">{queuedAppointments.length}</div>
          <div className="kpi-label">Pending Queue</div>
          <div className="kpi-sublabel">Warning assets scheduled</div>
        </div>
        <div className="kpi-card total">
          <div className="kpi-icon"><UserCheck size={18} /></div>
          <div className="kpi-value">
            {technicianStates.filter(t => t.status !== 'Idle').length} / {ENGINEERS.length}
          </div>
          <div className="kpi-label">Technician Utilization</div>
          <div className="kpi-sublabel">Active vs Idle specialists</div>
        </div>
        <div className="kpi-card healthy" style={{ '--healthy': '#00b89c', '--healthy-bg': 'rgba(0,184,156,0.1)' }}>
          <div className="kpi-icon" style={{ background: 'rgba(0,184,156,0.15)', color: '#00b89c' }}>
            <ShieldAlert size={18} />
          </div>
          <div className="kpi-value" style={{ color: '#00b89c' }}>97.8%</div>
          <div className="kpi-label">SLA Compliance</div>
          <div className="kpi-sublabel">Technician response rate</div>
        </div>
      </div>

      {/* Technicians Grid */}
      <div>
        <h3 className="section-title" style={{ marginBottom: 12 }}>🧑‍🔧 Field Specialists Fleet</h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 16 }}>
          {technicianStates.map(tech => {
            const isActive = tech.status !== 'Idle';
            return (
              <div
                key={tech.name}
                className="card"
                style={{
                  border: isActive ? '1px solid rgba(124, 58, 237, 0.3)' : '1px solid var(--border)',
                  background: isActive ? 'rgba(124, 58, 237, 0.05)' : 'var(--bg-card)',
                  transition: 'all 0.3s'
                }}
              >
                <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-primary)' }}>{tech.name}</span>
                    <span style={{
                      padding: '2px 8px',
                      borderRadius: 12,
                      fontSize: 10,
                      fontWeight: 700,
                      textTransform: 'uppercase',
                      background: tech.status === 'Idle' ? 'var(--healthy-bg)' : tech.status === 'En Route' ? 'var(--warning-bg)' : 'var(--critical-bg)',
                      color: tech.status === 'Idle' ? 'var(--healthy)' : tech.status === 'En Route' ? 'var(--warning)' : 'var(--critical)'
                    }}>
                      {tech.status}
                    </span>
                  </div>
                  <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>Role: Senior Field Specialist</div>
                  <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 4 }}>
                    Active Assignment: <strong style={{ color: isActive ? 'var(--text-primary)' : 'var(--text-muted)' }}>{tech.assignment}</strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 8, fontSize: 11, borderTop: '1px solid var(--border)', paddingTop: 8 }}>
                    <span style={{ color: 'var(--text-muted)' }}>Tasks Resolved Today</span>
                    <span style={{ color: 'var(--healthy)', fontWeight: 700 }}>{tech.completedToday} units</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Main Sections: Left - Queue Schedule, Right - Active Repairs */}
      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 20 }}>
        {/* Queue Schedule Grid */}
        <div className="card">
          <div className="card-header">
            <span className="card-title">📅 Preventive Maintenance Calendar Scheduler</span>
            <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>Assigned warning assets</span>
          </div>
          <div className="card-body" style={{ padding: 0 }}>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--border)' }}>
                    <th style={{ padding: 12, fontSize: 11, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Elevator</th>
                    <th style={{ padding: 12, fontSize: 11, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Zone / Building</th>
                    <th style={{ padding: 12, fontSize: 11, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Health</th>
                    <th style={{ padding: 12, fontSize: 11, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Scheduled Slot</th>
                    <th style={{ padding: 12, fontSize: 11, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Technician</th>
                    <th style={{ padding: 12, fontSize: 11, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', textAlign: 'center' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {queuedAppointments.length === 0 ? (
                    <tr>
                      <td colSpan={6} style={{ padding: 24, textAlign: 'center', color: 'var(--text-muted)' }}>
                        No pending preventive queue items.
                      </td>
                    </tr>
                  ) : (
                    queuedAppointments.map(e => {
                      const isEditing = editingId === e.elevator_id;
                      return (
                        <tr key={e.elevator_id} style={{ borderBottom: '1px solid rgba(99,130,255,0.06)' }}>
                          {/* ID */}
                          <td style={{ padding: 12, fontFamily: 'JetBrains Mono, monospace', fontSize: 13, fontWeight: 700, color: 'var(--text-primary)' }}>
                            <span style={{ cursor: 'pointer' }} onClick={() => navigate(`/elevator/${e.elevator_id}`)}>{e.elevator_id}</span>
                          </td>
                          {/* Building */}
                          <td style={{ padding: 12, fontSize: 12, color: 'var(--text-secondary)' }}>
                            <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{e.building}</div>
                            <div style={{ fontSize: 10, color: 'var(--text-muted)' }}>{e.region}</div>
                          </td>
                          {/* Health */}
                          <td style={{ padding: 12 }}>
                            <span style={{
                              padding: '2px 6px',
                              borderRadius: 4,
                              fontSize: 10,
                              fontWeight: 700,
                              background: 'var(--warning-bg)',
                              color: 'var(--warning)'
                            }}>
                              {e.health_score?.toFixed(0)}%
                            </span>
                          </td>
                          {/* Slot selection */}
                          <td style={{ padding: 12, fontSize: 12, color: 'var(--text-secondary)' }}>
                            {isEditing ? (
                              <div style={{ display: 'flex', gap: 6 }}>
                                <select
                                  value={editForm.queueDay}
                                  onChange={ev => setEditForm(prev => ({ ...prev, queueDay: ev.target.value }))}
                                  style={{ background: 'var(--bg-surface)', border: '1px solid var(--border)', color: 'white', borderRadius: 4, padding: 2, fontSize: 11 }}
                                >
                                  {DAYS.map(d => <option key={d} value={d}>{d}</option>)}
                                </select>
                                <select
                                  value={editForm.queueSlot}
                                  onChange={ev => setEditForm(prev => ({ ...prev, queueSlot: ev.target.value }))}
                                  style={{ background: 'var(--bg-surface)', border: '1px solid var(--border)', color: 'white', borderRadius: 4, padding: 2, fontSize: 11 }}
                                >
                                  {SLOTS.map(s => <option key={s} value={s}>{s}</option>)}
                                </select>
                              </div>
                            ) : (
                              <div>
                                <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{e.operations.queue_day || 'Monday'}</span>
                                <span style={{ fontSize: 10, color: 'var(--text-muted)', marginLeft: 6 }}>{e.operations.queue_slot || '09:00 AM'}</span>
                              </div>
                            )}
                          </td>
                          {/* Tech selection */}
                          <td style={{ padding: 12, fontSize: 12, color: 'var(--text-secondary)' }}>
                            {isEditing ? (
                              <select
                                value={editForm.engineer}
                                onChange={ev => setEditForm(prev => ({ ...prev, engineer: ev.target.value }))}
                                style={{ background: 'var(--bg-surface)', border: '1px solid var(--border)', color: 'white', borderRadius: 4, padding: '2px 4px', fontSize: 11 }}
                              >
                                {ENGINEERS.map(eng => <option key={eng} value={eng}>{eng}</option>)}
                              </select>
                            ) : (
                              e.operations.engineer || 'Unassigned'
                            )}
                          </td>
                          {/* Actions */}
                          <td style={{ padding: 12, textAlign: 'center' }}>
                            <div style={{ display: 'flex', gap: 6, justifyContent: 'center' }}>
                              {isEditing ? (
                                <>
                                  <button
                                    onClick={() => handleSaveReschedule(e.elevator_id)}
                                    style={{ padding: '4px 8px', background: 'var(--healthy)', color: '#050914', border: 'none', borderRadius: 4, fontSize: 11, cursor: 'pointer', fontWeight: 700 }}
                                  >
                                    Save
                                  </button>
                                  <button
                                    onClick={() => setEditingId(null)}
                                    style={{ padding: '4px 8px', background: 'transparent', border: '1px solid var(--border)', color: 'var(--text-secondary)', borderRadius: 4, fontSize: 11, cursor: 'pointer' }}
                                  >
                                    Cancel
                                  </button>
                                </>
                              ) : (
                                <>
                                  <button
                                    onClick={() => handleStartEdit(e)}
                                    style={{ padding: '4px 8px', background: 'var(--bg-surface)', border: '1px solid var(--border)', color: 'var(--text-secondary)', borderRadius: 4, fontSize: 11, cursor: 'pointer' }}
                                  >
                                    Reschedule
                                  </button>
                                  <button
                                    onClick={() => dispatchEngineer(e.elevator_id, e.operations.engineer)}
                                    style={{
                                      padding: '4px 8px',
                                      background: 'linear-gradient(135deg, var(--accent), #7c3aed)',
                                      color: 'white',
                                      border: 'none',
                                      borderRadius: 4,
                                      fontSize: 11,
                                      cursor: 'pointer',
                                      display: 'flex',
                                      alignItems: 'center',
                                      gap: 4,
                                      fontWeight: 600
                                    }}
                                  >
                                    <Play size={10} /> Dispatch
                                  </button>
                                </>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Active Emergency Dispatch Side List */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="card">
            <div className="card-header">
              <span className="card-title">🚨 Active Transit Stepper Center</span>
            </div>
            <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {activeDispatches.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '24px 0', color: 'var(--text-muted)', fontSize: 13 }}>
                  No technicians currently en route or repairing.
                </div>
              ) : (
                activeDispatches.map(e => {
                  let stepIdx = 0;
                  if (e.operations.status === 'scheduled') stepIdx = 0;
                  else if (e.operations.status === 'en_route') stepIdx = 1;
                  else if (e.operations.status === 'repairing') stepIdx = 2;

                  return (
                    <div
                      key={e.elevator_id}
                      style={{
                        padding: 12,
                        background: 'var(--bg-surface)',
                        border: '1px solid var(--border)',
                        borderRadius: 'var(--radius)',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 8
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span
                          style={{ fontFamily: 'JetBrains Mono', fontSize: 13, fontWeight: 700, color: 'var(--text-primary)', cursor: 'pointer' }}
                          onClick={() => navigate(`/elevator/${e.elevator_id}`)}
                        >
                          {e.elevator_id}
                        </span>
                        <span style={{ fontSize: 11, color: e.operations.status === 'repairing' ? 'var(--healthy)' : 'var(--warning)', fontWeight: 600 }}>
                          {e.operations.status === 'repairing' ? `Repairing (${e.health_score?.toFixed(0)}%)` : `Transit (ETA ${e.operations.eta_seconds}s)`}
                        </span>
                      </div>
                      <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{e.building}</div>

                      {/* Small Stepper */}
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 4, position: 'relative' }}>
                        {['Scheduled', 'Transit', 'Active'].map((lbl, idx) => {
                          const done = idx < stepIdx;
                          const active = idx === stepIdx;
                          return (
                            <div key={lbl} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', flex: 1, zIndex: 2 }}>
                              <div style={{
                                width: 20, height: 20, borderRadius: '50%',
                                background: done ? 'var(--healthy)' : active ? 'var(--accent)' : 'var(--bg-card)',
                                border: '1px solid var(--border)',
                                color: done ? '#050914' : 'var(--text-primary)',
                                display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 9, fontWeight: 700
                              }}>
                                {done ? '✓' : idx + 1}
                              </div>
                              <span style={{ fontSize: 8, color: active ? 'var(--accent-light)' : 'var(--text-muted)', marginTop: 2 }}>{lbl}</span>
                            </div>
                          );
                        })}
                      </div>

                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid var(--border)', paddingTop: 8, marginTop: 4 }}>
                        <span style={{ fontSize: 10, color: 'var(--text-secondary)' }}>Tech: <strong>{e.operations.engineer}</strong></span>
                        <button
                          onClick={() => resolveRepair(e.elevator_id)}
                          style={{
                            padding: '3px 8px',
                            background: 'var(--healthy-bg)',
                            color: 'var(--healthy)',
                            border: '1px solid rgba(34, 217, 137, 0.2)',
                            borderRadius: 4,
                            fontSize: 10,
                            cursor: 'pointer',
                            fontWeight: 700
                          }}
                        >
                          Clear
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
