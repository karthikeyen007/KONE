const express = require('express');
const router = express.Router();
const Elevator = require('../models/Elevator');

// GET /api/elevators — Get all elevators (summary for grid)
router.get('/', async (req, res) => {
  try {
    const { status, risk } = req.query;
    const filter = {};
    if (status) filter.status = status;
    if (risk) filter.risk_level = risk;

    const elevators = await Elevator.find(filter)
      .sort({ health_score: 1 })
      .lean();

    // Fleet summary
    const summary = {
      total: elevators.length,
      healthy: elevators.filter(e => e.status === 'healthy').length,
      warning: elevators.filter(e => e.status === 'warning').length,
      critical: elevators.filter(e => e.status === 'critical').length,
      avg_health: parseFloat((elevators.reduce((s, e) => s + e.health_score, 0) / elevators.length).toFixed(1))
    };

    res.json({ summary, elevators });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/elevators/regions — Group elevators by region with summary stats
router.get('/regions', async (req, res) => {
  try {
    const summary = await Elevator.aggregate([
      {
        $group: {
          _id: "$region",
          total: { $sum: 1 },
          avg_health: { $avg: "$health_score" },
          healthy: { $sum: { $cond: [{ $eq: ["$status", "healthy"] }, 1, 0] } },
          warning: { $sum: { $cond: [{ $eq: ["$status", "warning"] }, 1, 0] } },
          critical: { $sum: { $cond: [{ $eq: ["$status", "critical"] }, 1, 0] } }
        }
      },
      {
        $project: {
          region: "$_id",
          total: 1,
          avg_health: { $round: ["$avg_health", 1] },
          healthy: 1,
          warning: 1,
          critical: 1,
          _id: 0
        }
      }
    ]);
    res.json(summary);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/elevators/stats/top-risk — Top 10 riskiest elevators
router.get('/stats/top-risk', async (req, res) => {
  try {
    const top = await Elevator.find({})
      .sort({ failure_probability: -1 })
      .limit(10)
      .select('elevator_id building health_score failure_probability risk_level status')
      .lean();
    res.json(top);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/elevators/simulator/config — Retrieve simulation settings
router.get('/simulator/config', (req, res) => {
  const { simulatorConfig } = require('../simulator/elevatorSimulator');
  res.json(simulatorConfig);
});

// POST /api/elevators/simulator/config — Update simulation settings
router.post('/simulator/config', (req, res) => {
  const { simulatorConfig } = require('../simulator/elevatorSimulator');
  const { paused, degradationSpeed, stressedRegion, stressedElevator } = req.body;
  
  if (paused !== undefined) simulatorConfig.paused = !!paused;
  if (degradationSpeed !== undefined) simulatorConfig.degradationSpeed = Number(degradationSpeed) || 1;
  if (stressedRegion !== undefined) simulatorConfig.stressedRegion = stressedRegion || null;
  if (stressedElevator !== undefined) simulatorConfig.stressedElevator = stressedElevator || null;
  
  res.json({ message: 'Simulator configuration updated', config: simulatorConfig });
});

// POST /api/elevators/simulator/reset — Reset and re-seed the fleet
router.post('/simulator/reset', async (req, res) => {
  try {
    const { seedElevators } = require('../simulator/elevatorSimulator');
    const Alert = require('../models/Alert');
    await Elevator.deleteMany({});
    await Alert.deleteMany({});
    await seedElevators();
    res.json({ message: 'Fleet reset and re-seeded successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/elevators/:id — Get full detail for one elevator
router.get('/:id', async (req, res) => {
  try {
    const elevator = await Elevator.findOne({ elevator_id: req.params.id }).lean();
    if (!elevator) return res.status(404).json({ error: 'Elevator not found' });
    res.json(elevator);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/elevators/:id/dispatch — Dispatch a technician manually or via appointment
router.post('/:id/dispatch', async (req, res) => {
  try {
    const { engineerName } = req.body;
    const ENGINEERS = ['Priya Sundar', 'Ramesh Kumar', 'Anand Pillai', 'Sathish Raj'];
    const chosenEngineer = engineerName || ENGINEERS[Math.floor(Math.random() * ENGINEERS.length)];

    const elevator = await Elevator.findOne({ elevator_id: req.params.id });
    if (!elevator) return res.status(404).json({ error: 'Elevator not found' });

    elevator.operations = {
      type: elevator.status === 'critical' ? 'emergency' : 'preventive',
      status: 'scheduled',
      engineer: chosenEngineer,
      appointment_time: new Date(),
      queue_day: elevator.operations?.queue_day || null,
      queue_slot: elevator.operations?.queue_slot || null,
      eta_seconds: 15,
      logs: [{
        timestamp: new Date(),
        message: `Manual dispatch initiated. Technician ${chosenEngineer} assigned (Distance: 1.5km).`
      }]
    };

    await elevator.save();
    res.json(elevator);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/elevators/:id/resolve-repair — Manually complete a repair and clear telemetry anomalies
router.post('/:id/resolve-repair', async (req, res) => {
  try {
    const elevator = await Elevator.findOne({ elevator_id: req.params.id });
    if (!elevator) return res.status(404).json({ error: 'Elevator not found' });

    const Alert = require('../models/Alert');
    await Alert.updateMany(
      { elevator_id: elevator.elevator_id, resolved: false },
      { resolved: true, resolved_at: new Date() }
    );

    elevator.health_score = 100;
    elevator.motor_temperature = 65;
    elevator.vibration_level = 0.05;
    elevator.brake_pad_wear = 0.05;
    elevator.trips_today = 0;
    elevator.door_cycles_today = 0;
    elevator.fault_codes = [];
    elevator.failure_probability = 0.01;
    elevator.risk_level = 'LOW';
    elevator.status = 'healthy';
    
    elevator.operations = {
      type: 'none',
      status: 'idle',
      engineer: null,
      appointment_time: null,
      queue_day: null,
      queue_slot: null,
      eta_seconds: 0,
      logs: []
    };

    await elevator.save();
    res.json(elevator);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/elevators/:id/reschedule — Reschedule a preventive maintenance appointment
router.post('/:id/reschedule', async (req, res) => {
  try {
    const { queueDay, queueSlot, engineer } = req.body;
    const elevator = await Elevator.findOne({ elevator_id: req.params.id });
    if (!elevator) return res.status(404).json({ error: 'Elevator not found' });

    if (!elevator.operations || elevator.operations.type === 'none') {
      elevator.operations = {
        type: 'preventive',
        status: 'idle',
        engineer: engineer || null,
        appointment_time: null,
        queue_day: queueDay,
        queue_slot: queueSlot,
        eta_seconds: 0,
        logs: []
      };
    } else {
      elevator.operations.queue_day = queueDay;
      elevator.operations.queue_slot = queueSlot;
      if (engineer) elevator.operations.engineer = engineer;
    }

    elevator.operations.logs.push({
      timestamp: new Date(),
      message: `Appointment rescheduled to ${queueDay} at ${queueSlot} with technician ${engineer || 'Unassigned'}.`
    });

    await elevator.save();
    res.json(elevator);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
