/**
 * Health Score Engine
 * Computes a 0–100 composite health score for each elevator.
 * 
 * Penalty breakdown:
 *   Temperature penalty  → max 30 pts
 *   Usage penalty        → max 20 pts
 *   Vibration penalty    → max 20 pts
 *   Brake wear penalty   → max 20 pts
 *   Fault code penalty   → max 10 pts
 */

function computeHealthScore({ motor_temperature, trips_today, vibration_level, brake_pad_wear, fault_codes = [], age_years = 0 }) {
  let score = 100;

  // Temperature penalty (normal < 70°C, critical > 90°C)
  if (motor_temperature > 70) {
    const excess = motor_temperature - 70;
    score -= Math.min(30, excess * 1.5);
  }

  // Usage penalty (normal < 300 trips/day)
  if (trips_today > 300) {
    const excess = trips_today - 300;
    score -= Math.min(20, excess * 0.05);
  }

  // Vibration penalty (normal < 0.15)
  if (vibration_level > 0.15) {
    const excess = vibration_level - 0.15;
    score -= Math.min(20, excess * 100);
  }

  // Brake wear penalty (0 = new, 1 = fully worn)
  score -= Math.min(20, brake_pad_wear * 25);

  // Fault code penalty (5 pts each, max 10)
  score -= Math.min(10, fault_codes.length * 5);

  // Age factor (subtle baseline reduction)
  score -= Math.min(5, age_years * 0.3);

  return Math.max(0, Math.min(100, score));
}

/**
 * Categorize health score into status
 */
function getStatusFromScore(score) {
  if (score >= 75) return 'healthy';
  if (score >= 50) return 'warning';
  return 'critical';
}

module.exports = { computeHealthScore, getStatusFromScore };
