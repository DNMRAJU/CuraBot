import axios from 'axios';
import { v4 as uuidv4 } from 'uuid';
import { storeResearchResults, storeDeidentifiedData } from './redisService.js';
import { getRedisClient } from '../config/database.js';

/**
 * Call Postman API to de-identify patient data
 */
export const deidentifyPatientData = async (patientData, extractedText) => {
  try {
    const response = await axios.post(
      process.env.POSTMAN_DEIDENTIFY_API,
      {
        patientName: patientData.patientName,
        extractedText: extractedText,
        searchQuery: patientData.searchQuery,
      },
      {
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${process.env.POSTMAN_API_KEY}`,
        },
        timeout: 30000, // 30 seconds
      }
    );

    return response.data;
  } catch (error) {
    console.error('❌ Postman de-identify API error:', error.message);
    throw new Error('Failed to de-identify patient data');
  }
};

/**
 * Submit research request to Postman API
 * This will trigger parallel web scraping for medical recommendations
 */
export const submitResearchRequest = async (patientId, deidentifiedData, searchQuery) => {
  try {
    const jobId = `job_${uuidv4()}`;

    // Call Postman API to start research
    const response = await axios.post(
      process.env.POSTMAN_RESEARCH_API,
      {
        jobId: jobId,
        patientId: patientId,
        deidentifiedData: deidentifiedData,
        searchQuery: searchQuery,
      },
      {
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${process.env.POSTMAN_API_KEY}`,
        },
        timeout: 30000,
      }
    );

    console.log(`✅ Research request submitted with jobId: ${jobId}`);
    return { jobId, status: 'processing' };
  } catch (error) {
    console.error('❌ Postman research API error:', error.message);
    throw new Error('Failed to submit research request');
  }
};

/**
 * Mock function to simulate Postman API response
 * Replace this with actual Postman API integration
 */
export const mockPostmanResearchResults = async (jobId, searchQuery) => {
  // Simulate API delay
  await new Promise(resolve => setTimeout(resolve, 3000));

  const mockData = {
    status: 'ok',
    deidentified_chunks: [
      {
        chunk_id: 'chunk_1',
        text: 'Patient presents with elevated blood pressure readings...',
        category: 'symptoms',
      },
      {
        chunk_id: 'chunk_2',
        text: 'Lab results indicate HbA1c of 8.5%, suggesting poor glycemic control...',
        category: 'lab_results',
      },
    ],
    papers: [
      {
        id: 'paper_1',
        source: 'PubMed',
        title: `Treatment Guidelines for ${searchQuery}`,
        url: 'https://pubmed.ncbi.nlm.nih.gov/example',
        snippet: 'Evidence-based treatment recommendations...',
        relevance: 0.95,
        timestamp: new Date().toISOString(),
        type: 'article',
      },
      {
        id: 'paper_2',
        source: 'Mayo Clinic',
        title: `Clinical Management of ${searchQuery}`,
        url: 'https://mayoclinic.org/example',
        snippet: 'Comprehensive clinical guidelines...',
        relevance: 0.92,
        timestamp: new Date().toISOString(),
        type: 'article',
      },
    ],
    trials: [
      {
        id: 'trial_1',
        source: 'ClinicalTrials.gov',
        title: `Novel Treatment Study for ${searchQuery}`,
        url: 'https://clinicaltrials.gov/example',
        snippet: 'Phase III clinical trial recruiting patients...',
        relevance: 0.88,
        timestamp: new Date().toISOString(),
        type: 'clinical_trial',
      },
    ],
  };

  // Store in Redis
  await storeResearchResults(jobId, mockData);

  return mockData;
};

/**
 * Fetch article data from Postman API
 * @param {string} patientProblem - The patient's medical problem/query
 * @returns {Promise<Object>} Article data with extract_id and results
 */
export const fetchArticleData = async (patientProblem) => {
  try {
    console.log(`\n📚 ========================================`);
    console.log(`📚 Fetching Article Data`);
    console.log(`📚 Patient Problem: ${patientProblem}`);
    console.log(`📚 ========================================`);

    const POSTMAN_ARTICLE_API = 'https://queue-flare-vise.flows.pstmn.io/api/default/articleData1';

    const response = await axios.get(
      POSTMAN_ARTICLE_API,
      {
        "patient_problem": patientProblem,
      },
      {
        headers: {
          'Content-Type': 'application/json',
        },
        timeout: 30000, // 30 seconds
      }
    );

    console.log(`✅ Article data received:`);
    console.log(`  - Extract ID: ${response.data.body?.extract_id}`);
    console.log(`  - Number of results: ${response.data.body?.results?.length || 0}`);

    return response.data.body; // Returns { extract_id, results }
  } catch (error) {
    console.error('❌ Error fetching article data:', error.message);
    if (error.response) {
      console.error('Response status:', error.response.status);
      console.error('Response data:', error.response.data);
    }
    throw new Error('Failed to fetch article data from Postman API');
  }
};

/**
 * Store article data in Redis and return for MongoDB
 * @param {string} patientId - Patient ID
 * @param {Object} articleData - Article data from Postman API
 */
export const storeArticleData = async (patientId, articleData) => {
  try {
    const client = getRedisClient();
    
    if (client) {
      const redisKey = `articles:${patientId}`;
      
      // Store in Redis with 7 days expiry
      await client.setEx(
        redisKey,
        604800, // 7 days in seconds
        JSON.stringify({
          extractId: articleData.extract_id,
          results: articleData.results,
          fetchedAt: new Date().toISOString(),
        })
      );
      
      console.log(`💾 Stored article data in Redis: ${redisKey}`);
    }

    // Format for MongoDB
    const formattedArticles = articleData.results?.map(article => ({
      url: article.url,
      title: article.title,
      publish_date: article.publish_date,
      excerpts: article.excerpts || [],
      fetchedAt: new Date(),
    })) || [];

    return {
      extractId: articleData.extract_id,
      articles: formattedArticles,
    };
  } catch (error) {
    console.error('❌ Error storing article data:', error);
    throw error;
  }
};

/**
 * Get cached article data from Redis
 * @param {string} patientId - Patient ID
 */
export const getCachedArticleData = async (patientId) => {
  try {
    const client = getRedisClient();
    
    if (!client) {
      return null;
    }

    const redisKey = `articles:${patientId}`;
    const cached = await client.get(redisKey);
    
    if (cached) {
      console.log(`🎯 Found cached article data for patient: ${patientId}`);
      return JSON.parse(cached);
    }
    
    return null;
  } catch (error) {
    console.error('❌ Error getting cached article data:', error);
    return null;
  }
};
