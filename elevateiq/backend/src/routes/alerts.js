const express = require('express');
const router = express.Router();
const Alert = require('../models/Alert');

// GET /api/alerts — Get all unresolved alerts
router.get('/', async (req, res) => {
  try {
    const alerts = await Alert.find({ resolved: false })
      .sort({ created_at: -1 })
      .limit(50)
      .lean();
    res.json(alerts);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PATCH /api/alerts/:id/resolve — Resolve an alert
router.patch('/:id/resolve', async (req, res) => {
  try {
    const alert = await Alert.findByIdAndUpdate(
      req.params.id,
      { resolved: true, resolved_at: new Date() },
      { new: true }
    );
    if (!alert) return res.status(404).json({ error: 'Alert not found' });
    res.json(alert);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
