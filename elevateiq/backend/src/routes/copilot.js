const express = require('express');
const router = express.Router();
const axios = require('axios');
const Elevator = require('../models/Elevator');

// POST /api/copilot/chat
router.post('/chat', async (req, res) => {
  const { message } = req.body;
  if (!message) return res.status(400).json({ error: 'Message is required' });

  try {
    // Fetch live fleet data to inject as context
    const elevators = await Elevator.find({})
      .select('elevator_id building health_score failure_probability risk_level status motor_temperature trips_today fault_codes vibration_level brake_pad_wear')
      .lean();

    const fleetSummary = {
      total: elevators.length,
      healthy: elevators.filter(e => e.status === 'healthy').length,
      warning: elevators.filter(e => e.status === 'warning').length,
      critical: elevators.filter(e => e.status === 'critical').length,
    };

    const criticalList = elevators
      .filter(e => e.status === 'critical' || e.risk_level === 'CRITICAL')
      .sort((a, b) => a.health_score - b.health_score)
      .slice(0, 5)
      .map(e => ({
        id: e.elevator_id,
        building: e.building,
        health: Math.round(e.health_score),
        failure_prob: Math.round(e.failure_probability * 100) + '%',
        faults: e.fault_codes
      }));

    const systemPrompt = `You are ElevateIQ Copilot, an expert AI assistant for KONE elevator maintenance engineers managing a fleet in Chennai, India.

REAL-TIME FLEET DATA:
- Total elevators: ${fleetSummary.total}
- Healthy: ${fleetSummary.healthy}
- Warning: ${fleetSummary.warning}  
- Critical: ${fleetSummary.critical}

CRITICAL ELEVATORS RIGHT NOW:
${JSON.stringify(criticalList, null, 2)}

SAMPLE FLEET DATA (top 15 by risk):
${JSON.stringify(
  elevators.sort((a,b) => b.failure_probability - a.failure_probability).slice(0,15).map(e => ({
    id: e.elevator_id, building: e.building,
    health: Math.round(e.health_score), temp: e.motor_temperature?.toFixed(1),
    risk: e.risk_level, faults: e.fault_codes
  })), null, 2
)}

RULES:
- Be concise and technical
- Always reference specific elevator IDs and building names
- Give actionable maintenance recommendations
- Use professional elevator engineering terminology
- Keep responses under 200 words unless asked for detail`;

    const apiKey = process.env.GEMINI_API_KEY;
    const hasRealKey = apiKey && apiKey !== 'your_gemini_api_key_here' && apiKey.length > 10;

    if (hasRealKey) {
      try {
        // Try Gemini 1.5 Flash (fast, free)
        const geminiRes = await axios.post(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`,
          {
            contents: [
              {
                role: 'user',
                parts: [{ text: systemPrompt + '\n\nEngineer Question: ' + message }]
              }
            ],
            generationConfig: {
              temperature: 0.4,
              maxOutputTokens: 512
            }
          },
          { timeout: 15000 }
        );

        const reply = geminiRes.data?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (reply) {
          return res.json({ reply: reply.trim(), mode: 'gemini-1.5-flash' });
        }
      } catch (geminiErr) {
        console.log('Gemini API error, falling to demo mode:', geminiErr.response?.data?.error?.message || geminiErr.message);
      }
    }

    // Demo mode — intelligent contextual responses using live data
    const demoResponse = generateDemoResponse(message, fleetSummary, elevators, criticalList);
    return res.json({ reply: demoResponse, mode: 'demo' });

  } catch (err) {
    console.error('Copilot error:', err.message);
    res.status(500).json({ error: 'Copilot service error: ' + err.message });
  }
});

/**
 * Smart demo responses using real live elevator data
 */
function generateDemoResponse(message, summary, elevators, criticalList) {
  const msg = message.toLowerCase();

  // Sort for various queries
  const byRisk = [...elevators].sort((a, b) => b.failure_probability - a.failure_probability);
  const byHealth = [...elevators].sort((a, b) => a.health_score - b.health_score);
  const criticals = elevators.filter(e => e.status === 'critical');
  const worst = byHealth[0];

  // — Immediate / urgent attention —
  if (msg.includes('immediate') || msg.includes('urgent') || msg.includes('attention') || msg.includes('now')) {
    const top3 = byRisk.slice(0, 3);
    return `🚨 **Immediate Attention Required — ${criticals.length} Critical Elevators:**

${top3.map((e, i) => `**${i+1}. ${e.elevator_id}** (${e.building})
   Health: ${e.health_score.toFixed(0)}% | Failure Risk: ${(e.failure_probability*100).toFixed(0)}% | Temp: ${e.motor_temperature?.toFixed(1)}°C
   Faults: ${e.fault_codes?.join(', ') || 'None'}`).join('\n\n')}

**Recommended Action:** Dispatch technician to **${top3[0]?.elevator_id}** at **${top3[0]?.building}** immediately. Failure probability exceeds safe threshold.`;
  }

  // — Fleet health / status —
  if (msg.includes('fleet') || msg.includes('status') || msg.includes('overview') || msg.includes('health')) {
    const avgHealth = (elevators.reduce((s, e) => s + e.health_score, 0) / elevators.length).toFixed(1);
    return `📊 **Chennai Fleet Health Report — ${summary.total} Elevators:**

✅ Healthy   : **${summary.healthy}** (${(summary.healthy/summary.total*100).toFixed(0)}%)
⚠️  Warning   : **${summary.warning}** (${(summary.warning/summary.total*100).toFixed(0)}%)
🔴 Critical  : **${summary.critical}** (${(summary.critical/summary.total*100).toFixed(0)}%)

Average Health Score: **${avgHealth}%**

${summary.critical > 0 ? `⚠️ ${summary.critical} elevator(s) require immediate inspection.` : '✅ Fleet is generally in good condition.'}
${summary.warning > 0 ? `📋 ${summary.warning} elevator(s) scheduled for preventive maintenance this week.` : ''}`;
  }

  // — Worst / lowest elevator query —
  if (msg.includes('worst') || msg.includes('lowest') || msg.includes('most risk') || msg.includes('most dangerous')) {
    return `🔍 **Most At-Risk Elevator:**

**${worst?.elevator_id}** at **${worst?.building}**
- Health Score: **${worst?.health_score?.toFixed(0)}%** 🔴
- Motor Temp: **${worst?.motor_temperature?.toFixed(1)}°C**
- Failure Probability: **${(worst?.failure_probability * 100)?.toFixed(0)}%**
- Active Faults: ${worst?.fault_codes?.join(', ') || 'None detected'}
- Risk Level: **${worst?.risk_level}**

**Diagnosis:** ${worst?.motor_temperature > 85 ? 'Critical motor temperature — immediate inspection required.' : worst?.fault_codes?.length > 1 ? 'Multiple active fault codes indicate system degradation.' : 'Health score below safety threshold.'}

**Recommendation:** Schedule emergency maintenance within **24 hours**.`;
  }

  // — Specific elevator ID query —
  const elevIdMatch = message.match(/EL\d{3}/i);
  if (elevIdMatch) {
    const targetId = elevIdMatch[0].toUpperCase();
    const target = elevators.find(e => e.elevator_id === targetId);
    if (target) {
      return `🔍 **Analysis for ${target.elevator_id} — ${target.building}:**

Health Score: **${target.health_score.toFixed(0)}%** ${target.status === 'critical' ? '🔴' : target.status === 'warning' ? '⚠️' : '✅'}
Motor Temperature: **${target.motor_temperature?.toFixed(1)}°C**
Vibration Level: **${target.vibration_level?.toFixed(3)} g**
Brake Pad Wear: **${(target.brake_pad_wear * 100)?.toFixed(1)}%**
Trips Today: **${target.trips_today}**
Failure Probability: **${(target.failure_probability * 100)?.toFixed(0)}%** (${target.risk_level} risk)
Active Faults: ${target.fault_codes?.length > 0 ? target.fault_codes.join(', ') : 'None'}

**Recommendation:** ${
  target.status === 'critical' ? '⚡ Immediate maintenance required. Do not operate.' :
  target.status === 'warning' ? '📋 Schedule inspection within 5 days.' :
  '✅ Operating normally. Continue regular monthly maintenance.'
}`;
    }
    return `Elevator ${targetId} not found in the fleet database.`;
  }

  // — Maintenance schedule —
  if (msg.includes('schedule') || msg.includes('maintenance') || msg.includes('this week') || msg.includes('plan')) {
    const weeklyTargets = byRisk.slice(0, 5);
    return `📋 **Recommended Maintenance Schedule (This Week):**

${weeklyTargets.map((e, i) => `**Day ${i+1}:** ${e.elevator_id} — ${e.building}
   Priority: ${e.risk_level} | Health: ${e.health_score.toFixed(0)}% | Risk: ${(e.failure_probability*100).toFixed(0)}%`).join('\n')}

Total weekly workload: **${weeklyTargets.length} inspections**
Estimated time per inspection: 2–3 hours
Recommended team size: 2 technicians per unit`;
  }

  // — Buildings —
  if (msg.includes('building')) {
    const buildingMap = {};
    elevators.forEach(e => {
      if (!buildingMap[e.building]) buildingMap[e.building] = { count: 0, totalRisk: 0 };
      buildingMap[e.building].count++;
      buildingMap[e.building].totalRisk += e.failure_probability;
    });
    const topBuildings = Object.entries(buildingMap)
      .map(([b, d]) => ({ building: b, avgRisk: (d.totalRisk / d.count * 100).toFixed(0), count: d.count }))
      .sort((a, b) => b.avgRisk - a.avgRisk).slice(0, 4);
    return `🏢 **Buildings With Highest Risk Elevators:**

${topBuildings.map((b, i) => `${i+1}. **${b.building}** — ${b.count} elevator(s) | Avg risk: ${b.avgRisk}%`).join('\n')}

**Recommendation:** Prioritize inspections at **${topBuildings[0]?.building}** this week.`;
  }

  // — Default response —
  return `💡 **ElevateIQ Copilot — Fleet Snapshot:**

📊 Chennai fleet: ${summary.total} elevators
✅ Healthy: **${summary.healthy}** | ⚠️ Warning: **${summary.warning}** | 🔴 Critical: **${summary.critical}**

Most at-risk: **${worst?.elevator_id}** at ${worst?.building} (${worst?.health_score?.toFixed(0)}% health)

**Try asking:**
- "Which elevators need immediate attention?"
- "Analyse elevator EL023"
- "Show maintenance schedule for this week"
- "Which buildings have the most risk?"
- "What is the fleet health status?"`;
}

module.exports = router;
