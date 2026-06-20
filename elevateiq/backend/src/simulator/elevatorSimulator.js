/**
 * ElevateIQ — Elevator Digital Twin Simulator
 * Simulates 100 elevators across Chennai with realistic sensor behavior.
 * Updates MongoDB every 5 seconds via cron job in index.js
 */

const Elevator = require('../models/Elevator');
const Alert = require('../models/Alert');
const { computeHealthScore } = require('../services/healthScore');
const axios = require('axios');

const simulatorConfig = {
  paused: false,
  degradationSpeed: 1,
  stressedRegion: null,
  stressedElevator: null
};

// 100 Chennai buildings for realism
const BUILDINGS = [
  'Prestige Tower', 'DLF Cybercity', 'RMZ Infinity', 'Embassy TechVillage',
  'Olympia Tech Park', 'Ascendas IT Park', 'Global Infocity', 'Tidel Park',
  'SP Infocity', 'Prince Info Park', 'Chettinad Tech Park', 'Elnet Software City',
  'Sathyabama Tech Hub', 'SIPCOT IT Park', 'MEPZ Tech Zone', 'Anna Nagar Tower',
  'T. Nagar Business Park', 'Adyar Plaza', 'Mylapore Heights', 'Velachery Hub'
];

const FAULT_TYPES = [
  'DOOR_MOTOR_STRAIN', 'BRAKE_PAD_WORN', 'MOTOR_OVERHEAT',
  'VIBRATION_EXCESS', 'SENSOR_FAULT', 'CABLE_TENSION_LOW'
];

function getRegionForBuilding(building) {
  if (['Tidel Park', 'Ascendas IT Park', 'Global Infocity', 'SIPCOT IT Park', 'MEPZ Tech Zone', 'Elnet Software City'].includes(building)) {
    return 'OMR Tech Corridor';
  }
  if (['T. Nagar Business Park', 'Adyar Plaza', 'Mylapore Heights', 'Velachery Hub'].includes(building)) {
    return 'Central Business District';
  }
  if (['Anna Nagar Tower', 'Prince Info Park'].includes(building)) {
    return 'Anna Nagar Zone';
  }
  if (['Prestige Tower', 'DLF Cybercity', 'RMZ Infinity', 'Olympia Tech Park'].includes(building)) {
    return 'Mount Road / Guindy Zone';
  }
  return 'North Chennai Zone';
}

/**
 * Seed 100 elevators if DB is empty
 */
