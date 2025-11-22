import mongoose from 'mongoose';

// MINIMAL SCHEMA - Only store approved prescriptions
const prescriptionSchema = new mongoose.Schema({
  patientId: {
    type: String,
    required: true,
    index: true,
  },
  patientName: String,
  // The approved prescription
  prescription: {
    source: String,
    title: String,
    snippet: String, // The actual prescription text
    type: String, // prescription, dietary_plan, custom
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

export default mongoose.model('Prescription', prescriptionSchema);
