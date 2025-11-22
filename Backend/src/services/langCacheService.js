import { LangCache } from '@redis-ai/langcache';

let langCacheClient = null;

/**
 * Initialize LangCache client
 */
export const initializeLangCache = () => {
  try {
    const apiKey = process.env.LANGCACHE_API_KEY;
    const cacheId = process.env.LANGCACHE_CACHE_ID || '7bc765d7c1974549aa46ffd960a315a9';
    const serverURL = process.env.LANGCACHE_SERVER_URL || 'https://aws-us-east-1.langcache.redis.io';

    if (!apiKey) {
      console.warn('⚠️  LANGCACHE_API_KEY not set. LangCache will be disabled.');
      return null;
    }

    langCacheClient = new LangCache({
      serverURL,
      cacheId,
      apiKey,
    });

    console.log('✅ LangCache initialized successfully');
    return langCacheClient;
  } catch (error) {
    console.error('❌ Error initializing LangCache:', error);
    return null;
  }
};

/**
 * Get LangCache client instance
 */
export const getLangCacheClient = () => {
  if (!langCacheClient) {
    return initializeLangCache();
  }
  return langCacheClient;
};

/**
 * Save a query-response pair to semantic cache
 * @param {string} prompt - The user's query/prompt
 * @param {string} response - The response/answer
 * @param {object} metadata - Optional metadata
 */
export const saveToCacheAsync = async (prompt, response, metadata = {}) => {
  try {
    const client = getLangCacheClient();
    if (!client) {
      console.log('⚠️  LangCache not available, skipping cache save');
      return null;
    }

    const saveResponse = await client.set({
      prompt,
      response,
      metadata,
    });

    console.log(`💾 Saved to LangCache: "${prompt.substring(0, 50)}..."`);
    return saveResponse;
  } catch (error) {
    console.error('❌ Error saving to LangCache:', error);
    return null;
  }
};

/**
 * Search semantic cache for similar queries
 * @param {string} prompt - The query to search for
 * @param {number} threshold - Similarity threshold (0-1, default 0.7)
 */
export const searchCacheAsync = async (prompt, threshold = 0.7) => {
  try {
    const client = getLangCacheClient();
    if (!client) {
      console.log('⚠️  LangCache not available, skipping cache search');
      return null;
    }

    const searchResponse = await client.search({
      prompt,
      threshold,
    });

    if (searchResponse && searchResponse.length > 0) {
      console.log(`🎯 Cache HIT for: "${prompt.substring(0, 50)}..." (similarity: ${searchResponse[0].similarity})`);
      return searchResponse[0]; // Return best match
    }

    console.log(`❌ Cache MISS for: "${prompt.substring(0, 50)}..."`);
    return null;
  } catch (error) {
    console.error('❌ Error searching LangCache:', error);
    return null;
  }
};

/**
 * Save patient search results to cache
 * @param {string} patientId - Patient ID
 * @param {string} searchQuery - The search query
 * @param {object} results - Search results
 */
export const cachePatientSearch = async (patientId, searchQuery, results) => {
  const prompt = `Patient search: ${searchQuery}`;
  const response = JSON.stringify({
    patientId,
    searchQuery,
    results,
    timestamp: Date.now(),
  });

  return saveToCacheAsync(prompt, response, {
    type: 'patient_search',
    patientId,
  });
};

/**
 * Search cache for similar patient queries
 * @param {string} query - The query to search for
 */
export const searchPatientCache = async (query) => {
  const prompt = `Patient search: ${query}`;
  const result = await searchCacheAsync(prompt, 0.75);

  if (result && result.response) {
    try {
      return JSON.parse(result.response);
    } catch (error) {
      console.error('Error parsing cached response:', error);
      return null;
    }
  }

  return null;
};

/**
 * Save chat message and response to cache
 * @param {string} patientId - Patient ID
 * @param {string} question - Doctor's question
 * @param {string} answer - System's answer
 */
export const cacheChatInteraction = async (patientId, question, answer) => {
  const prompt = `Patient ${patientId} chat: ${question}`;
  const response = answer;

  return saveToCacheAsync(prompt, response, {
    type: 'chat_interaction',
    patientId,
  });
};

/**
 * Search cache for similar chat questions
 * @param {string} patientId - Patient ID
 * @param {string} question - Doctor's question
 */
export const searchChatCache = async (patientId, question) => {
  const prompt = `Patient ${patientId} chat: ${question}`;
  return searchCacheAsync(prompt, 0.8);
};
