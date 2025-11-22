import { getRedisClient } from '../config/database.js';
import crypto from 'crypto';

const CACHE_TTL = {
  RESULTS: parseInt(process.env.CACHE_TTL_RESULTS) || 3600, // 1 hour
  PRESCRIPTIONS: parseInt(process.env.CACHE_TTL_PRESCRIPTIONS) || 86400, // 24 hours
  LLM: 86400, // 24 hours for LLM cache
};

/**
 * Generate cache key from query using hash
 */
const generateCacheKey = (query, patientContext = {}) => {
  const data = JSON.stringify({ query, patientContext });
  return crypto.createHash('md5').update(data).digest('hex');
};

/**
 * Cache LLM research results with TTL
 */
export const cacheLLMResponse = async (query, results, patientContext = {}, ttl = CACHE_TTL.LLM) => {
  try {
    const client = getRedisClient();
    if (!client) {
      console.log('⚠️  Redis not available - skipping cache');
      return null;
    }

    const cacheKey = generateCacheKey(query, patientContext);
    
    const cacheData = {
      query,
      patientContext,
      results,
      timestamp: Date.now(),
      ttl,
    };

    await client.setEx(
      `llm:cache:${cacheKey}`,
      ttl,
      JSON.stringify(cacheData)
    );
    
    console.log(`✅ Cached LLM response for query: "${query.substring(0, 50)}..." (TTL: ${ttl}s)`);
    return cacheKey;
  } catch (error) {
    console.error('❌ Error caching LLM response:', error);
    return null;
  }
};

/**
 * Get cached LLM response
 */
export const getCachedLLMResponse = async (query, patientContext = {}) => {
  try {
    const client = getRedisClient();
    if (!client) {
      console.log('⚠️  Redis not available - skipping cache lookup');
      return null;
    }

    const cacheKey = generateCacheKey(query, patientContext);
    const cached = await client.get(`llm:cache:${cacheKey}`);
    
    if (cached) {
      const data = JSON.parse(cached);
      const age = Math.floor((Date.now() - data.timestamp) / 1000);
      console.log(`✅ Cache HIT for query: "${query.substring(0, 50)}..." (age: ${age}s)`);
      return data;
    }
    
    console.log(`❌ Cache MISS for query: "${query.substring(0, 50)}..."`);
    return null;
  } catch (error) {
    console.error('❌ Error getting cached LLM response:', error);
    return null;
  }
};

/**
 * Store research results in Redis with schema:
 * {
 *   "status": "ok",
 *   "deidentified_chunks": [...],
 *   "papers": [...],
 *   "trials": [...]
 * }
 */
export const storeResearchResults = async (jobId, data) => {
  const redis = getRedisClient();
  const key = `job:${jobId}`;
  
  await redis.setEx(key, CACHE_TTL.RESULTS, JSON.stringify(data));
  console.log(`✅ Stored research results for job: ${jobId}`);
};

/**
 * Get research results from Redis
 */
export const getResearchResults = async (jobId) => {
  const redis = getRedisClient();
  const key = `job:${jobId}`;
  
  const data = await redis.get(key);
  return data ? JSON.parse(data) : null;
};

/**
 * Store patient de-identified data
 */
export const storeDeidentifiedData = async (patientId, deidentifiedData) => {
  const redis = getRedisClient();
  const key = `patient:deidentified:${patientId}`;
  
  await redis.setEx(key, CACHE_TTL.PRESCRIPTIONS, JSON.stringify(deidentifiedData));
  console.log(`✅ Stored de-identified data for patient: ${patientId}`);
};

/**
 * Get patient de-identified data
 */
export const getDeidentifiedData = async (patientId) => {
  const redis = getRedisClient();
  const key = `patient:deidentified:${patientId}`;
  
  const data = await redis.get(key);
  return data ? JSON.parse(data) : null;
};

/**
 * Store research results for a patient
 */
export const storePatientResearch = async (patientId, researchData, ttl = 604800) => {
  try {
    const client = getRedisClient();
    if (!client) return null;

    await client.setEx(
      `patient:research:${patientId}`,
      ttl, // 7 days default
      JSON.stringify(researchData)
    );
    
    console.log(`✅ Stored research results for patient: ${patientId}`);
    return true;
  } catch (error) {
    console.error('❌ Error storing patient research:', error);
    return false;
  }
};

/**
 * Get research results for a patient
 */
export const getPatientResearch = async (patientId) => {
  try {
    const client = getRedisClient();
    if (!client) return null;

    const cached = await client.get(`patient:research:${patientId}`);
    if (cached) {
      console.log(`✅ Retrieved research for patient: ${patientId}`);
      return JSON.parse(cached);
    }
    return null;
  } catch (error) {
    console.error('❌ Error getting patient research:', error);
    return null;
  }
};

/**
 * Get all cache keys matching a pattern
 */
export const getCacheStats = async () => {
  try {
    const client = getRedisClient();
    if (!client) return { available: false };

    const llmKeys = await client.keys('llm:cache:*');
    const patientKeys = await client.keys('patient:research:*');
    
    return {
      available: true,
      llmCacheCount: llmKeys.length,
      patientResearchCount: patientKeys.length,
      totalKeys: llmKeys.length + patientKeys.length,
    };
  } catch (error) {
    console.error('❌ Error getting cache stats:', error);
    return { available: false, error: error.message };
  }
};

/**
 * Clear cache for a specific pattern
 */
export const clearCache = async (pattern = '*') => {
  try {
    const client = getRedisClient();
    if (!client) return 0;

    const keys = await client.keys(pattern);
    if (keys.length > 0) {
      await client.del(keys);
      console.log(`✅ Cleared ${keys.length} cache entries matching: ${pattern}`);
      return keys.length;
    }
    return 0;
  } catch (error) {
    console.error('❌ Error clearing cache:', error);
    return 0;
  }
};

/**
 * Store chat history for a patient/article
 */
export const storeChatHistory = async (patientId, articleId, messages) => {
  const redis = getRedisClient();
  const key = `chat:${patientId}:${articleId}`;
  
  await redis.setEx(key, CACHE_TTL.RESULTS, JSON.stringify(messages));
};

/**
 * Get chat history
 */
export const getChatHistory = async (patientId, articleId) => {
  const redis = getRedisClient();
  const key = `chat:${patientId}:${articleId}`;
  
  const data = await redis.get(key);
  return data ? JSON.parse(data) : [];
};

/**
 * Delete job results (cleanup)
 */
export const deleteJobResults = async (jobId) => {
  const redis = getRedisClient();
  const key = `job:${jobId}`;
  
  await redis.del(key);
  console.log(`🗑️  Deleted job results: ${jobId}`);
};

/**
 * Check if job exists
 */
export const jobExists = async (jobId) => {
  const redis = getRedisClient();
  const key = `job:${jobId}`;
  
  return await redis.exists(key) === 1;
};
