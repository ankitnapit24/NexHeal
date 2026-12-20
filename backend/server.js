const path = require('path');
// Load single root .env
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });

const express = require('express');
const http = require('http');
const cors = require('cors');
const { rateLimit } = require('express-rate-limit');
const { connectDB, getDBStatus } = require('./src/config/db');
const store = require('./src/models/store');
const { initSocket } = require('./src/config/socket');
const logger = require('./src/utils/logger');

// Initialize Express App & HTTP Server
const app = express();
const server = http.createServer(app);

const PORT = process.env.PORT || 5000;
const CLIENT_URL = process.env.CLIENT_URL || 'http://localhost:5173';

// Middleware
app.use(cors({
  origin: CLIENT_URL,// Allow all origins in production/hackathon so frontend never gets CORS-blocked
  credentials: true
}));
app.use(express.json());

app.set('trust proxy', 1);

const apiLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 100,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests. Please try again later.' }
});

const executionLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Execution limit reached. Please wait.' }
});

app.use('/api', apiLimiter);
app.use('/api/runs/execute', executionLimiter);

// Initialize Socket.io
initSocket(server, CLIENT_URL);

// Health & System Info Route
app.get('/api/health', (req, res) => {
  res.json({
    status: 'online',
    timestamp: new Date().toISOString(),
    db: getDBStatus(),
    aiProvider: process.env.AI_PROVIDER || 'local_heuristic',
    headless: process.env.HEADLESS_BROWSER !== 'false'
  });
});

// Import API Routes
const testRoutes = require('./src/routes/testRoutes');
const runRoutes = require('./src/routes/runRoutes');
const reportRoutes = require('./src/routes/reportRoutes');

app.use('/api/tests', testRoutes);
app.use('/api/runs', runRoutes);
app.use('/api/reports', reportRoutes);

// Error Handling Middleware
app.use((err, req, res, next) => {
  logger.error(`Unhandled Request Error: ${err.message}`, err.stack);
  res.status(500).json({
    error: 'Internal Server Error',
    message: err.message
  });
});

// Start Server & Connect Database
const startServer = async () => {
  await connectDB();
  await store.seedDefaultTests();

  server.listen(PORT, () => {
    logger.success(`🚀 NexHeal Backend Server active on port ${PORT}`);
    logger.info(`Live Socket telemetry ready for ${CLIENT_URL}`);
  });
};

startServer();

module.exports = { app, server };
