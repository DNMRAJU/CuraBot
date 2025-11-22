import mongoose from 'mongoose';
import { createClient } from 'redis';
import dotenv from 'dotenv';

dotenv.config();

// MongoDB Connection
export const connectMongoDB = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });
    console.log('✅ MongoDB connected successfully');
  } catch (error) {
    console.error('❌ MongoDB connection error:', error);
    process.exit(1);
  }
};

// Redis Connection
let redisClient = null;

export const connectRedis = async () => {
  try {
    // Use Redis Cloud URL if provided, otherwise local
    const redisUrl = process.env.REDIS_URL;
    
    if (redisUrl && !redisUrl.includes('your-redis-cloud-url')) {
      // Redis Cloud connection
      redisClient = createClient({
        url: redisUrl,
      });
    } else {
      // Local Redis connection
      redisClient = createClient({
        socket: {
          host: process.env.REDIS_HOST || 'localhost',
          port: process.env.REDIS_PORT || 6379,
        },
        password: process.env.REDIS_PASSWORD || undefined,
      });
    }

    redisClient.on('error', (err) => console.error('Redis Client Error:', err));
    redisClient.on('connect', () => console.log('✅ Redis Cloud connected successfully'));

    await redisClient.connect();
    return redisClient;
  } catch (error) {
    console.error('❌ Redis connection error:', error);
    process.exit(1);
  }
};

export const getRedisClient = () => {
  if (!redisClient) {
    throw new Error('Redis client not initialized');
  }
  return redisClient;
};

// Graceful shutdown
process.on('SIGINT', async () => {
  console.log('\n🛑 Shutting down gracefully...');
  
  if (redisClient) {
    await redisClient.quit();
    console.log('Redis connection closed');
  }
  
  await mongoose.connection.close();
  console.log('MongoDB connection closed');
  
  process.exit(0);
});
