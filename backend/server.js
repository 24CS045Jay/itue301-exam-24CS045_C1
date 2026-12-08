require('dotenv').config();
const express = require('express');
const cors = require('cors');
const connectDB = require('./config/db');
const requestLogger = require('./middleware/requestLogger');
const { notFoundHandler, errorHandler } = require('./middleware/errorHandler');

const authRoutes = require('./routes/authRoutes');
const hubRoutes = require('./routes/hubRoutes');
const parcelRoutes = require('./routes/parcelRoutes');

// Register EventEmitter listeners once at server startup
require('./listeners/notificationListener');

const app = express();

// 1. Global request logger and body parsers
app.use(requestLogger);
app.use(cors({ exposedHeaders: ['X-Cache'] }));
app.use(express.json());

// Root health-check route
app.get('/', function (req, res) {
  res.status(200).json({
    success: true,
    message: 'SwiftParcel API is running. Use /api/v1/hubs, /api/v1/auth, or /api/v1/parcels.'
  });
});

// 2. API v1 Routers
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/hubs', hubRoutes);
app.use('/api/v1/parcels', parcelRoutes);

// 3. 404 and Global Error Handler (must be registered last)
app.use(notFoundHandler);
app.use(errorHandler);

const PORT = process.env.PORT || 5000;

connectDB().then(function () {
  app.listen(PORT, function () {
    console.log(`SwiftParcel backend running on http://localhost:${PORT}`);
  });
});
