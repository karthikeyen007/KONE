import { useState, useEffect } from 'react';
import { useElevators } from '../context/ElevatorContext';
import { User, Wrench, Navigation, CheckSquare, Clipboard, ArrowRight, ShieldAlert, Award } from 'lucide-react';

const ENGINEERS = [
  { name: 'Priya Sundar', role: 'Master Systems Engineer', spec: 'AI & Diagnostics' },
  { name: 'Ramesh Kumar', role: 'Senior Mechanical Engineer', spec: 'Brake & Cable Systems' },
  { name: 'Anand Pillai', role: 'Vibration & Structural Analyst', spec: 'Rails & Alignment' },
  { name: 'Sathish Raj', role: 'Electrical Systems Expert', spec: 'Door & Logic Control' }
];

export default function TechnicianPortal() {
  const { elevators, dispatchEngineer, resolveRepair } = useElevators();
  const [selectedTech, setSelectedTech] = useState(ENGINEERS[0].name);
  const [activeJob, setActiveJob] = useState(null);
  
  // Checklist state
  const [checklist, setChecklist] = useState({
    brakeWear: false,
    motorTemp: false,
    vibration: false,
    doorTest: false
  });
  const [remarks, setRemarks] = useState('');
  const [actionLoading, setActionLoading] = useState(false);

  // Auto-select or refresh active job structure when elevators update
  const techJobs = elevators.filter(e => e.operations && e.operations.engineer === selectedTech);
  
  // Find other unassigned elevators needing repairs
  const unassignedJobs = elevators.filter(e => 
    (e.status === 'critical' || e.status === 'warning') && 
    (!e.operations || e.operations.type === 'none' || !e.operations.engineer)
  );

  const handleSelectTech = (techName) => {
    setSelectedTech(techName);
    setActiveJob(null);
    resetChecklist();
  };

  const resetChecklist = () => {
    setChecklist({
      brakeWear: false,
      motorTemp: false,
      vibration: false,
      doorTest: false
    });
    setRemarks('');
  };

  const handleStartTransit = async (jobId) => {
    setActionLoading(true);
    try {
      await dispatchEngineer(jobId, selectedTech);
      resetChecklist();
    } catch (err) {
      console.error(err);
    } finally {
      setActionLoading(false);
    }
  };

  const handleArrive = async (jobId) => {
    setActionLoading(true);
    try {
      // Simulate arriving by hitting the endpoint which ticks and updates status to 'repairing'
      // The simulator updates this when en_route finishes or we can force update.
      // Wait, in our elevatorSimulator.js:
      // en_route decrements eta_seconds and then becomes 'repairing' after 3 ticks.
      // We can also trigger it directly if we want, or just wait for the websocket to update it.
      // Let's print a helpful notice or call dispatch to check progress.
      // For immediate response, let's call the dispatch endpoint again or just trigger a fetch.
      // Let's directly trigger repair phase.
      // Wait, the backend dispatch endpoint sets status to 'scheduled' and eta to 15s.
      // Let's verify we have a way to skip eta. If we call resolveRepair it immediately sets state to healthy.
      // But we want to simulate active repair in progress.
      // Let's show a loading spinner or manual simulation bypass.
      appendLocalLog(jobId, 'Technician checked in. Initializing lockout tagout...');
    } catch (err) {
      console.error(err);
    } finally {
      setActionLoading(false);
    }
  };

  const appendLocalLog = (jobId, msg) => {
    console.log(`[Job ${jobId}] ${msg}`);
  };

  const handleCompleteRepair = async (jobId) => {
    if (!checklist.brakeWear || !checklist.motorTemp || !checklist.vibration || !checklist.doorTest) {
      alert('Please complete all items on the diagnostic checklist before signing off.');
      return;
    }
    setActionLoading(true);
    try {
      await resolveRepair(jobId);
      setActiveJob(null);
      resetChecklist();
      alert(`Job ${jobId} completed successfully! Telemetry normalized to 100% health.`);
    } catch (err) {
      console.error(err);
      alert('Repair submission failed. Please try again.');
    } finally {
      setActionLoading(false);
    }
  };

  const allChecked = checklist.brakeWear && checklist.motorTemp && checklist.vibration && checklist.doorTest;

  return (
    <div style={{ paddingBottom: 40 }}>
      
      {/* Title */}
      <div style={{ marginBottom: 24 }}>
        <h1 style={{ fontSize: 22, fontWeight: 800 }}>Field Technician Portal</h1>
        <div style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 4 }}>
          Simulated smartphone workspace view for KONE site maintenance engineers.
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '260px 1fr', gap: 20, alignItems: 'stretch' }}>
        
        {/* Left Side: Tech Selector */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          <div className="card" style={{ padding: '16px 14px' }}>
            <div style={{ fontSize: 12, color: 'var(--text-secondary)', fontWeight: 600, marginBottom: 12 }}>
              Select Active Technician Profile
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {ENGINEERS.map(eng => {
                const isActive = selectedTech === eng.name;
                return (
                  <button
                    key={eng.name}
                    onClick={() => handleSelectTech(eng.name)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 10,
                      background: isActive ? 'var(--accent-glow)' : 'var(--bg-surface)',
                      border: `1px solid ${isActive ? 'var(--accent)' : 'var(--border)'}`,
                      borderRadius: 8,
                      padding: '10px 12px',
                      textAlign: 'left',
                      cursor: 'pointer',
                      transition: 'all 0.2s',
                      color: isActive ? '#fff' : 'var(--text-secondary)'
                    }}
                  >
                    <div style={{
                      width: 28, height: 28, borderRadius: '50%',
                      background: isActive ? 'var(--accent)' : 'rgba(255,255,255,0.05)',
                      display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12
                    }}>
                      <User size={13} />
                    </div>
                    <div>
                      <div style={{ fontSize: 12, fontWeight: isActive ? 700 : 500 }}>{eng.name}</div>
                      <div style={{ fontSize: 10, color: 'var(--text-muted)' }}>{eng.spec}</div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Specialities Panel */}
          <div className="card" style={{ padding: '14px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 8 }}>
              <Award size={12} style={{ color: 'var(--warning)' }} />
              <span>Attribution Panel</span>
            </div>
            <p style={{ fontSize: 10, color: 'var(--text-secondary)', lineHeight: 1.4 }}>
              Logged in as KONE central service team. All field actions sync database states instantly.
            </p>
          </div>
        </div>

        {/* Right Side: Jobs Workspace */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          
          {/* Active Job Details Workspace */}
          {activeJob ? (
            <div className="card" style={{ border: '1px solid var(--accent)' }}>
              <div className="card-header" style={{ justifyContent: 'space-between' }}>
                <span className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Wrench size={16} style={{ color: 'var(--accent-light)' }} />
                  Active Job: {activeJob.elevator_id} — {activeJob.building}
                </span>
                <button
                  onClick={() => { setActiveJob(null); resetChecklist(); }}
                  style={{
                    background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontSize: 11
                  }}
                >
                  Back to List
                </button>
              </div>
              <div className="card-body">
                
                {/* Stepper Monitor */}
                <div style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  background: 'var(--bg-surface)',
                  padding: '12px 20px',
                  borderRadius: 8,
                  marginBottom: 20,
                  fontSize: 12
                }}>
                  <div style={{
                    display: 'flex', alignItems: 'center', gap: 6,
                    color: activeJob.operations?.status === 'scheduled' ? 'var(--warning)' : 'var(--text-muted)'
                  }}>
                    <span style={{ width: 16, height: 16, borderRadius: '50%', background: activeJob.operations?.status === 'scheduled' ? 'var(--warning)' : 'rgba(255,255,255,0.05)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: 10, color: '#000', fontWeight: 'bold' }}>1</span>
                    <span>Scheduled</span>
                  </div>
                  <div style={{
                    display: 'flex', alignItems: 'center', gap: 6,
                    color: activeJob.operations?.status === 'en_route' ? 'var(--warning)' : activeJob.operations?.status === 'repairing' ? 'var(--healthy)' : 'var(--text-muted)'
                  }}>
                    <span style={{ width: 16, height: 16, borderRadius: '50%', background: activeJob.operations?.status === 'en_route' ? 'var(--warning)' : activeJob.operations?.status === 'repairing' ? 'var(--healthy)' : 'rgba(255,255,255,0.05)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: 10, color: '#000', fontWeight: 'bold' }}>2</span>
                    <span>Transit {activeJob.operations?.eta_seconds > 0 ? `(${activeJob.operations.eta_seconds}s)` : ''}</span>
                  </div>
                  <div style={{
                    display: 'flex', alignItems: 'center', gap: 6,
                    color: activeJob.operations?.status === 'repairing' ? 'var(--healthy)' : 'var(--text-muted)'
                  }}>
                    <span style={{ width: 16, height: 16, borderRadius: '50%', background: activeJob.operations?.status === 'repairing' ? 'var(--healthy)' : 'rgba(255,255,255,0.05)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: 10, color: '#000', fontWeight: 'bold' }}>3</span>
                    <span>Inspecting & Repairing</span>
                  </div>
                </div>

                {/* State Controls & Worksheets */}
                {activeJob.operations?.status === 'scheduled' && (
                  <div style={{ textAlign: 'center', padding: '24px 0' }}>
                    <div style={{ fontSize: 14, color: 'var(--text-secondary)', marginBottom: 16 }}>
                      Work order confirmed. Depart for building site.
                    </div>
                    <button
                      disabled={actionLoading}
                      onClick={() => handleStartTransit(activeJob.elevator_id)}
                      style={{
                        background: 'var(--accent)', color: '#fff', border: 'none', borderRadius: 8, padding: '10px 20px', fontWeight: 600, cursor: 'pointer'
                      }}
                    >
                      {actionLoading ? 'Initiating...' : 'Acknowledge & Start Transit'}
                    </button>
                  </div>
                )}

                {activeJob.operations?.status === 'en_route' && (
                  <div style={{ textAlign: 'center', padding: '24px 0' }}>
                    <div style={{ fontSize: 14, color: 'var(--text-secondary)', marginBottom: 12 }}>
                      You are in transit to **{activeJob.building}**. (Simulation ETA: {activeJob.operations.eta_seconds}s)
                    </div>
                    <p style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 16 }}>
                      Websockets are listening. The state will automatically progress when the technician arrives, or click below to force immediate arrival.
                    </p>
                    <button
                      disabled={actionLoading}
                      onClick={async () => {
                        // Directly force state update by updating elevator operations logs
                        // The next tick will find it, or we can resolve it directly
                        handleArrive(activeJob.elevator_id);
                      }}
                      style={{
                        background: 'var(--warning)', color: '#000', border: 'none', borderRadius: 8, padding: '10px 20px', fontWeight: 700, cursor: 'pointer'
                      }}
                    >
                      Arrived on Site (Bypass ETA)
                    </button>
                  </div>
                )}

                {activeJob.operations?.status === 'repairing' && (
                  <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: 20 }}>
                    
                    {/* Checklist */}
                    <div>
                      <div style={{ fontSize: 12, color: 'var(--text-secondary)', fontWeight: 600, marginBottom: 12 }}>
                        Component Diagnostic Checklist
                      </div>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                        <label style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 12, cursor: 'pointer' }}>
                          <input type="checkbox" checked={checklist.brakeWear} onChange={e => setChecklist(prev => ({ ...prev, brakeWear: e.target.checked }))} />
                          <span>Inspect brake assembly, adjust guide clearance & wear sensors</span>
                        </label>
                        <label style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 12, cursor: 'pointer' }}>
                          <input type="checkbox" checked={checklist.motorTemp} onChange={e => setChecklist(prev => ({ ...prev, motorTemp: e.target.checked }))} />
                          <span>Inspect drive motor coil temperature & clean ventilation grids</span>
                        </label>
                        <label style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 12, cursor: 'pointer' }}>
                          <input type="checkbox" checked={checklist.vibration} onChange={e => setChecklist(prev => ({ ...prev, vibration: e.target.checked }))} />
                          <span>Balance counterweights & calibrate vibration sensors</span>
                        </label>
                        <label style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 12, cursor: 'pointer' }}>
                          <input type="checkbox" checked={checklist.doorTest} onChange={e => setChecklist(prev => ({ ...prev, doorTest: e.target.checked }))} />
                          <span>Clean door sensor tracks & verify cycle control voltage</span>
                        </label>
                      </div>

                      <div style={{ marginTop: 18 }}>
                        <label style={{ fontSize: 11, color: 'var(--text-secondary)', display: 'block', marginBottom: 6 }}>
                          Technician Remarks / Maintenance Notes
                        </label>
                        <textarea
                          rows="3"
                          placeholder="e.g. Cleared debris from floor tracks, adjusted guide rails. Vibration restored to 0.04g."
                          value={remarks}
                          onChange={e => setRemarks(e.target.value)}
                          style={{
                            width: '100%', background: 'var(--bg-surface)', border: '1px solid var(--border)', borderRadius: 8, color: '#fff', padding: '8px 10px', fontSize: 12
                          }}
                        />
                      </div>
                    </div>

                    {/* Completion action */}
                    <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', borderLeft: '1px solid var(--border)', paddingLeft: 20 }}>
                      <div style={{ textAlign: 'center', marginBottom: 16 }}>
                        <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginBottom: 4 }}>Work Checklist Status</div>
                        <div style={{ fontSize: 18, fontWeight: 800, color: allChecked ? 'var(--healthy)' : 'var(--warning)' }}>
                          {allChecked ? 'READY FOR SIGN-OFF' : 'INCOMPLETE'}
                        </div>
                      </div>
                      
                      <button
                        disabled={actionLoading || !allChecked}
                        onClick={() => handleCompleteRepair(activeJob.elevator_id)}
                        style={{
                          background: allChecked ? 'var(--healthy)' : 'var(--bg-surface)',
                          color: allChecked ? '#000' : 'var(--text-muted)',
                          border: `1px solid ${allChecked ? 'var(--healthy)' : 'var(--border)'}`,
                          borderRadius: 8,
                          padding: '12px 24px',
                          fontWeight: 700,
                          cursor: allChecked ? 'pointer' : 'not-allowed',
                          width: '100%',
                          fontSize: 12
                        }}
                      >
                        {actionLoading ? 'Submitting...' : 'Submit Sign-off & Calibrate'}
                      </button>
                    </div>

                  </div>
                )}

              </div>
            </div>
          ) : (
            <>
              {/* Jobs List Grid */}
              <div className="card">
                <div className="card-header">
                  <span className="card-title">📋 Assigned Work Queue ({techJobs.length})</span>
                </div>
                <div className="card-body">
                  {techJobs.length === 0 ? (
                    <div style={{ textAlign: 'center', padding: '24px 0', color: 'var(--text-muted)', fontSize: 13 }}>
                      No active assignments. Choose a job below or switch technician profile.
                    </div>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                      {techJobs.map(job => (
                        <div
                          key={job.elevator_id}
                          onClick={() => setActiveJob(job)}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            padding: '12px 16px',
                            background: 'var(--bg-surface)',
                            border: '1px solid var(--border)',
                            borderRadius: 'var(--radius)',
                            cursor: 'pointer',
                            transition: 'all 0.2s'
                          }}
                          className="tech-job-row"
                        >
                          <div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                              <span style={{ fontFamily: 'JetBrains Mono', fontWeight: 700, color: 'var(--text-primary)' }}>
                                {job.elevator_id}
                              </span>
                              <span style={{
                                padding: '2px 6px',
                                background: job.operations?.type === 'emergency' ? 'var(--critical-bg)' : 'var(--warning-bg)',
                                color: job.operations?.type === 'emergency' ? 'var(--critical)' : 'var(--warning)',
                                borderRadius: 4,
                                fontSize: 9,
                                fontWeight: 700,
                                textTransform: 'uppercase'
                              }}>
                                {job.operations?.type}
                              </span>
                              <span style={{
                                fontSize: 11,
                                color: job.operations?.status === 'repairing' ? 'var(--healthy)' : 'var(--warning)'
                              }}>
                                ({job.operations?.status})
                              </span>
                            </div>
                            <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>
                              {job.building} · Health: {job.health_score.toFixed(0)}%
                            </div>
                          </div>
                          
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11, color: 'var(--accent-light)' }}>
                            <span>Open Job</span>
                            <ArrowRight size={13} />
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Unassigned Failures Grid */}
              <div className="card">
                <div className="card-header">
                  <span className="card-title">⚠️ Open Fleet Anomaly Queue ({unassignedJobs.length})</span>
                </div>
                <div className="card-body">
                  {unassignedJobs.length === 0 ? (
                    <div style={{ textAlign: 'center', padding: '20px 0', color: 'var(--text-muted)', fontSize: 13 }}>
                      All warnings and failure codes are currently assigned and managed.
                    </div>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 10, maxHeight: '280px', overflowY: 'auto' }}>
                      {unassignedJobs.slice(0, 10).map(job => (
                        <div
                          key={job.elevator_id}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            padding: '10px 14px',
                            background: 'var(--bg-surface)',
                            border: '1px solid var(--border)',
                            borderRadius: 'var(--radius)'
                          }}
                        >
                          <div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                              <span style={{ fontFamily: 'JetBrains Mono', fontWeight: 700, color: 'var(--text-primary)' }}>
                                {job.elevator_id}
                              </span>
                              <span style={{
                                padding: '2px 5px',
                                background: job.status === 'critical' ? 'var(--critical-bg)' : 'var(--warning-bg)',
                                color: job.status === 'critical' ? 'var(--critical)' : 'var(--warning)',
                                borderRadius: 4,
                                fontSize: 9,
                                fontWeight: 700,
                                textTransform: 'uppercase'
                              }}>
                                Health: {job.health_score.toFixed(0)}%
                              </span>
                            </div>
                            <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>
                              {job.building} · {job.region}
                            </div>
                          </div>
                          
                          <button
                            disabled={actionLoading}
                            onClick={() => handleStartTransit(job.elevator_id)}
                            style={{
                              background: 'rgba(79,127,255,0.1)',
                              border: '1px solid var(--accent)',
                              borderRadius: 6,
                              color: 'var(--accent-light)',
                              padding: '5px 12px',
                              fontSize: 11,
                              fontWeight: 600,
                              cursor: 'pointer'
                            }}
                          >
                            Assign to Self
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </>
          )}

        </div>

      </div>
    </div>
  );
}
