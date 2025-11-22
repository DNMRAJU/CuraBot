import express from 'express';
import Prescription from '../models/Prescription.js';

const router = express.Router();

/**
 * POST /api/prescriptions
 * Save approved prescription to MongoDB
 */
router.post('/prescriptions', async (req, res) => {
  try {
    const { patientId, patientName, prescription } = req.body;
    
    console.log(`💊 Saving prescription for patient: ${patientId}`);
    
    // Create prescription in MongoDB
    const newPrescription = new Prescription({
      patientId,
      patientName,
      prescription,
    });
    
    await newPrescription.save();
    
    console.log(`✅ Prescription saved to MongoDB`);
    
    res.json({
      success: true,
      message: 'Prescription saved successfully',
    });
    
  } catch (error) {
    console.error('Error saving prescription:', error);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

/**
 * GET /api/prescriptions/:patientId
 * Get prescription for patient portal
 */
router.get('/prescriptions/:patientId', async (req, res) => {
  try {
    const { patientId } = req.params;
    
    const prescription = await Prescription.findOne({ patientId })
      .sort({ createdAt: -1 }); // Get latest
    
    if (!prescription) {
      return res.status(404).json({
        success: false,
        error: 'No prescription found for this patient',
      });
    }
    
    res.json({
      success: true,
      prescription: prescription.prescription,
    });
    
  } catch (error) {
    console.error('Error fetching prescription:', error);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

export default router;
