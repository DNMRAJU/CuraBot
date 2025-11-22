import express from 'express';
import {
  cacheLLMResponse,
  getCachedLLMResponse,
  storePatientResearch,
  getPatientResearch,
  getCacheStats,
  clearCache,
} from '../services/redisService.js';

const router = express.Router();

/**
 * POST /api/cache/llm
 * Cache LLM research response
 */
router.post('/llm', async (req, res) => {
  try {
    const { query, results, patientContext, ttl } = req.body;

    if (!query || !results) {
      return res.status(400).json({
        success: false,
        error: 'Query and results are required',
      });
    }

    const cacheKey = await cacheLLMResponse(query, results, patientContext, ttl);

    res.json({
      success: true,
      cacheKey,
      message: 'LLM response cached successfully',
    });
  } catch (error) {
    console.error('Error caching LLM response:', error);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

/**
 * POST /api/cache/llm/check
 * Check if LLM response is cached
 */
router.post('/llm/check', async (req, res) => {
  try {
    const { query, patientContext } = req.body;

    if (!query) {
      return res.status(400).json({
        success: false,
        error: 'Query is required',
      });
    }

    const cached = await getCachedLLMResponse(query, patientContext);

    if (cached) {
      res.json({
        success: true,
        cached: true,
        data: cached,
      });
    } else {
      res.json({
        success: true,
        cached: false,
      });
    }
  } catch (error) {
    console.error('Error checking cache:', error);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

/**
 * POST /api/cache/patient/:patientId/research
 * Store research results for a patient
 */
router.post('/patient/:patientId/research', async (req, res) => {
  try {
    const { patientId } = req.params;
    const { researchData, ttl } = req.body;

    if (!researchData) {
      return res.status(400).json({
        success: false,
        error: 'Research data is required',
      });
    }

    await storePatientResearch(patientId, researchData, ttl);

    res.json({
      success: true,
      message: 'Research results stored successfully',
    });
  } catch (error) {
    console.error('Error storing research:', error);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

/**
 * GET /api/cache/patient/:patientId/research
 * Get research results for a patient
 */
router.get('/patient/:patientId/research', async (req, res) => {
  try {
    const { patientId } = req.params;
    const research = await getPatientResearch(patientId);

    if (research) {
      res.json({
        success: true,
        data: research,
      });
    } else {
      res.status(404).json({
        success: false,
        message: 'No cached research found for this patient',
      });
    }
  } catch (error) {
    console.error('Error getting research:', error);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

/**
 * GET /api/cache/stats
 * Get cache statistics
 */
router.get('/stats', async (req, res) => {
  try {
    const stats = await getCacheStats();
    res.json({
      success: true,
      stats,
    });
  } catch (error) {
    console.error('Error getting cache stats:', error);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

/**
 * DELETE /api/cache/clear
 * Clear cache (with optional pattern)
 */
router.delete('/clear', async (req, res) => {
  try {
    const { pattern } = req.query;
    const cleared = await clearCache(pattern || '*');

    res.json({
      success: true,
      cleared,
      message: `Cleared ${cleared} cache entries`,
    });
  } catch (error) {
    console.error('Error clearing cache:', error);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

export default router;
