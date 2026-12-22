const http = require('http');
const path = require('path');
const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const connectDB = require('./config/db');
const { initSocket } = require('./config/socket');
const { notFound, errorHandler } = require('./middleware/errorMiddleware');
const { parseAllowedOrigins, isOriginAllowed } = require('./utils/corsHelper');
const User = require('./models/User');
const Temple = require('./models/Temple');
const seedDatabase = require('./seeds/seed');

dotenv.config();

const authRoutes = require('./routes/authRoutes');
const templeRoutes = require('./routes/templeRoutes');
const darshanRoutes = require('./routes/darshanRoutes');
const bookingRoutes = require('./routes/bookingRoutes');
const adminRoutes = require('./routes/adminRoutes');
const aiRoutes = require('./routes/aiRoutes');
const messageRoutes = require('./routes/messageRoutes');
const feedbackRoutes = require('./routes/feedbackRoutes');
const utilityRoutes = require('./routes/utilityRoutes');
const paymentRoutes = require('./routes/paymentRoutes');

const app = express();
const server = http.createServer(app);

// CORS configured for Vite/Vercel frontend clients
const allowedOrigins = parseAllowedOrigins(process.env.CLIENT_URL);

app.use(
  cors({
    origin: (origin, callback) => {
      if (isOriginAllowed(origin, allowedOrigins)) {
        return callback(null, true);
      }
      return callback(new Error(`CORS policy blocked origin: ${origin}`));
    },
    credentials: true,
  })
);

app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true }));

// Static hosting for uploaded temple images
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Health check & public charge config endpoint
app.get('/api/health', (_req, res) => {
  res.status(200).json({
    success: true,
    service: 'DarshanEase API + Socket.IO',
    convenienceChargePercent: Number(process.env.CONVENIENCE_CHARGE_PERCENT || 5),
    helplinePhone: '9014760662',
    helplineEmail: 'vaseemmohammad2104@gmail.com',
    timestamp: new Date().toISOString(),
  });
});

// REST API routes
app.use('/api/auth', authRoutes);
app.use('/api/temples', templeRoutes);
app.use('/api/darshan', darshanRoutes);
app.use('/api/bookings', bookingRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/messages', messageRoutes);
app.use('/api/feedback', feedbackRoutes);
app.use('/api/panchang', utilityRoutes);
app.use('/api/payments', paymentRoutes);

// Attach Socket.IO real-time messaging server
initSocket(server, allowedOrigins);

// 404 & centralized error middleware
app.use(notFound);
app.use(errorHandler);

const PORT = Number(process.env.PORT) || 5001;

const startServer = async () => {
  try {
    await connectDB();

    // Auto-seed fresh cloud databases on first boot when empty
    const [userCount, templeCount] = await Promise.all([
      User.countDocuments(),
      Temple.countDocuments(),
    ]);
    if (userCount === 0 && templeCount === 0) {
      console.log('Empty database detected — auto-seeding DarshanEase sample data...');
      await seedDatabase({ skipConnect: true, exitOnFinish: false });
    }

    server.listen(PORT, () => {
      console.log(`DarshanEase backend + Socket.IO running on http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error('Failed to start DarshanEase server:', error);
    process.exit(1);
  }
};

if (require.main === module) {
  startServer();
}

module.exports = { app, server };
