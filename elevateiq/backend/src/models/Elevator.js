const mongoose = require('mongoose');

const elevatorSchema = new mongoose.Schema({
  elevator_id: { type: String, required: true, unique: true },
  building: { type: String, required: true },
  location: { type: String, default: 'Chennai' },
  floor_count: { type: Number, default: 10 },
  current_floor: { type: Number, default: 1 },
  door_status: { type: String, enum: ['open', 'closed', 'moving'], default: 'closed' },
  speed_ms: { type: Number, default: 0 },
  motor_temperature: { type: Number, default: 60 },
  vibration_level: { type: Number, default: 0.05 },
  door_cycles_today: { type: Number, default: 0 },
  trips_today: { type: Number, default: 0 },
  load_kg: { type: Number, default: 0 },
  brake_pad_wear: { type: Number, default: 0.05 },
  health_score: { type: Number, default: 100 },
  failure_probability: { type: Number, default: 0 },
  risk_level: { type: String, enum: ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'], default: 'LOW' },
  fault_codes: [{ type: String }],
  age_years: { type: Number, default: 0 },
  last_maintenance: { type: Date, default: Date.now },
  status: { type: String, enum: ['healthy', 'warning', 'critical'], default: 'healthy' },
  region: { type: String, required: true, default: 'OMR Tech Corridor' },
  operations: {
    type: { type: String, enum: ['none', 'emergency', 'preventive'], default: 'none' },
    status: { type: String, enum: ['idle', 'scheduled', 'en_route', 'repairing'], default: 'idle' },
    engineer: { type: String, default: null },
    appointment_time: { type: Date, default: null },
    queue_day: { type: String, default: null },
    queue_slot: { type: String, default: null },
    eta_seconds: { type: Number, default: 0 },
    logs: [{
      timestamp: { type: Date, default: Date.now },
      message: { type: String }
    }]
  },
  updated_at: { type: Date, default: Date.now }
});

// Indexes for fast queries (elevator_id already indexed via unique:true)
elevatorSchema.index({ status: 1 });
elevatorSchema.index({ health_score: 1 });

module.exports = mongoose.model('Elevator', elevatorSchema);
