import mongoose from 'mongoose';

// MINIMAL SCHEMA FOR HACKATHON
const patientSchema = new mongoose.Schema({
  patientId: {
    type: String,
    required: true,
    unique: true,
    index: true,
  },
  patientName: {
    type: String,
    required: true,
  },
  searchQuery: String,
  
  // SkyFlow de-identification response
  skyflowId: String, // The skyflow_id from SkyFlow
  
  // Extracted medical data (de-identified)
  medicalData: {
    symptoms: String,
    diagnoses: [String],
    medications: [String],
    labResults: mongoose.Schema.Types.Mixed,
    vitalSigns: mongoose.Schema.Types.Mixed,
    allergies: [String],
    medicalHistory: String, // Full text
  },
  
  // Research article data from Postman API
  researchArticles: [{
    url: String,
    title: String,
    publish_date: String,
    excerpts: [String],
    fetchedAt: {
      type: Date,
      default: Date.now,
    },
  }],
  
  extractId: String, // Postman extract_id
  jobId: String, // Track Postman processing
  status: {
    type: String,
    enum: ['pending', 'processing', 'completed'],
    default: 'pending',
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

export default mongoose.model('Patient', patientSchema);
