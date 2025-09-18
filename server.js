const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
require('dotenv').config();

const { connectDB } = require('./src/config/database');
const { initializeDatabase } = require('./src/config/init');
const offerRoutes = require('./src/routes/offerRoutes');
const leadRoutes = require('./src/routes/leadRoutes');
const scoringRoutes = require('./src/routes/scoringRoutes');
const { errorHandler } = require('./src/middleware/errorMiddleware');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(helmet());
app.use(cors());
app.use(morgan('combined'));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Health check endpoint
app.get('/health', (req, res) => {
  res.status(200).json({ 
    status: 'OK', 
    timestamp: new Date().toISOString(),
    service: 'Lead Scoring API'
  });
});

// API Routes
app.use('/api/offer', offerRoutes);
app.use('/api/leads', leadRoutes);
app.use('/api', scoringRoutes);

// API Documentation endpoint
app.get('/', (req, res) => {
  res.json({
    message: 'Lead Scoring API',
    version: '1.0.0',
    endpoints: {
      'POST /api/offer': 'Create/update product offer',
      'POST /api/leads/upload': 'Upload CSV leads file',
      'POST /api/score': 'Run scoring on uploaded leads',
      'GET /api/results': 'Get scoring results as JSON',
      'GET /api/results/csv': 'Export results as CSV'
    }
  });
});

// Error handling middleware
app.use(errorHandler);

// Database connection and server startup
async function startServer() {
  try {
    await connectDB();
    await initializeDatabase();
    
    app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
      console.log(`Lead Scoring API ready at http://localhost:${PORT}`);
      console.log(` Health check: http://localhost:${PORT}/health`);
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
}

// Graceful shutdown
process.on('SIGINT', () => {
  console.log('Received SIGINT. Gracefully shutting down...');
  process.exit(0);
});

process.on('SIGTERM', () => {
  console.log('\n Received SIGTERM. Gracefully shutting down...');
  process.exit(0);
});

startServer();