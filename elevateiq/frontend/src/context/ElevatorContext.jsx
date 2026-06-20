import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { io } from 'socket.io-client';

const ElevatorContext = createContext(null);

const API_BASE = 'http://localhost:5000/api';

export function ElevatorProvider({ children }) {
  const [elevators, setElevators] = useState([]);
  const [summary, setSummary] = useState({ total: 0, healthy: 0, warning: 0, critical: 0, avg_health: 0 });
  const [regions, setRegions] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [connected, setConnected] = useState(false);
  const [lastUpdate, setLastUpdate] = useState(null);

  // Fetch initial data
  const fetchElevators = useCallback(async () => {
    try {
      const res = await fetch(`${API_BASE}/elevators`);
      const data = await res.json();
      setElevators(data.elevators || []);
      setSummary(data.summary || {});
      setLoading(false);
    } catch (err) {
      console.error('Failed to fetch elevators:', err);
      setLoading(false);
    }
  }, []);

  const fetchAlerts = useCallback(async () => {
    try {
      const res = await fetch(`${API_BASE}/alerts`);
      const data = await res.json();
      setAlerts(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error('Failed to fetch alerts:', err);
    }
  }, []);

  const fetchRegions = useCallback(async () => {
    try {
      const res = await fetch(`${API_BASE}/elevators/regions`);
      const data = await res.json();
      setRegions(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error('Failed to fetch regions:', err);
    }
  }, []);

  useEffect(() => {
    fetchElevators();
    fetchAlerts();
    fetchRegions();

    // WebSocket connection
    const socket = io('http://localhost:5000');

    socket.on('connect', () => {
      setConnected(true);
      console.log('🔌 WebSocket connected');
    });

    socket.on('disconnect', () => {
      setConnected(false);
    });

    socket.on('elevator_update', (updatedElevators) => {
      setElevators(updatedElevators);
      setLastUpdate(new Date());

      // Recompute summary
      const total = updatedElevators.length;
      const healthy = updatedElevators.filter(e => e.status === 'healthy').length;
      const warning = updatedElevators.filter(e => e.status === 'warning').length;
      const critical = updatedElevators.filter(e => e.status === 'critical').length;
      const avg_health = parseFloat((updatedElevators.reduce((s, e) => s + e.health_score, 0) / total).toFixed(1));
      setSummary({ total, healthy, warning, critical, avg_health });
    });

    // Refresh alerts every 30 seconds
    const alertInterval = setInterval(fetchAlerts, 30000);

    return () => {
      socket.disconnect();
      clearInterval(alertInterval);
    };
  }, [fetchElevators, fetchAlerts]);

  const resolveAlert = async (alertId) => {
    await fetch(`${API_BASE}/alerts/${alertId}/resolve`, { method: 'PATCH' });
    setAlerts(prev => prev.filter(a => a._id !== alertId));
  };

  const dispatchEngineer = async (id, engineerName) => {
    try {
      const res = await fetch(`${API_BASE}/elevators/${id}/dispatch`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ engineerName })
      });
      const updated = await res.json();
      setElevators(prev => prev.map(e => e.elevator_id === id ? { ...e, ...updated } : e));
      fetchRegions();
      return updated;
    } catch (err) {
      console.error('Failed to dispatch engineer:', err);
    }
  };

  const resolveRepair = async (id) => {
    try {
      const res = await fetch(`${API_BASE}/elevators/${id}/resolve-repair`, {
        method: 'POST'
      });
      const updated = await res.json();
      setElevators(prev => prev.map(e => e.elevator_id === id ? { ...e, ...updated } : e));
      fetchRegions();
      return updated;
    } catch (err) {
      console.error('Failed to resolve repair:', err);
    }
  };

  const rescheduleAppointment = async (id, queueDay, queueSlot, engineer) => {
    try {
      const res = await fetch(`${API_BASE}/elevators/${id}/reschedule`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ queueDay, queueSlot, engineer })
      });
      const updated = await res.json();
      setElevators(prev => prev.map(e => e.elevator_id === id ? { ...e, ...updated } : e));
      fetchRegions();
      return updated;
    } catch (err) {
      console.error('Failed to reschedule appointment:', err);
    }
  };

  return (
    <ElevatorContext.Provider value={{
      elevators, summary, regions, alerts, loading, connected, lastUpdate,
      fetchElevators, fetchRegions, resolveAlert, dispatchEngineer, resolveRepair, rescheduleAppointment
    }}>
      {children}
    </ElevatorContext.Provider>
  );
}

export const useElevators = () => useContext(ElevatorContext);
export { API_BASE };
