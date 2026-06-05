require('dotenv').config();
const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');

const authRoutes = require('./routes/auth');
const analyzeRoutes = require('./routes/analyze');

const app = express();
const PORT = process.env.PORT || 5000;

// Enable CORS for frontend development server
app.use(cors({
  origin: '*', // We can restrict to frontend URL (e.g. http://localhost:5173) in production
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

// Body parser middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Database connection
const dbUri = process.env.MONGODB_URI || 'mongodb://localhost:27017/resume_analyzer';
console.log('Connecting to database...');
mongoose.connect(dbUri)
  .then(() => console.log('MongoDB connection established successfully.'))
  .catch((err) => {
    console.error('Database connection failed. Please ensure MongoDB is running.');
    console.error(err.message);
  });

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/analyze', analyzeRoutes);

// Server ping check
app.get('/api/ping', (req, res) => {
  res.json({
    status: 'online',
    timestamp: new Date(),
    databaseConnected: mongoose.connection.readyState === 1
  });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('Express Error Handler caught:', err);
  res.status(err.status || 500).json({
    message: err.message || 'An internal server error occurred.',
    error: process.env.NODE_ENV === 'development' ? err : {}
  });
});

// Start Express Server
app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
  console.log(`Ping healthcheck at http://localhost:${PORT}/api/ping`);
});
