import axios from 'axios';
import { MaskedPatientData, ScrapedResult } from '@/types';

// Configure your API endpoints here
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5001/api';

/**
 * Create patient with de-identification
 */
export const createPatient = async (
  patientName: string,
  searchQuery: string,
  extractedText: string
) => {
  try {
    const response = await axios.post(`${API_URL}/patients`, {
      patientName,
      searchQuery,
      extractedText,
    });
    return response.data;
  } catch (error) {
    console.error('Error creating patient:', error);
    throw new Error('Failed to create patient');
  }
};

export const submitToPostmanAgent = async (
  maskedData: MaskedPatientData,
  medicalProblem: string
): Promise<{ jobId: string }> => {
  try {
    const response = await axios.post(`${API_URL}/submit`, {
      maskedData,
      medicalProblem,
    });
    return response.data;
  } catch (error) {
    console.error('Error submitting to Postman agent:', error);
    throw new Error('Failed to submit to Postman agent');
  }
};

export const pollResults = async (jobId: string): Promise<ScrapedResult[]> => {
  try {
    const response = await axios.get(`${API_URL}/results/${jobId}`);
    return response.data.results || [];
  } catch (error) {
    console.error('Error polling results:', error);
    throw new Error('Failed to fetch results');
  }
};

// Save doctor's selected suggestion for patient (stores in MongoDB)
export const saveSelectedSuggestion = async (
  patientId: string,
  patientName: string,
  selectedSuggestion: ScrapedResult
): Promise<void> => {
  try {
    await axios.post(`${API_URL}/prescriptions`, {
      patientId,
      patientName,
      prescription: selectedSuggestion,
    });
  } catch (error) {
    console.error('Error saving prescription:', error);
    throw new Error('Failed to save prescription');
  }
};

/**
 * Ask an intelligent question about a patient using LangCache
 */
export const askPatientQuestion = async (
  patientId: string,
  question: string
): Promise<{ answer: string; cached: boolean; similarity?: number }> => {
  try {
    const response = await axios.post(`${API_URL}/chat/${patientId}/ask`, {
      question,
    });
    return response.data;
  } catch (error) {
    console.error('Error asking question:', error);
    throw new Error('Failed to get answer');
  }
};

// WebSocket connection for real-time updates (optional)
export const connectWebSocket = (jobId: string, onMessage: (data: any) => void) => {
  const ws = new WebSocket(`ws://localhost:3001/ws/${jobId}`);
  
  ws.onmessage = (event) => {
    const data = JSON.parse(event.data);
    onMessage(data);
  };
  
  ws.onerror = (error) => {
    console.error('WebSocket error:', error);
  };
  
  return ws;
};
