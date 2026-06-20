import { useNavigate } from 'react-router-dom';
import HealthRing from './HealthRing';
import { Thermometer, ArrowUpDown } from 'lucide-react';

export default function ElevatorCard({ elevator }) {
  const navigate = useNavigate();
  const { elevator_id, building, current_floor, door_status, health_score, motor_temperature, trips_today, status, fault_codes, operations } = elevator;

  return (
    <div
      className={`elevator-card ${status}`}
      onClick={() => navigate(`/elevator/${elevator_id}`)}
      title={`${elevator_id} — ${building}`}
    >
      <div className="elevator-card-header">
        <span className="elevator-id">{elevator_id}</span>
        <span className={`status-dot ${status}`} />
      </div>

      <div className="health-ring-container">
        <HealthRing score={health_score} size={60} strokeWidth={5} />
      </div>

      <div className="elevator-meta">
        <div className="meta-item">
          <span className="meta-label">Floor</span>
          <span className="meta-value">{current_floor}</span>
        </div>
        <div className="meta-item">
          <span className="meta-label">Door</span>
          <span className="meta-value" style={{ textTransform: 'capitalize', fontSize: 11 }}>{door_status}</span>
        </div>
        <div className="meta-item">
          <span className="meta-label">
            <Thermometer size={9} style={{ display: 'inline', marginRight: 2 }} />
            Temp
          </span>
          <span className="meta-value" style={{ color: motor_temperature > 85 ? 'var(--critical)' : motor_temperature > 70 ? 'var(--warning)' : 'var(--text-secondary)' }}>
            {motor_temperature?.toFixed(0)}°C
          </span>
        </div>
        <div className="meta-item">
          <span className="meta-label">
            <ArrowUpDown size={9} style={{ display: 'inline', marginRight: 2 }} />
            Trips
          </span>
          <span className="meta-value">{trips_today}</span>
        </div>
      </div>

      {fault_codes?.length > 0 && (
        <div style={{ marginTop: 8, display: 'flex', flexWrap: 'wrap' }}>
          {fault_codes.slice(0, 2).map(f => (
            <span key={f} className="fault-tag">{f.replace(/_/g, ' ')}</span>
          ))}
        </div>
      )}

      {operations && operations.type !== 'none' && (
        <div style={{
          marginTop: 8,
          padding: '3px 6px',
          borderRadius: 4,
          fontSize: 9,
          fontWeight: 700,
          textTransform: 'uppercase',
          display: 'inline-flex',
          alignItems: 'center',
          gap: 4,
          background: operations.type === 'emergency' ? 'var(--critical-bg)' : 'rgba(124, 58, 237, 0.15)',
          color: operations.type === 'emergency' ? 'var(--critical)' : '#a78bfa',
          border: `1px solid ${operations.type === 'emergency' ? 'rgba(255, 71, 87, 0.2)' : 'rgba(124, 58, 237, 0.2)'}`
        }}>
          {operations.type === 'emergency' ? '🚨 Dispatched' : `📅 Enqueued: ${operations.queue_day?.substring(0, 3)}`}
        </div>
      )}

      <div className="elevator-building">{building}</div>
    </div>
  );
}
