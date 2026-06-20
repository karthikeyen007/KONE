/**
 * Standalone seed script — run once to populate MongoDB with 100 elevators.
 * Usage: node src/simulator/run.js
 */
require('dotenv').config({ path: require('path').join(__dirname, '../../.env') });
const mongoose = require('mongoose');
const { seedElevators } = require('./elevatorSimulator');

async function main() {
  console.log('🔌 Connecting to MongoDB...');
  await mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/elevateiq');
  console.log('✅ Connected.');
  await seedElevators();
  console.log('🎉 Done! Elevators seeded.');
  await mongoose.disconnect();
  process.exit(0);
}

main().catch(err => { console.error(err); process.exit(1); });
