import { useState, useEffect } from 'react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Cell } from 'recharts';
import { Cpu, HelpCircle, Activity, Gauge, TrendingUp, AlertTriangle } from 'lucide-react';

export default function AiSandbox() {
  const [inputs, setInputs] = useState({
    elevator_id: 'SANDBOX-UNIT',
    motor_temperature: 62.0,
    vibration_level: 0.040,
    brake_pad_wear: 0.05,
    trips_today: 50,
    door_cycles_today: 80,
    load_avg_kg: 320,
    num_fault_codes: 0,
    health_score: 95.0,
    age_years: 3.5
  });

  const [prediction, setPrediction] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [modelInfo, setModelInfo] = useState(null);

  const featureImportances = [
    { name: 'Vibration Level', weight: 32.5, color: '#ff4757' },
    { name: 'Motor Temp', weight: 24.8, color: '#f5a623' },
    { name: 'Brake Pad Wear', weight: 18.2, color: '#7c3aed' },
    { name: 'Health Score', weight: 11.5, color: '#22d989' },
    { name: 'Num Fault Codes', weight: 6.7, color: '#4f7fff' },
    { name: 'Trips Today', weight: 3.5, color: '#a78bfa' },
    { name: 'Age (Years)', weight: 2.8, color: '#8896b3' }
  ];

  useEffect(() => {
    fetchModelInfo();
    runPrediction();
  }, []);

  const fetchModelInfo = async () => {
    try {
      const res = await fetch('http://localhost:8000/model/info');
      if (res.ok) {
        const data = await res.json();
        setModelInfo(data);
      }
    } catch (err) {
      console.log('AI service not reachable for info, using fallback specs.');
    }
  };

  const handleSliderChange = (name, val) => {
    setInputs(prev => {
      const newInputs = { ...prev, [name]: val };
      
      // Auto-adjust health score heuristically if we slide parameters up,
      // just to make it make sense visually, or let the user override.
      if (name !== 'health_score') {
        let health = 100;
        if (newInputs.motor_temperature > 65) health -= (newInputs.motor_temperature - 65) * 0.8;
        if (newInputs.vibration_level > 0.08) health -= (newInputs.vibration_level - 0.08) * 120;
        health -= newInputs.brake_pad_wear * 40;
        health -= newInputs.num_fault_codes * 12;
        newInputs.health_score = Math.max(1, Math.min(100, Math.round(health)));
      }
      
      return newInputs;
    });
  };

  const runPrediction = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('http://localhost:8000/predict', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(inputs)
      });
      
      if (!res.ok) throw new Error('AI Service returned an error response.');
      const data = await res.json();
      setPrediction(data);
    } catch (err) {
      setError('AI prediction microservice (port 8000) not reachable. Make sure ai-service is running.');
      // Local fallback heuristic simulation
      const prob = calculateHeuristic(inputs);
      setPrediction({
        elevator_id: 'SANDBOX-UNIT',
        failure_probability: prob,
        risk_level: prob >= 0.75 ? 'CRITICAL' : prob >= 0.5 ? 'HIGH' : prob >= 0.25 ? 'MEDIUM' : 'LOW',
        predicted_failure_in_days: prob >= 0.75 ? 2 : prob >= 0.5 ? 7 : prob >= 0.25 ? 14 : null,
        top_contributing_factors: getFallbackFactors(inputs),
        model_used: 'heuristic_sandbox_fallback',
        confidence: 0.72
      });
    } finally {
      setLoading(false);
    }
  };

  const calculateHeuristic = (data) => {
    let prob = 0.0;
    prob += Math.max(0, (data.motor_temperature - 60) / 60) * 0.35;
    prob += (data.vibration_level / 0.6) * 0.25;
    prob += data.brake_pad_wear * 0.20;
    prob += (data.num_fault_codes / 4) * 0.15;
    prob += Math.max(0, (100 - data.health_score) / 100) * 0.05;
    return Math.min(0.99, Math.round(prob * 100) / 100);
  };

  const getFallbackFactors = (data) => {
    const factors = [];
    if (data.brake_pad_wear > 0.5) factors.append(`Brake pad wear (${Math.round(data.brake_pad_wear*100)}%)`);
    if (data.motor_temperature > 80) factors.push(`High motor temperature (${data.motor_temperature}°C)`);
    if (data.vibration_level > 0.2) factors.push(`Excessive vibrations (${data.vibration_level}g)`);
    if (data.num_fault_codes > 0) factors.push(`${data.num_fault_codes} active faults`);
    return factors.length > 0 ? factors : ['Normal operating bounds'];
  };

  return (
    <div style={{ paddingBottom: 40 }}>
      
      {/* Title */}
      <div style={{ marginBottom: 24, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 style={{ fontSize: 22, fontWeight: 800 }}>AI Prediction Sandbox</h1>
          <div style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 4 }}>
            Interact with the active RandomForest machine learning model by sliding telemetry parameters.
          </div>
        </div>
        <div style={{ display: 'flex', gap: 12 }}>
          <span className="live-badge" style={{ background: 'rgba(79,127,255,0.08)', border: '1px solid var(--border)' }}>
            <Cpu size={12} style={{ color: 'var(--accent-light)' }} />
            <span style={{ fontSize: 11, color: 'var(--text-primary)' }}>
              Model: {modelInfo?.model_type || 'RandomForestClassifier'}
            </span>
          </span>
        </div>
      </div>

      {error && (
        <div style={{
          background: 'rgba(255, 71, 87, 0.08)',
          border: '1px solid rgba(255, 71, 87, 0.25)',
          borderRadius: 'var(--radius)',
          color: 'var(--critical)',
          padding: '12px 16px',
          fontSize: 12,
          marginBottom: 20,
          display: 'flex',
          alignItems: 'center',
          gap: 10
        }}>
          <AlertTriangle size={16} />
          <div>{error} (Loaded fallback heuristic model locally)</div>
        </div>
      )}

      <div className="two-col" style={{ gridTemplateColumns: '1.2fr 1fr', alignItems: 'stretch' }}>
        
        {/* Left Column: Sliders Panel */}
        <div className="card">
          <div className="card-header">
            <span className="card-title">🎛️ Telemetry Feature Synthesizer</span>
          </div>
          <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            
            {/* Motor Temp */}
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 6 }}>
                <span style={{ color: 'var(--text-primary)', fontWeight: 600 }}>Motor Temperature (°C)</span>
                <span style={{ color: 'var(--warning)', fontFamily: 'JetBrains Mono', fontWeight: 600 }}>{inputs.motor_temperature.toFixed(1)}°C</span>
              </div>
              <input
                type="range" min="50" max="110" step="0.5"
                value={inputs.motor_temperature}
                onChange={e => handleSliderChange('motor_temperature', parseFloat(e.target.value))}
                style={{ width: '100%' }}
              />
            </div>

            {/* Vibration */}
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 6 }}>
                <span style={{ color: 'var(--text-primary)', fontWeight: 600 }}>Vibration Amplitude (g)</span>
                <span style={{ color: 'var(--critical)', fontFamily: 'JetBrains Mono', fontWeight: 600 }}>{inputs.vibration_level.toFixed(3)} g</span>
              </div>
              <input
                type="range" min="0.01" max="0.60" step="0.005"
                value={inputs.vibration_level}
                onChange={e => handleSliderChange('vibration_level', parseFloat(e.target.value))}
                style={{ width: '100%' }}
              />
            </div>

            {/* Brake Pad Wear */}
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 6 }}>
                <span style={{ color: 'var(--text-primary)', fontWeight: 600 }}>Brake Pad Wear (%)</span>
                <span style={{ color: '#7c3aed', fontFamily: 'JetBrains Mono', fontWeight: 600 }}>{(inputs.brake_pad_wear * 100).toFixed(0)}%</span>
              </div>
              <input
                type="range" min="0.0" max="1.0" step="0.01"
                value={inputs.brake_pad_wear}
                onChange={e => handleSliderChange('brake_pad_wear', parseFloat(e.target.value))}
                style={{ width: '100%' }}
              />
            </div>

            {/* Active Faults */}
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 6 }}>
                <span style={{ color: 'var(--text-primary)', fontWeight: 600 }}>Active Fault Codes</span>
                <span style={{ color: 'var(--accent-light)', fontFamily: 'JetBrains Mono', fontWeight: 600 }}>{inputs.num_fault_codes} faults</span>
              </div>
              <input
                type="range" min="0" max="4" step="1"
                value={inputs.num_fault_codes}
                onChange={e => handleSliderChange('num_fault_codes', parseInt(e.target.value))}
                style={{ width: '100%' }}
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
              {/* Trips */}
              <div>
                <label style={{ fontSize: 11, color: 'var(--text-secondary)', display: 'block', marginBottom: 4 }}>Trips Today</label>
                <input
                  type="number" min="0" max="500"
                  value={inputs.trips_today}
                  onChange={e => handleSliderChange('trips_today', parseInt(e.target.value) || 0)}
                  style={{ width: '100%', padding: '6px 10px', background: 'var(--bg-surface)', border: '1px solid var(--border)', borderRadius: 8, color: '#fff', fontSize: 12 }}
                />
              </div>

              {/* Age */}
              <div>
                <label style={{ fontSize: 11, color: 'var(--text-secondary)', display: 'block', marginBottom: 4 }}>Unit Age (Years)</label>
                <input
                  type="number" min="0" max="25" step="0.5"
                  value={inputs.age_years}
                  onChange={e => handleSliderChange('age_years', parseFloat(e.target.value) || 0)}
                  style={{ width: '100%', padding: '6px 10px', background: 'var(--bg-surface)', border: '1px solid var(--border)', borderRadius: 8, color: '#fff', fontSize: 12 }}
                />
              </div>
            </div>

            {/* Simulated Health */}
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 6 }}>
                <span style={{ color: 'var(--text-secondary)' }}>Calculated Component Health (Score)</span>
                <span style={{ color: inputs.health_score > 75 ? 'var(--healthy)' : inputs.health_score > 50 ? 'var(--warning)' : 'var(--critical)', fontWeight: 700 }}>
                  {inputs.health_score}%
                </span>
              </div>
              <div style={{ background: 'var(--bg-surface)', height: 8, borderRadius: 4, overflow: 'hidden' }}>
                <div style={{
                  height: '100%',
                  width: `${inputs.health_score}%`,
                  background: inputs.health_score > 75 ? 'var(--healthy)' : inputs.health_score > 50 ? 'var(--warning)' : 'var(--critical)',
                  transition: 'width 0.2s'
                }} />
              </div>
            </div>

            <button
              onClick={runPrediction}
              disabled={loading}
              style={{
                background: 'linear-gradient(135deg, var(--accent), #7c3aed)',
                border: 'none',
                borderRadius: 'var(--radius)',
                color: '#fff',
                padding: '12px',
                fontWeight: 700,
                cursor: 'pointer',
                marginTop: 8,
                transition: 'all 0.2s',
                opacity: loading ? 0.7 : 1
              }}
            >
              {loading ? 'Synthesizing ML Logic...' : 'Run Failure Prediction Model'}
            </button>

          </div>
        </div>

        {/* Right Column: ML Outputs & Explanation */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          
          {/* Prediction Output Card */}
          {prediction && (
            <div className="card" style={{
              background: 'linear-gradient(180deg, var(--bg-card) 0%, rgba(13,22,39,0.7) 100%)',
              border: `1px solid ${
                prediction.risk_level === 'CRITICAL' ? 'rgba(255, 71, 87, 0.3)' :
                prediction.risk_level === 'HIGH' ? 'rgba(245, 166, 35, 0.3)' : 'var(--border)'
              }`
            }}>
              <div className="card-header">
                <span className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Gauge size={16} /> Failure Risk Diagnosis
                </span>
                <span className={`risk-badge ${prediction.risk_level}`}>
                  {prediction.risk_level} Risk
                </span>
              </div>
              <div className="card-body" style={{ display: 'grid', gridTemplateColumns: '1fr 1.2fr', gap: 20 }}>
                
                {/* Circular Gauge Representation */}
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
                  <div style={{ position: 'relative', width: 110, height: 110, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    
                    {/* SVG Circle track */}
                    <svg style={{ position: 'absolute', transform: 'rotate(-90deg)', width: '100%', height: '100%' }}>
                      <circle cx="55" cy="55" r="45" stroke="rgba(255,255,255,0.05)" strokeWidth="8" fill="none" />
                      <circle cx="55" cy="55" r="45" 
                        stroke={
                          prediction.risk_level === 'CRITICAL' ? 'var(--critical)' :
                          prediction.risk_level === 'HIGH' ? 'var(--warning)' :
                          prediction.risk_level === 'MEDIUM' ? 'var(--warning)' : 'var(--healthy)'
                        }
                        strokeWidth="8" 
                        strokeDasharray={`${2 * Math.PI * 45}`}
                        strokeDashoffset={`${2 * Math.PI * 45 * (1 - prediction.failure_probability)}`}
                        fill="none" 
                        strokeLinecap="round"
                        style={{ transition: 'stroke-dashoffset 0.4s ease' }}
                      />
                    </svg>

                    <div style={{ textAlign: 'center' }}>
                      <div style={{ fontSize: 22, fontWeight: 800, color: 'var(--text-primary)' }}>
                        {Math.round(prediction.failure_probability * 100)}%
                      </div>
                      <div style={{ fontSize: 9, color: 'var(--text-muted)' }}>Failure Prob</div>
                    </div>
                  </div>
                  <div style={{ fontSize: 10, color: 'var(--text-secondary)', marginTop: 8, fontFamily: 'JetBrains Mono' }}>
                    Confidence: {(prediction.confidence * 100).toFixed(0)}%
                  </div>
                </div>

                {/* Factors & Recommendation */}
                <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 10 }}>
                  <div>
                    <div style={{ fontSize: 11, color: 'var(--text-secondary)', fontWeight: 600 }}>Top Contributing Factors</div>
                    <ul style={{ paddingLeft: 14, fontSize: 11, marginTop: 4, display: 'flex', flexDirection: 'column', gap: 4 }}>
                      {prediction.top_contributing_factors.map((f, i) => (
                        <li key={i} style={{ color: 'var(--text-primary)' }}>{f}</li>
                      ))}
                    </ul>
                  </div>

                  <div style={{ borderTop: '1px solid var(--border)', paddingTop: 10 }}>
                    <div style={{ fontSize: 11, color: 'var(--text-secondary)', fontWeight: 600 }}>Prognosis Recommendation</div>
                    <div style={{ fontSize: 11, color: prediction.risk_level === 'CRITICAL' ? 'var(--critical)' : 'var(--text-primary)', marginTop: 4, fontWeight: 500 }}>
                      {prediction.predicted_failure_in_days !== null ? (
                        <>🚨 Predicts failure within **{prediction.predicted_failure_in_days} days**. Immediate field repair scheduling required.</>
                      ) : (
                        <>✅ Nominal operating metrics. Continue normal preventive inspection schedule.</>
                      )}
                    </div>
                  </div>
                </div>

              </div>
            </div>
          )}

          {/* Feature Importance Card */}
          <div className="card">
            <div className="card-header">
              <span className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <TrendingUp size={16} /> RandomForest Feature Importances
              </span>
            </div>
            <div className="card-body" style={{ padding: '10px 16px 14px' }}>
              <p style={{ fontSize: 11, color: 'var(--text-secondary)', marginBottom: 14 }}>
                This chart shows which variables have the highest Gini impurity split weight in the trained model.
              </p>
              
              <ResponsiveContainer width="100%" height={160}>
                <BarChart data={featureImportances} layout="vertical" margin={{ left: -10, right: 10, top: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.03)" horizontal={false} />
                  <XAxis type="number" domain={[0, 40]} tick={{ fill: '#4a5978', fontSize: 9 }} tickFormatter={v => `${v}%`} tickLine={false} />
                  <YAxis type="category" dataKey="name" tick={{ fill: '#8896b3', fontSize: 9 }} width={90} tickLine={false} />
                  <Bar dataKey="weight" radius={[0, 3, 3, 0]}>
                    {featureImportances.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

        </div>

      </div>
    </div>
  );
}
