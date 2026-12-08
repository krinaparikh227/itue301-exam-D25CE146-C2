require('dotenv').config();

const cors = require('cors');
const express = require('express');
const connectDB = require('./config/db');
const { errorHandler, notFoundHandler } = require('./middleware/errorHandler');
const requestLogger = require('./middleware/requestLogger');
const adminRoutes = require('./routes/adminRoutes');
const appointmentRoutes = require('./routes/appointmentRoutes');
const authRoutes = require('./routes/authRoutes');
const doctorRoutes = require('./routes/doctorRoutes');

// Register asynchronous reminder listener once at server startup
require('./listeners/reminderListener');

function createApp() {
  const app = express();

  const allowedOrigins = (process.env.CORS_ORIGIN || 'http://localhost:5173')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin || allowedOrigins.includes(origin)) {
          return callback(null, true);
        }
        const corsError = new Error('Origin not allowed by CORS');
        corsError.statusCode = 403;
        return callback(corsError);
      },
      credentials: true,
      exposedHeaders: ['X-Cache'],
    }),
  );

  app.use(express.json());
  app.use(requestLogger);

  app.get('/api/v1/health', (req, res) => {
    res.status(200).json({
      success: true,
      message: 'MediSlot API is healthy',
    });
  });

  app.use('/api/v1/auth', authRoutes);
  app.use('/api/v1/doctors', doctorRoutes);
  app.use('/api/v1/appointments', appointmentRoutes);
  app.use('/api/v1/admin', adminRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

async function startServer() {
  if (!process.env.JWT_SECRET) {
    console.error('Startup aborted: JWT_SECRET is missing.');
    process.exit(1);
  }

  try {
    await connectDB();
    const app = createApp();
    const port = Number(process.env.PORT) || 5000;
    app.listen(port, () => {
      console.log(`MediSlot backend running on http://localhost:${port}`);
    });
  } catch (err) {
    console.error('Database connection failed. Server was not started:', err.message);
    process.exit(1);
  }
}

if (require.main === module) {
  startServer();
}

module.exports = {
  createApp,
  startServer,
};
