/**
 * Extract structured medical data from PDF text
 * This uses regex patterns to extract medical information
 */

export const extractMedicalData = (text) => {
  const medicalData = {
    symptoms: '',
    diagnoses: [],
    medications: [],
    labResults: {},
    vitalSigns: {},
    allergies: [],
    medicalHistory: text.substring(0, 10000), // Store first 10k chars
  };

  // Extract symptoms
  const symptomKeywords = ['pain', 'fever', 'cough', 'fatigue', 'nausea', 'headache', 'dizziness', 'weakness', 'shortness of breath'];
  const foundSymptoms = [];
  symptomKeywords.forEach(symptom => {
    const regex = new RegExp(`\\b${symptom}\\b`, 'gi');
    if (regex.test(text)) {
      foundSymptoms.push(symptom);
    }
  });
  medicalData.symptoms = foundSymptoms.join(', ');

  // Extract diagnoses
  const diagnosisPatterns = [
    /diabetes/gi,
    /hypertension/gi,
    /high blood pressure/gi,
    /asthma/gi,
    /cancer/gi,
    /covid/gi,
    /pneumonia/gi,
    /obesity/gi,
    /depression/gi,
    /anxiety/gi,
  ];
  const foundDiagnoses = new Set();
  diagnosisPatterns.forEach(pattern => {
    const matches = text.match(pattern);
    if (matches) {
      matches.forEach(m => foundDiagnoses.add(m.toLowerCase()));
    }
  });
  medicalData.diagnoses = Array.from(foundDiagnoses);

  // Extract medications (common drug name patterns)
  const medicationPattern = /\b([A-Z][a-z]+(?:in|ol|ide|ate|cin|pril|sartan|statin))\b/g;
  const medications = text.match(medicationPattern);
  if (medications) {
    medicalData.medications = [...new Set(medications)].slice(0, 15);
  }

  // Extract lab results
  const labPatterns = {
    glucose: /glucose[:\s]+(\d+\.?\d*)\s*(mg\/dL)?/gi,
    hba1c: /HbA1c[:\s]+(\d+\.?\d*)%?/gi,
    cholesterol: /cholesterol[:\s]+(\d+\.?\d*)\s*(mg\/dL)?/gi,
    hemoglobin: /hemoglobin[:\s]+(\d+\.?\d*)\s*(g\/dL)?/gi,
    wbc: /WBC[:\s]+(\d+,?\d*)/gi,
    platelets: /platelets?[:\s]+(\d+,?\d*)/gi,
  };

  Object.keys(labPatterns).forEach(labName => {
    const match = text.match(labPatterns[labName]);
    if (match && match[0]) {
      medicalData.labResults[labName] = match[0];
    }
  });

  // Extract vital signs
  const vitalPatterns = {
    bloodPressure: /blood pressure[:\s]+(\d+\/\d+)\s*mmHg?/gi,
    heartRate: /heart rate[:\s]+(\d+)\s*bpm/gi,
    temperature: /temperature[:\s]+(\d+\.?\d*)\s*[°]?[FC]/gi,
    weight: /weight[:\s]+(\d+\.?\d*)\s*(kg|lbs?)/gi,
    height: /height[:\s]+(\d+\.?\d*)\s*(cm|ft|in)/gi,
  };

  Object.keys(vitalPatterns).forEach(vitalName => {
    const match = text.match(vitalPatterns[vitalName]);
    if (match && match[0]) {
      medicalData.vitalSigns[vitalName] = match[0];
    }
  });

  // Extract allergies
  const allergyPattern = /allerg(?:y|ies)[:\s]+([^.\n]+)/gi;
  const allergyMatch = text.match(allergyPattern);
  if (allergyMatch) {
    medicalData.allergies = allergyMatch.map(a => a.replace(/allerg(?:y|ies)[:\s]+/gi, '').trim());
  }

  console.log('📊 Extracted Medical Data:');
  console.log('  - Symptoms:', medicalData.symptoms || 'None found');
  console.log('  - Diagnoses:', medicalData.diagnoses.length, 'found');
  console.log('  - Medications:', medicalData.medications.length, 'found');
  console.log('  - Lab Results:', Object.keys(medicalData.labResults).length, 'found');
  console.log('  - Vital Signs:', Object.keys(medicalData.vitalSigns).length, 'found');
  console.log('  - Allergies:', medicalData.allergies.length, 'found');

  return medicalData;
};
