import express from 'express';
import { getRedisClient } from '../config/database.js';
import { searchChatCache, cacheChatInteraction } from '../services/langCacheService.js';
import { generatePatientResponse } from '../services/openaiService.js';
import { retrieveDeidentifiedData } from '../services/skyflowService.js';
import Patient from '../models/Patient.js';

const router = express.Router();

/**
 * POST /api/chat/:patientId/message
 * Send a chat message for a patient case
 */
router.post('/:patientId/message', async (req, res) => {
  try {
    const { patientId } = req.params;
    const { message, sender } = req.body; // sender: 'doctor' or 'system'

    if (!message || !sender) {
      return res.status(400).json({
        success: false,
        error: 'Message and sender are required',
      });
    }

    const client = getRedisClient();
    if (!client) {
      return res.status(503).json({
        success: false,
        error: 'Redis not available',
      });
    }

    const chatKey = `chat:${patientId}`;
    
    const chatMessage = {
      id: `msg_${Date.now()}`,
      sender,
      message,
      timestamp: Date.now(),
    };

    // Store in Redis list (latest first)
    await client.lPush(chatKey, JSON.stringify(chatMessage));
    
    // Set expiry (30 days)
    await client.expire(chatKey, 2592000);

    console.log(`💬 Chat message added for patient: ${patientId}`);

    res.json({
      success: true,
      message: chatMessage,
    });
  } catch (error) {
    console.error('Error sending chat message:', error);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

/**
 * GET /api/chat/:patientId/messages
 * Get chat history for a patient
 */
router.get('/:patientId/messages', async (req, res) => {
  try {
    const { patientId } = req.params;
    const { limit = 50 } = req.query;

    const client = getRedisClient();
    if (!client) {
      return res.json({
        success: true,
        messages: [],
      });
    }

    const chatKey = `chat:${patientId}`;
    
    // Get messages (latest first)
    const messages = await client.lRange(chatKey, 0, parseInt(limit) - 1);
    
    const parsedMessages = messages.map(msg => JSON.parse(msg)).reverse();

    console.log(`💬 Retrieved ${parsedMessages.length} messages for patient: ${patientId}`);

    res.json({
      success: true,
      count: parsedMessages.length,
      messages: parsedMessages,
    });
  } catch (error) {
    console.error('Error getting chat messages:', error);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

/**
 * DELETE /api/chat/:patientId/clear
 * Clear chat history for a patient
 */
router.delete('/:patientId/clear', async (req, res) => {
  try {
    const { patientId } = req.params;

    const client = getRedisClient();
    if (!client) {
      return res.status(503).json({
        success: false,
        error: 'Redis not available',
      });
    }

    const chatKey = `chat:${patientId}`;
    await client.del(chatKey);

    console.log(`🗑️  Cleared chat for patient: ${patientId}`);

    res.json({
      success: true,
      message: 'Chat history cleared',
    });
  } catch (error) {
    console.error('Error clearing chat:', error);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

/**
 * POST /api/chat/:patientId/ask
 * Ask a question about the patient and get an intelligent response
 * Uses LangCache for semantic search and caching
 */
router.post('/:patientId/ask', async (req, res) => {
  try {
    const { patientId } = req.params;
    const { question } = req.body;

    if (!question) {
      return res.status(400).json({
        success: false,
        error: 'Question is required',
      });
    }

    console.log(`🤔 Doctor asked: "${question}" for patient: ${patientId}`);

    // Step 1: Check semantic cache for similar questions
    const cachedResponse = await searchChatCache(patientId, question);
    
    if (cachedResponse) {
      console.log(`🎯 Found cached answer (similarity: ${cachedResponse.similarity})`);
      
      // Store the interaction in chat history
      const client = getRedisClient();
      if (client) {
        const chatKey = `chat:${patientId}`;
        
        // Add doctor's question
        await client.lPush(chatKey, JSON.stringify({
          id: `msg_${Date.now()}`,
          sender: 'doctor',
          message: question,
          timestamp: Date.now(),
        }));
        
        // Add cached system response
        await client.lPush(chatKey, JSON.stringify({
          id: `msg_${Date.now() + 1}`,
          sender: 'system',
          message: cachedResponse.response,
          timestamp: Date.now() + 1,
          cached: true,
        }));
        
        await client.expire(chatKey, 2592000);
      }
      
      return res.json({
        success: true,
        answer: cachedResponse.response,
        cached: true,
        similarity: cachedResponse.similarity,
      });
    }

    // Step 2: No cache hit - Generate new response using OpenAI
    console.log('❌ No cache hit - generating new response with OpenAI');
    
    const patient = await Patient.findOne({ patientId });
    if (!patient) {
      return res.status(404).json({
        success: false,
        error: 'Patient not found',
      });
    }

    // Step 2a: Retrieve de-identified data from SkyFlow if available
    let skyflowData = null;
    if (patient.skyflowId) {
      try {
        console.log(`🔓 Retrieving SkyFlow data for ID: ${patient.skyflowId}`);
        skyflowData = await retrieveDeidentifiedData(patient.skyflowId);
        console.log('✅ SkyFlow data retrieved successfully');
      } catch (error) {
        console.warn('⚠️  Could not retrieve SkyFlow data:', error.message);
      }
    }

    // Step 2b: Generate response using OpenAI with all available data
    let answer = '';
    try {
      answer = await generatePatientResponse(question, patient.toObject(), skyflowData);
      console.log('✅ OpenAI response generated successfully');
    } catch (error) {
      console.error('❌ OpenAI generation failed:', error.message);
      // Fallback to basic response
      answer = `I found information about ${patient.patientName}. Main concern: ${patient.searchQuery}. `;
      if (patient.medicalData?.diagnoses?.length > 0) {
        answer += `Diagnoses: ${patient.medicalData.diagnoses.join(', ')}. `;
      }
      if (patient.medicalData?.medications?.length > 0) {
        answer += `Medications: ${patient.medicalData.medications.join(', ')}.`;
      }
    }

    // Step 3: Cache the new response for future queries
    await cacheChatInteraction(patientId, question, answer);
    console.log('💾 Cached new response for future queries');

    // Step 4: Store in chat history
    const client = getRedisClient();
    if (client) {
      const chatKey = `chat:${patientId}`;
      
      // Add doctor's question
      await client.lPush(chatKey, JSON.stringify({
        id: `msg_${Date.now()}`,
        sender: 'doctor',
        message: question,
        timestamp: Date.now(),
      }));
      
      // Add system response
      await client.lPush(chatKey, JSON.stringify({
        id: `msg_${Date.now() + 1}`,
        sender: 'system',
        message: answer,
        timestamp: Date.now() + 1,
        cached: false,
      }));
      
      await client.expire(chatKey, 2592000);
    }

    res.json({
      success: true,
      answer,
      cached: false,
    });
  } catch (error) {
    console.error('Error processing chat question:', error);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

export default router;