async function seedElevators() {
  const count = await Elevator.countDocuments();
  const avgHealthObj = await Elevator.aggregate([{ $group: { _id: null, avgHealth: { $avg: '$health_score' } } }]);
  const avgHealth = avgHealthObj[0]?.avgHealth || 100;

  if (count < 100 || avgHealth < 55) {
    console.log('🌱 Re-seeding balanced, healthy fleet...');
    await Elevator.deleteMany({});
    await Alert.deleteMany({});
    const elevators = [];

    for (let i = 1; i <= 100; i++) {
      const id = `EL${String(i).padStart(3, '0')}`;
      const building = BUILDINGS[Math.floor(Math.random() * BUILDINGS.length)];
      const region = getRegionForBuilding(building);
      
      let ageYears = Math.random() * 15;
      let baseHealth;
      let motor_temp = 65;
      let vibration = 0.05;
      let brake_wear = 0.05;
      let fault_codes = [];

      if (i <= 70) {
        // Healthy: 80 - 100
        baseHealth = 80 + Math.random() * 20;
        ageYears = Math.random() * 5;
        motor_temp = 55 + Math.random() * 12;
        vibration = 0.02 + Math.random() * 0.06;
        brake_wear = 0.02 + Math.random() * 0.15;
      } else if (i <= 90) {
        // Warning: 50 - 74
        baseHealth = 50 + Math.random() * 24;
        ageYears = 5 + Math.random() * 6;
        motor_temp = 68 + Math.random() * 12;
        vibration = 0.08 + Math.random() * 0.12;
        brake_wear = 0.3 + Math.random() * 0.25;
      } else {
        // Critical: 35 - 49
        baseHealth = 35 + Math.random() * 14;
        ageYears = 10 + Math.random() * 5;
        motor_temp = 82 + Math.random() * 20;
        vibration = 0.18 + Math.random() * 0.25;
        brake_wear = 0.6 + Math.random() * 0.3;
        const faults = ['DOOR_MOTOR_STRAIN', 'BRAKE_PAD_WORN', 'MOTOR_OVERHEAT', 'VIBRATION_EXCESS'];
        fault_codes.push(faults[Math.floor(Math.random() * faults.length)]);
      }

      elevators.push({
        elevator_id: id,
        building,
        region,
        location: 'Chennai',
        floor_count: Math.floor(Math.random() * 10) + 5,
        current_floor: Math.floor(Math.random() * 10) + 1,
        motor_temperature: motor_temp,
        vibration_level: vibration,
        door_cycles_today: Math.floor(Math.random() * 150),
        trips_today: Math.floor(Math.random() * 100),
        load_kg: Math.floor(Math.random() * 600),
        brake_pad_wear: brake_wear,
        age_years: parseFloat(ageYears.toFixed(1)),
        health_score: parseFloat(baseHealth.toFixed(1)),
        last_maintenance: new Date(Date.now() - Math.random() * 90 * 24 * 60 * 60 * 1000),
        fault_codes: fault_codes,
        failure_probability: 0,
        risk_level: i <= 70 ? 'LOW' : i <= 90 ? 'MEDIUM' : 'CRITICAL',
        status: i <= 70 ? 'healthy' : i <= 90 ? 'warning' : 'critical',
        operations: {
          type: 'none',
          status: 'idle',
          engineer: null,
          appointment_time: null,
          queue_day: null,
          queue_slot: null,
          eta_seconds: 0,
          logs: []
        }
      });
    }

    await Elevator.insertMany(elevators);
    console.log(`✅ Seeded ${elevators.length} elevators.`);
  } else {
    // Migration: make sure all elevators have region and operations populated
    const unmigratedCount = await Elevator.countDocuments({ region: { $exists: false } });
    if (unmigratedCount > 0) {
      console.log(`🔧 Migrating ${unmigratedCount} elevators to add regions and operations...`);
      const elevators = await Elevator.find({});
      for (const elev of elevators) {
        if (!elev.region) {
          elev.region = getRegionForBuilding(elev.building);
        }
        if (!elev.operations || !elev.operations.status) {
          elev.operations = {
            type: 'none',
            status: 'idle',
            engineer: null,
            appointment_time: null,
            queue_day: null,
            queue_slot: null,
            eta_seconds: 0,
            logs: []
          };
        }
        await Elevator.updateOne(
          { _id: elev._id },
          { $set: { region: elev.region, operations: elev.operations } }
        );
      }
      console.log('✅ Migration complete.');
    }
  }
}

/**
 * Clamp a number between min and max
 */
function clamp(val, min, max) {
  return Math.min(max, Math.max(min, val));
}

/**
 * Simulate one tick of elevator state changes
 */
