import express from 'express';
import multer from 'multer';
import Patient from '../models/Patient.js';
import { extractPDFText } from '../utils/pdfExtractor.js';
import { deidentifyPatientData, retrieveDeidentifiedData } from '../services/skyflowService.js';
import { extractMedicalData } from '../utils/medicalDataExtractor.js';
import { fetchArticleData, storeArticleData } from '../services/postmanService.js';
import { v4 as uuidv4 } from 'uuid';

const router = express.Router();

// Configure multer for file uploads
const upload = multer({
  dest: process.env.UPLOAD_DIR || './uploads',
  limits: {
    fileSize: parseInt(process.env.MAX_FILE_SIZE) || 10485760, // 10MB
  },
});

/**
 * POST /api/patients
 * Complete flow: Extract PDF -> De-identify with SkyFlow -> Save to MongoDB
 */
router.post('/patients', upload.array('files'), async (req, res) => {
  try {
    console.log('\n\n🚀 ========================================');
    console.log('🚀 NEW PATIENT CREATION REQUEST');
    console.log('🚀 ========================================');
    
    const { patientName, searchQuery, extractedText } = req.body;
    
    console.log('📋 Request Body:');
    console.log('  - Patient Name:', patientName);
    console.log('  - Search Query:', searchQuery);
    console.log('  - Extracted Text Length:', extractedText?.length || 0, 'characters');
    console.log('  - Extracted Text Preview:', extractedText?.substring(0, 200) + '...');
    
    // Generate unique patient ID
    const patientId = `patient_${Date.now()}`;
    console.log('\n🆔 Generated Patient ID:', patientId);
    
    // Step 2: Extract structured medical data
    console.log('\n📊 ========================================');
    console.log('📊 STEP: Extracting Medical Data');
    console.log('📊 ========================================');
    const medicalData = extractMedicalData(extractedText);
    
    // Step 3: De-identify data using SkyFlow
    const deidentifyResult = await deidentifyPatientData(extractedText, patientName);
    
    // Step 4: Fetch article data from Postman API
    console.log('\n📚 ========================================');
    console.log('📚 STEP: Fetching Article Data');
    console.log('📚 ========================================');
    
    let articleDataResult = null;
    try {
      const articleData = await fetchArticleData(searchQuery);
      articleDataResult = await storeArticleData(patientId, articleData);
      console.log('✅ Article data fetched and stored');
      console.log('  - Extract ID:', articleDataResult.extractId);
      console.log('  - Number of articles:', articleDataResult.articles.length);
    } catch (error) {
      console.error('⚠️  Failed to fetch article data:', error.message);
      console.log('⚠️  Continuing without article data...');
    }
    
    // Step 5: Save to MongoDB
    console.log('\n💾 ========================================');
    console.log('💾 STEP: Saving to MongoDB');
    console.log('💾 ========================================');
    
    // Extract SkyFlow ID from response
    console.log('🔍 SkyFlow Response Structure:', JSON.stringify(deidentifyResult.deidentifiedData, null, 2));
    const skyflowId = deidentifyResult.deidentifiedData?.records?.[0]?.skyflow_id || null;
    console.log('🔍 Extracted SkyFlow ID:', skyflowId);
    
    const patientDoc = {
      patientId,
      patientName,
      searchQuery,
      skyflowId: skyflowId,
      medicalData: medicalData,
      extractId: articleDataResult?.extractId || null,
      researchArticles: articleDataResult?.articles || [],
      status: articleDataResult ? 'completed' : 'pending',
    };
    
    console.log('📝 Creating patient document with:');
    console.log('  - skyflowId:', patientDoc.skyflowId);
    console.log('  - extractId:', patientDoc.extractId);
    console.log('  - researchArticles count:', patientDoc.researchArticles.length);
    
    const patient = new Patient(patientDoc);
    
    console.log('📝 Patient object before save:');
    console.log('  - patient.skyflowId:', patient.skyflowId);
    console.log('  - patient.extractId:', patient.extractId);
    
    await patient.save();
    
    console.log('✅ Saved to MongoDB:');
    console.log('  - Patient ID:', patient.patientId);
    console.log('  - SkyFlow ID:', patient.skyflowId);
    console.log('  - Medical Data Fields:', Object.keys(patient.medicalData || {}));
    
    console.log('✅ Patient saved to MongoDB successfully!');
    console.log('💾 ========================================\n');
    
    const responseData = {
      success: true,
      patientId,
      patientName,
      searchQuery,
      deidentified: deidentifyResult.success,
      extractId: articleDataResult?.extractId || null,
      articlesCount: articleDataResult?.articles?.length || 0,
      message: 'Patient created, data de-identified, and articles fetched successfully',
    };
    
    console.log('\n📤 Sending Response to Frontend:');
    console.log(JSON.stringify(responseData, null, 2));
    console.log('🚀 ========================================\n\n');
    
    res.json(responseData);
    
  } catch (error) {
    console.error('❌ Error creating patient:', error);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

/**
 * GET /api/patients
 * Get all patients for dashboard
 */
router.get('/patients', async (req, res) => {
  try {
    const { search } = req.query;
    
    let query = {};
    if (search) {
      query = {
        $or: [
          { patientName: { $regex: search, $options: 'i' } },
          { patientId: { $regex: search, $options: 'i' } },
          { searchQuery: { $regex: search, $options: 'i' } },
        ],
      };
    }
    
    const patients = await Patient.find(query)
      .sort({ createdAt: -1 })
      .limit(100)
      .select('patientId patientName searchQuery status skyflowId createdAt medicalData extractId researchArticles');
    
    console.log(`📋 Retrieved ${patients.length} patients`);
    
    res.json({
      success: true,
      count: patients.length,
      patients,
    });
  } catch (error) {
    console.error('Error getting patients:', error);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

/**
 * GET /api/patients/:patientId
 * Get existing patient by ID
 */
router.get('/patients/:patientId', async (req, res) => {
  try {
    const { patientId } = req.params;
    
    const patient = await Patient.findOne({ patientId });
    
    if (!patient) {
      return res.status(404).json({
        success: false,
        error: 'Patient not found',
      });
    }
    
    res.json({
      success: true,
      patient: {
        patientId: patient.patientId,
        patientName: patient.patientName,
        searchQuery: patient.searchQuery,
        status: patient.status,
        createdAt: patient.createdAt,
      },
    });
    
  } catch (error) {
    console.error('Error fetching patient:', error);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

/**
 * GET /api/patients
 * Search patients by name
 */
router.get('/patients', async (req, res) => {
  try {
    const { search } = req.query;
    
    let query = {};
    if (search) {
      query.patientName = { $regex: search, $options: 'i' };
    }
    
    const patients = await Patient.find(query)
      .select('patientId patientName createdAt status')
      .sort({ createdAt: -1 })
      .limit(20);
    
    res.json({
      success: true,
      patients,
    });
    
  } catch (error) {
    console.error('Error searching patients:', error);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

/**
 * GET /api/patients/:patientId/skyflow
 * Retrieve de-identified data from SkyFlow for a patient
 */
router.get('/patients/:patientId/skyflow', async (req, res) => {
  try {
    const { patientId } = req.params;
    
    console.log(`\n🔓 ========================================`);
    console.log(`🔓 Retrieving SkyFlow Data for Patient`);
    console.log(`🔓 Patient ID: ${patientId}`);
    console.log(`🔓 ========================================`);
    
    // Get patient from MongoDB
    const patient = await Patient.findOne({ patientId });
    
    if (!patient) {
      return res.status(404).json({
        success: false,
        error: 'Patient not found',
      });
    }
    
    if (!patient.skyflowId) {
      return res.status(404).json({
        success: false,
        error: 'No SkyFlow ID found for this patient',
      });
    }
    
    console.log(`📋 Patient found: ${patient.patientName}`);
    console.log(`🔑 SkyFlow ID: ${patient.skyflowId}`);
    
    // Retrieve de-identified data from SkyFlow
    const skyflowData = await retrieveDeidentifiedData(patient.skyflowId);
    
    console.log(`✅ SkyFlow data retrieved successfully`);
    console.log(`🔓 ========================================\n`);
    
    res.json({
      success: true,
      patientId: patient.patientId,
      patientName: patient.patientName,
      skyflowId: patient.skyflowId,
      skyflowData: skyflowData,
    });
    
  } catch (error) {
    console.error('❌ Error retrieving SkyFlow data:', error);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

export default router;
