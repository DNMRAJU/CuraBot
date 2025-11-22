import OpenAI from 'openai';

let openaiClient = null;

/**
 * Initialize OpenAI client
 */
export const initializeOpenAI = () => {
  try {
    const apiKey = process.env.OPENAI_API_KEY;

    if (!apiKey) {
      console.warn('⚠️  OPENAI_API_KEY not set. OpenAI features will be disabled.');
      return null;
    }

    openaiClient = new OpenAI({
      apiKey: apiKey,
    });

    console.log('✅ OpenAI initialized successfully');
    return openaiClient;
  } catch (error) {
    console.error('❌ Error initializing OpenAI:', error);
    return null;
  }
};

/**
 * Get OpenAI client instance
 */
export const getOpenAIClient = () => {
  if (!openaiClient) {
    return initializeOpenAI();
  }
  return openaiClient;
};

/**
 * Generate intelligent response using OpenAI based on patient data
 * @param {string} question - Doctor's question
 * @param {Object} patientData - Patient data from MongoDB
 * @param {Object} skyflowData - De-identified data from SkyFlow (optional)
 */
export const generatePatientResponse = async (question, patientData, skyflowData = null) => {
  try {
    const client = getOpenAIClient();
    
    if (!client) {
      throw new Error('OpenAI client not initialized');
    }

    console.log('\n🤖 ========================================');
    console.log('🤖 Generating OpenAI Response');
    console.log('🤖 Question:', question);
    console.log('🤖 ========================================');

    // Build context from patient data
    const context = buildPatientContext(patientData, skyflowData);
    
    console.log('📋 Patient Context Length:', context.length, 'characters');

    // Create the prompt
    const systemPrompt = `You are a medical AI assistant helping doctors review patient information. 
Provide concise, accurate, and professional responses based ONLY on the patient data provided.
Keep responses brief (2-3 sentences max) and factual.
If the information is not available in the patient data, clearly state that.`;

    const userPrompt = `Patient Data:
${context}

Doctor's Question: ${question}

Provide a brief, professional response based on the patient data above.`;

    // Call OpenAI API
    const completion = await client.chat.completions.create({
      model: 'gpt-3.5-turbo',
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt }
      ],
      temperature: 0.3, // Lower temperature for more factual responses
      max_tokens: 150, // Keep responses concise
    });

    const response = completion.choices[0].message.content.trim();
    
    console.log('✅ OpenAI Response Generated');
    console.log('📝 Response:', response.substring(0, 100) + '...');
    console.log('💰 Tokens used:', completion.usage.total_tokens);

    return response;
  } catch (error) {
    console.error('❌ Error generating OpenAI response:', error);
    throw new Error('Failed to generate AI response');
  }
};

/**
 * Build context string from patient data
 */
const buildPatientContext = (patientData, skyflowData) => {
  let context = '';

  // Basic info
  context += `Patient ID: ${patientData.patientId}\n`;
  context += `Patient Name: ${patientData.patientName}\n`;
  context += `Search Query: ${patientData.searchQuery}\n\n`;

  // Medical data
  if (patientData.medicalData) {
    const md = patientData.medicalData;
    
    if (md.symptoms) {
      context += `Symptoms: ${md.symptoms}\n`;
    }
    
    if (md.diagnoses && md.diagnoses.length > 0) {
      context += `Diagnoses: ${md.diagnoses.join(', ')}\n`;
    }
    
    if (md.medications && md.medications.length > 0) {
      context += `Medications: ${md.medications.join(', ')}\n`;
    }
    
    if (md.allergies && md.allergies.length > 0) {
      context += `Allergies: ${md.allergies.join(', ')}\n`;
    }
    
    if (md.labResults && Object.keys(md.labResults).length > 0) {
      context += `Lab Results: ${JSON.stringify(md.labResults)}\n`;
    }
    
    if (md.vitalSigns && Object.keys(md.vitalSigns).length > 0) {
      context += `Vital Signs: ${JSON.stringify(md.vitalSigns)}\n`;
    }
    
    if (md.medicalHistory) {
      context += `Medical History: ${md.medicalHistory}\n`;
    }
  }

  // Research articles
  if (patientData.researchArticles && patientData.researchArticles.length > 0) {
    context += `\nResearch Articles Found: ${patientData.researchArticles.length}\n`;
    patientData.researchArticles.slice(0, 2).forEach((article, idx) => {
      context += `  ${idx + 1}. ${article.title} (${article.publish_date})\n`;
    });
  }

  // SkyFlow de-identified data (if available)
  if (skyflowData) {
    context += `\nDe-identified Data Available: Yes\n`;
    context += `SkyFlow ID: ${patientData.skyflowId}\n`;
  }

  return context;
};
