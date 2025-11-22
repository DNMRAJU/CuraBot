import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { connectMongoDB, connectRedis } from './config/database.js';
import { initializeLangCache } from './services/langCacheService.js';
import { initializeOpenAI } from './services/openaiService.js';
import patientRoutes from './routes/patientRoutes.js';
import prescriptionRoutes from './routes/prescriptionRoutes.js';
import cacheRoutes from './routes/cacheRoutes.js';
import chatRoutes from './routes/chatRoutes.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5001;

// Middleware
app.use(cors({
  origin: [process.env.FRONTEND_URL, process.env.PATIENT_PORTAL_URL],
  credentials: true,
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', message: 'Server is running' });
});

// Routes
app.use('/api', patientRoutes);
app.use('/api', prescriptionRoutes);
app.use('/api/cache', cacheRoutes);
app.use('/api/chat', chatRoutes);

// Error handling
app.use((err, req, res, next) => {
  console.error('Error:', err);
  res.status(500).json({ 
    error: 'Internal server error',
    message: err.message 
  });
});

// Start server
const startServer = async () => {
  try {
    // Connect to databases
    await connectMongoDB();
    await connectRedis();
    
    // Initialize LangCache (semantic cache)
    initializeLangCache();
    
    // Initialize OpenAI
    initializeOpenAI();
    
    app.listen(PORT, () => {
      console.log(`🚀 Server running on http://localhost:${PORT}`);
      console.log(`📊 MongoDB connected`);
      console.log(`🔴 Redis connected`);
      console.log(`🧠 LangCache initialized (semantic caching)`);
      console.log(`🤖 OpenAI initialized (GPT-3.5-turbo)`);
      console.log(`\n✅ Ready for hackathon demo!`);
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
};

startServer();
