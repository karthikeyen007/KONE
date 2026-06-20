require('dotenv').config();
// Fix: use Google DNS so Node.js can resolve MongoDB Atlas SRV records
const dns = require('dns');
dns.setServers(['8.8.8.8', '8.8.4.4']);

const express = require('express');
const cors = require('cors');
const http = require('http');
const { Server } = require('socket.io');
const mongoose = require('mongoose');
const cron = require('node-cron');

const elevatorRoutes = require('./routes/elevators');
const alertRoutes = require('./routes/alerts');
const copilotRoutes = require('./routes/copilot');
const { runSimulatorTick, seedElevators } = require('./simulator/elevatorSimulator');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: '*', methods: ['GET', 'POST'] }
});

// Middleware
app.use(cors());
app.use(express.json());

// Routes
app.use('/api/elevators', elevatorRoutes);
app.use('/api/alerts', alertRoutes);
app.use('/api/copilot', copilotRoutes);

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', service: 'ElevateIQ Backend', timestamp: new Date() });
});

// WebSocket — emit live elevator data every 5 seconds
io.on('connection', (socket) => {
  console.log(`Client connected: ${socket.id}`);
  socket.on('disconnect', () => console.log(`Client disconnected: ${socket.id}`));
});

// Simulator tick: update all elevators every 5 seconds
cron.schedule('*/5 * * * * *', async () => {
  try {
    const updatedElevators = await runSimulatorTick();
    io.emit('elevator_update', updatedElevators);
  } catch (err) {
    console.error('Simulator tick error:', err.message);
  }
});

// MongoDB connection
mongoose.connect(process.env.MONGO_URI, {
  serverSelectionTimeoutMS: 15000,
  connectTimeoutMS: 15000,
  socketTimeoutMS: 30000,
  family: 4  // Force IPv4 — avoids ::1 (IPv6) resolution issues
})
  .then(async () => {
    console.log('✅ MongoDB connected');
    await seedElevators(); // Auto-seed 100 elevators on first run
    server.listen(process.env.PORT || 5000, () => {
      console.log(`🚀 ElevateIQ Backend running on port ${process.env.PORT || 5000}`);
    });
  })
  .catch((err) => {
    console.error('❌ MongoDB connection failed:', err.message);
    process.exit(1);
  });

module.exports = { io };
