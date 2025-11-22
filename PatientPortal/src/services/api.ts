import axios from 'axios';
import { ScrapedResult } from '@/types';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5001/api';

// Get patient's prescription by patient ID (fetches from MongoDB)
export const getPatientPrescription = async (
  patientId: string
): Promise<ScrapedResult> => {
  try {
    const response = await axios.get(`${API_URL}/prescriptions/${patientId}`);
    return response.data.prescription;
  } catch (error) {
    console.error('Error fetching patient prescription:', error);
    throw new Error('Failed to fetch prescription');
  }
};
