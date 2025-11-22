export interface PatientData {
  firstName: string;
  lastName: string;
  dateOfBirth: string;
  gender: string;
  email: string;
  phone: string;
  address: string;
  medicalProblem: string;
  symptoms: string;
  duration: string;
  severity: string;
}

export interface MaskedPatientData {
  maskedData: PatientData;
  skyflowId: string;
}

export type ResultType = 'article' | 'clinical_trial' | 'prescription' | 'dietary_plan' | 'custom';

export interface ScrapedResult {
  source: string;
  title: string;
  url: string;
  snippet: string;
  relevance: number;
  timestamp: string;
  type: ResultType; // Type of recommendation
}

export interface ProcessingStatus {
  stage: 'idle' | 'masking' | 'querying' | 'scraping' | 'completed' | 'error';
  message: string;
  progress: number;
}
