import { useElevators } from '../context/ElevatorContext';
import { useMemo } from 'react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, PieChart, Pie, Cell, LineChart, Line, Legend
} from 'recharts';

const COLORS = ['#22d989', '#f5a623', '#ff4757', '#4f7fff', '#7c3aed'];

const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload?.length) {
    return (
      <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 8, padding: '8px 14px', fontSize: 12 }}>
        <div style={{ color: 'var(--text-muted)', marginBottom: 4 }}>{label}</div>
        {payload.map(p => <div key={p.name} style={{ color: p.color }}>{p.name}: {typeof p.value === 'number' ? p.value.toFixed(1) : p.value}</div>)}
      </div>
    );
  }
  return null;
};

export default function Analytics() {
  const { elevators } = useElevators();

  const topRisk = useMemo(() =>
    [...elevators].sort((a, b) => b.failure_probability - a.failure_probability).slice(0, 10),
    [elevators]
  );

  const healthDistribution = useMemo(() => {
    const bins = [
      { range: '0–25%', count: 0, color: '#ff4757' },
      { range: '25–50%', count: 0, color: '#ff6432' },
      { range: '50–75%', count: 0, color: '#f5a623' },
      { range: '75–100%', count: 0, color: '#22d989' },
    ];
    elevators.forEach(e => {
      if (e.health_score < 25) bins[0].count++;
      else if (e.health_score < 50) bins[1].count++;
      else if (e.health_score < 75) bins[2].count++;
      else bins[3].count++;
    });
    return bins;
  }, [elevators]);

  const statusPie = useMemo(() => [
    { name: 'Healthy', value: elevators.filter(e => e.status === 'healthy').length, color: '#22d989' },
    { name: 'Warning', value: elevators.filter(e => e.status === 'warning').length, color: '#f5a623' },
    { name: 'Critical', value: elevators.filter(e => e.status === 'critical').length, color: '#ff4757' },
  ], [elevators]);

  const buildingRisk = useMemo(() => {
    const map = {};
    elevators.forEach(e => {
      if (!map[e.building]) map[e.building] = { building: e.building, elevators: 0, avgRisk: 0, total: 0 };
      map[e.building].elevators++;
      map[e.building].total += e.failure_probability * 100;
    });
    return Object.values(map)
      .map(b => ({ ...b, avgRisk: parseFloat((b.total / b.elevators).toFixed(1)) }))
      .sort((a, b) => b.avgRisk - a.avgRisk)
      .slice(0, 8);
  }, [elevators]);

  return (
    <>
      <div style={{ marginBottom: 24 }}>
        <h1 style={{ fontSize: 22, fontWeight: 800 }}>Fleet Analytics</h1>
        <div style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 4 }}>
          Comprehensive analysis of {elevators.length} elevators across Chennai
        </div>
      </div>

      <div className="two-col">
        {/* Top 10 Risk Elevators */}
        <div className="card">
          <div className="card-header">
            <span className="card-title">🎯 Top 10 Failure Risk</span>
          </div>
          <div className="card-body">
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={topRisk} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(99,130,255,0.08)" horizontal={false} />
                <XAxis type="number" domain={[0, 100]} tick={{ fill: '#4a5978', fontSize: 10 }} tickLine={false} tickFormatter={v => `${v}%`} />
                <YAxis type="category" dataKey="elevator_id" tick={{ fill: '#8896b3', fontSize: 10, fontFamily: 'JetBrains Mono' }} tickLine={false} width={50} />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="failure_probability" name="Failure Risk %" radius={[0, 4, 4, 0]}
                  fill="#ff4757"
                  label={{ position: 'right', formatter: v => `${(v * 100).toFixed(0)}%`, fill: '#8896b3', fontSize: 10 }}>
                  {topRisk.map((entry, i) => (
                    <Cell key={i} fill={entry.failure_probability > 0.7 ? '#ff4757' : entry.failure_probability > 0.4 ? '#f5a623' : '#22d989'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Fleet Status Pie */}
        <div className="card">
          <div className="card-header">
            <span className="card-title">📊 Fleet Status Distribution</span>
          </div>
          <div className="card-body" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            <ResponsiveContainer width="100%" height={200}>
              <PieChart>
                <Pie data={statusPie} cx="50%" cy="50%" outerRadius={80} innerRadius={48} dataKey="value" paddingAngle={3}>
                  {statusPie.map((entry, i) => (
                    <Cell key={i} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip formatter={(v, n) => [`${v} elevators`, n]} />
              </PieChart>
            </ResponsiveContainer>
            <div style={{ display: 'flex', gap: 20, marginTop: 4 }}>
              {statusPie.map(s => (
                <div key={s.name} style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13 }}>
                  <div style={{ width: 10, height: 10, borderRadius: 3, background: s.color }} />
                  <span style={{ color: 'var(--text-secondary)' }}>{s.name}</span>
                  <strong style={{ color: s.color }}>{s.value}</strong>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="two-col">
        {/* Health Distribution */}
        <div className="card">
          <div className="card-header">
            <span className="card-title">📉 Health Score Distribution</span>
          </div>
          <div className="card-body">
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={healthDistribution}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(99,130,255,0.08)" />
                <XAxis dataKey="range" tick={{ fill: '#4a5978', fontSize: 11 }} tickLine={false} />
                <YAxis tick={{ fill: '#4a5978', fontSize: 10 }} tickLine={false} axisLine={false} />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="count" name="Elevators" radius={[4, 4, 0, 0]}>
                  {healthDistribution.map((entry, i) => (
                    <Cell key={i} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Building Risk Ranking */}
        <div className="card">
          <div className="card-header">
            <span className="card-title">🏢 Building Risk Ranking</span>
          </div>
          <div className="card-body">
            <table className="risk-table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Building</th>
                  <th>Elevators</th>
                  <th>Avg Risk</th>
                </tr>
              </thead>
              <tbody>
                {buildingRisk.map((b, i) => (
                  <tr key={b.building}>
                    <td style={{ color: 'var(--text-muted)', fontWeight: 600 }}>{i + 1}</td>
                    <td style={{ color: 'var(--text-primary)' }}>{b.building}</td>
                    <td style={{ color: 'var(--text-secondary)' }}>{b.elevators}</td>
                    <td>
                      <span className={`risk-badge ${b.avgRisk > 60 ? 'CRITICAL' : b.avgRisk > 35 ? 'HIGH' : b.avgRisk > 15 ? 'MEDIUM' : 'LOW'}`}>
                        {b.avgRisk}%
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </>
  );
}