async function runSimulatorTick() {
  if (simulatorConfig.paused) {
    return await Elevator.find({}).select('-__v').lean();
  }
  const elevators = await Elevator.find({});
  const now = new Date();
  const hour = now.getHours();
  const isPeakHour = (hour >= 8 && hour <= 10) || (hour >= 17 && hour <= 19);

  // Phase 1: Simulate new states for all elevators
  const simulatedElevators = [];
  for (const elev of elevators) {
    let newFloor = elev.current_floor;
    let newTrips = elev.trips_today;
    let newDoorCycles = elev.door_cycles_today;
    let newTemp = elev.motor_temperature;
    let newVib = elev.vibration_level;
    let newBrakeWear = elev.brake_pad_wear;
    let faultCodes = [...elev.fault_codes];
    let healthScore = elev.health_score;
    let newLoad = elev.load_kg;
    let isMoving = false;
    let speedMs = elev.speed_ms || 0;
    let doorStatus = elev.door_status || 'closed';

    let ops = elev.operations ? JSON.parse(JSON.stringify(elev.operations)) : {
      type: 'none',
      status: 'idle',
      engineer: null,
      appointment_time: null,
      queue_day: null,
      queue_slot: null,
      eta_seconds: 0,
      logs: []
    };

    const hasActiveMaintenance = ops.type !== 'none' && ops.status !== 'idle';

    if (hasActiveMaintenance) {
      // Transit & repair simulation state machine
      if (ops.status === 'scheduled') {
        ops.status = 'en_route';
        ops.eta_seconds = 15; // 3 ticks (15s total for quick demo)
        ops.logs.push({
          timestamp: new Date(),
          message: `Technician ${ops.engineer} assigned. Commencing dispatch from central depot.`
        });
      } else if (ops.status === 'en_route') {
        ops.eta_seconds = Math.max(0, ops.eta_seconds - 5);
        if (ops.eta_seconds === 0) {
          ops.status = 'repairing';
          ops.logs.push({
            timestamp: new Date(),
            message: `Technician ${ops.engineer} arrived on site. Starting safety protocols and unit lockout.`
          });
        } else {
          ops.logs.push({
            timestamp: new Date(),
            message: `Technician ${ops.engineer} en route. ETA: ${ops.eta_seconds}s.`
          });
        }
      } else if (ops.status === 'repairing') {
        // Gradually restore health and cool down motor
        healthScore = Math.min(100, healthScore + 25);
        newTemp = Math.max(60, newTemp - 15);
        newVib = Math.max(0.05, newVib - 0.1);
        
        if (healthScore === 100) {
          // Resolve alerts
          await Alert.updateMany(
            { elevator_id: elev.elevator_id, resolved: false },
            { resolved: true, resolved_at: new Date() }
          );
          
          ops.status = 'idle';
          ops.type = 'none';
          ops.engineer = null;
          ops.appointment_time = null;
          ops.queue_day = null;
          ops.queue_slot = null;
          ops.eta_seconds = 0;
          ops.logs.push({
            timestamp: new Date(),
            message: `System diagnostic checks complete. Unit health restored to 100%. Re-engaging operational status.`
          });
          faultCodes = [];
        } else {
          ops.logs.push({
            timestamp: new Date(),
            message: `Calibrating component settings. Progress: ${healthScore.toFixed(0)}%`
          });
        }
      }
    } else {
      // Normal telemetry drift (Mean-reverting, stable)
      isMoving = Math.random() > (isPeakHour ? 0.3 : 0.6);
      if (isMoving) {
        const direction = Math.random() > 0.5 ? 1 : -1;
        newFloor = clamp(elev.current_floor + direction, 1, elev.floor_count);
      }

      newTrips = elev.trips_today + (isMoving ? 1 : 0);
      newDoorCycles = elev.door_cycles_today + (isMoving ? Math.floor(Math.random() * 2) : 0);

      // Temperature reverts to 62C unless overheating fault exists or region is stressed
      const isRegionStressed = simulatorConfig.stressedRegion === elev.region;
      const targetTemp = (faultCodes.includes('MOTOR_OVERHEAT') || (isRegionStressed && Math.random() > 0.3)) ? 95 : 62;
      const tempDrift = ((targetTemp - elev.motor_temperature) * 0.08 + (Math.random() - 0.5) * 1.5) * simulatorConfig.degradationSpeed;
      newTemp = elev.motor_temperature + tempDrift;
      newTemp = clamp(newTemp, 50, 110);

      // Vibration reverts to 0.04g unless excessive vibration fault exists or region is stressed
      const isVibStressed = isRegionStressed && Math.random() > 0.3;
      const targetVib = (faultCodes.includes('VIBRATION_EXCESS') || isVibStressed) ? 0.35 : 0.04;
      const vibDrift = ((targetVib - elev.vibration_level) * 0.08 + (Math.random() - 0.5) * 0.005) * simulatorConfig.degradationSpeed;
      newVib = elev.vibration_level + vibDrift;
      newVib = clamp(newVib, 0.01, 0.60);

      // Brake wear degrades very slowly
      const isElevatorStressed = simulatorConfig.stressedElevator === elev.elevator_id;
      const wearRate = (faultCodes.includes('BRAKE_PAD_WORN') || isElevatorStressed)
        ? 0.005 * simulatorConfig.degradationSpeed
        : 0.000005 * simulatorConfig.degradationSpeed;
      newBrakeWear = clamp(elev.brake_pad_wear + wearRate, 0, 1.0);

      newLoad = isPeakHour
        ? Math.floor(Math.random() * 700)
        : Math.floor(Math.random() * 400);

      // Inject anomalies into fault codes
      if (isElevatorStressed && !faultCodes.includes('BRAKE_PAD_WORN')) {
        faultCodes.push('BRAKE_PAD_WORN');
      }
      if (isRegionStressed && Math.random() < 0.15 && faultCodes.length < 3) {
        const regionalFaults = ['MOTOR_OVERHEAT', 'VIBRATION_EXCESS'];
        const fault = regionalFaults[Math.floor(Math.random() * regionalFaults.length)];
        if (!faultCodes.includes(fault)) faultCodes.push(fault);
      }

      // Fault codes are rare anomalies
      if (Math.random() < 0.008 && faultCodes.length < 3) {
        const fault = FAULT_TYPES[Math.floor(Math.random() * FAULT_TYPES.length)];
        if (!faultCodes.includes(fault)) faultCodes.push(fault);
      }
      
      // Auto-revert faults very slowly (e.g. transient sensor issues)
      if (Math.random() < 0.004 && !isRegionStressed && !isElevatorStressed) {
        faultCodes.pop();
      }

      healthScore = computeHealthScore({
        motor_temperature: newTemp,
        trips_today: newTrips,
        vibration_level: newVib,
        brake_pad_wear: newBrakeWear,
        fault_codes: faultCodes,
        age_years: elev.age_years
      });

      // Automated schedule for Critical Elevators
      if (healthScore < 50 && ops.type === 'none') {
        const ENGINEERS = ['Priya Sundar', 'Ramesh Kumar', 'Anand Pillai', 'Sathish Raj'];
        const engineerName = ENGINEERS[Math.floor(Math.random() * ENGINEERS.length)];
        ops.type = 'emergency';
        ops.status = 'scheduled';
        ops.engineer = engineerName;
        ops.appointment_time = new Date(Date.now() + 30 * 60 * 1000); // starts in 30 mins
        ops.eta_seconds = 15;
        ops.logs = [{
          timestamp: new Date(),
          message: `AI detected critical health anomaly (${healthScore.toFixed(0)}%). Automated emergency appointment booked.`
        }];
      }

      // Automated queue for Warning Elevators
      if (healthScore >= 50 && healthScore < 75 && ops.type === 'none') {
        ops.type = 'preventive';
        ops.status = 'idle';
        const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
        const SLOTS = ['09:00 AM', '11:00 AM', '02:00 PM', '04:00 PM'];
        ops.queue_day = DAYS[Math.floor(Math.random() * DAYS.length)];
        ops.queue_slot = SLOTS[Math.floor(Math.random() * SLOTS.length)];
        ops.logs = [{
          timestamp: new Date(),
          message: `Elevator health in warning zone. Enqueued in dynamic preventive queue for ${ops.queue_day} at ${ops.queue_slot}.`
        }];
      }

      speedMs = isMoving ? parseFloat((Math.random() * 1.5 + 0.5).toFixed(2)) : 0;
      doorStatus = isMoving ? 'closed' : (Math.random() > 0.7 ? 'open' : 'closed');
    }

    simulatedElevators.push({
      elev,
      newFloor,
      isMoving,
      newTrips,
      newDoorCycles,
      newTemp,
      newVib,
      newBrakeWear,
      newLoad,
      faultCodes,
      healthScore,
      speedMs,
      doorStatus,
      ops
    });
  }

  // Phase 2: Call the ML Prediction service
  const AI_SERVICE_URL = process.env.AI_SERVICE_URL || 'http://localhost:8000';
  let predictionsMap = {};
  try {
    const payload = simulatedElevators.map(se => ({
      elevator_id: se.elev.elevator_id,
      motor_temperature: parseFloat(se.newTemp.toFixed(1)),
      vibration_level: parseFloat(se.newVib.toFixed(3)),
      brake_pad_wear: parseFloat(se.newBrakeWear.toFixed(4)),
      trips_today: se.newTrips,
      door_cycles_today: se.newDoorCycles,
      load_avg_kg: se.newLoad,
      num_fault_codes: se.faultCodes.length,
      health_score: parseFloat(se.healthScore.toFixed(1)),
      age_years: se.elev.age_years
    }));

    const response = await axios.post(`${AI_SERVICE_URL}/predict/batch`, { elevators: payload }, { timeout: 2000 });
    if (response.data && response.data.predictions) {
      response.data.predictions.forEach(p => {
        predictionsMap[p.elevator_id] = {
          failure_probability: p.failure_probability,
          risk_level: p.risk_level
        };
      });
      console.log(`[ML] Fetched ${response.data.count} predictions from AI Service`);
    }
  } catch (err) {
    console.warn(`[ML] Prediction service error, using fallback heuristics: ${err.message}`);
  }

  // Phase 3: Construct database updates
  const updates = [];
  for (const se of simulatedElevators) {
    const { elev, newFloor, isMoving, newTrips, newDoorCycles, newTemp, newVib, newBrakeWear, newLoad, faultCodes, healthScore, speedMs, doorStatus, ops } = se;

    // Determine prediction values (either ML prediction or heuristic fallback)
    let failureProb;
    let riskLevel;

    const isUndergoingRepair = ops.type !== 'none' && ops.status === 'repairing';

    if (isUndergoingRepair) {
      failureProb = Math.max(0.01, elev.failure_probability - 0.25);
      riskLevel = 'MEDIUM';
      if (failureProb < 0.25) riskLevel = 'LOW';
    } else if (predictionsMap[elev.elevator_id]) {
      failureProb = predictionsMap[elev.elevator_id].failure_probability;
      riskLevel = predictionsMap[elev.elevator_id].risk_level;
    } else {
      // Fallback simple heuristic
      failureProb = Math.min(0.99, parseFloat((
        (newTemp - 50) / 100 * 0.4 +
        (newVib / 0.6) * 0.25 +
        (newBrakeWear) * 0.2 +
        (faultCodes.length / 4) * 0.15
      ).toFixed(2)));

      riskLevel = 'LOW';
      if (failureProb > 0.75) riskLevel = 'CRITICAL';
      else if (failureProb > 0.5) riskLevel = 'HIGH';
      else if (failureProb > 0.25) riskLevel = 'MEDIUM';
    }

    // --- Status ---
    let status = 'healthy';
    if (healthScore < 50) status = 'critical';
    else if (healthScore < 75) status = 'warning';

    const updatedData = {
      current_floor: newFloor,
      door_status: doorStatus,
      speed_ms: speedMs,
      motor_temperature: parseFloat(newTemp.toFixed(1)),
      vibration_level: parseFloat(newVib.toFixed(3)),
      door_cycles_today: newDoorCycles,
      trips_today: newTrips,
      load_kg: newLoad,
      brake_pad_wear: parseFloat(newBrakeWear.toFixed(4)),
      fault_codes: faultCodes,
      health_score: parseFloat(healthScore.toFixed(1)),
      failure_probability: failureProb,
      risk_level: riskLevel,
      status,
      operations: ops,
      updated_at: now
    };

    updates.push({
      updateOne: {
        filter: { elevator_id: elev.elevator_id },
        update: { $set: updatedData }
      }
    });

    // --- Auto-generate alerts for critical state ---
    if (status === 'critical') {
      await Alert.findOneAndUpdate(
        { elevator_id: elev.elevator_id, resolved: false, severity: 'critical' },
        {
          $setOnInsert: {
            elevator_id: elev.elevator_id,
            building: elev.building,
            severity: 'critical',
            message: `${elev.elevator_id} health dropped to ${healthScore.toFixed(0)}% — failure probability ${(failureProb * 100).toFixed(0)}%`,
            resolved: false,
            created_at: now
          }
        },
        { upsert: true }
      );
    }
  }

  // Bulk update all elevators
  if (updates.length > 0) {
    await Elevator.bulkWrite(updates);
  }

  // Return fresh data for WebSocket broadcast
  const fresh = await Elevator.find({}).select('-__v').lean();
  return fresh;
}

module.exports = { seedElevators, runSimulatorTick, simulatorConfig };
