import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useElevators } from '../context/ElevatorContext';
import { Bell, CheckCircle, AlertTriangle } from 'lucide-react';

function timeAgo(date) {
  const diff = Math.floor((Date.now() - new Date(date)) / 1000);
  if (diff < 60) return `${diff}s ago`;
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  return `${Math.floor(diff / 3600)}h ago`;
}

const SEVERITY_ICON = {
  critical: '🔴',
  warning: '⚠️',
  info: 'ℹ️'
};

export default function AlertFeed({ maxItems = 8 }) {
  const { alerts, resolveAlert } = useElevators();
  const navigate = useNavigate();
  const feedRef = useRef(null);

  if (alerts.length === 0) {
    return (
      <div style={{ textAlign: 'center', padding: '24px 0', color: 'var(--healthy)' }}>
        <CheckCircle size={32} style={{ marginBottom: 8 }} />
        <div style={{ fontSize: 14, fontWeight: 600 }}>All Clear</div>
        <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4 }}>No active alerts in the fleet</div>
      </div>
    );
  }

  return (
    <div className="alert-feed" ref={feedRef}>
      {alerts.slice(0, maxItems).map(alert => (
        <div
          key={alert._id}
          className={`alert-item ${alert.severity}`}
          style={{ cursor: 'pointer' }}
          onClick={() => navigate(`/elevator/${alert.elevator_id}`)}
        >
          <span className="alert-severity-icon">{SEVERITY_ICON[alert.severity]}</span>
          <div className="alert-content">
            <div className="alert-message">{alert.message}</div>
            <div className="alert-time">
              {alert.building && <span style={{ marginRight: 6 }}>{alert.building} ·</span>}
              {timeAgo(alert.created_at)}
            </div>
          </div>
          <button
            onClick={(e) => {
              e.stopPropagation();
              resolveAlert(alert._id);
            }}
            style={{
              background: 'transparent', border: 'none', cursor: 'pointer',
              color: 'var(--text-muted)', padding: 4, borderRadius: 6,
              display: 'flex', alignItems: 'center'
            }}
            title="Resolve alert"
          >
            <CheckCircle size={14} />
          </button>
        </div>
      ))}
    </div>
  );
}
