const mongoose = require('mongoose');

const alertSchema = new mongoose.Schema({
  elevator_id: { type: String, required: true },
  building: { type: String },
  severity: { type: String, enum: ['info', 'warning', 'critical'], default: 'info' },
  message: { type: String, required: true },
  resolved: { type: Boolean, default: false },
  created_at: { type: Date, default: Date.now },
  resolved_at: { type: Date }
});

alertSchema.index({ elevator_id: 1 });
alertSchema.index({ severity: 1 });
alertSchema.index({ resolved: 1 });

module.exports = mongoose.model('Alert', alertSchema);
