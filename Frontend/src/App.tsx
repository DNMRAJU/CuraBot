import { useState } from 'react';
import { UserTypeSelection } from './components/UserTypeSelection';
import { PatientRegistrationForm } from './components/PatientRegistrationForm';
import { ProcessingStatus } from './components/ProcessingStatus';
import { DoctorDashboard } from './components/DoctorDashboard';
import { PatientData, ProcessingStatus as ProcessingStatusType } from './types';
import { createPatient } from './services/api';
import { Activity } from 'lucide-react';

type ViewType = 'selection' | 'new' | 'existing' | 'dashboard' | 'processing';

function App() {
  const [view, setView] = useState<ViewType>('selection');
  const [isProcessing, setIsProcessing] = useState(false);
  const [processingStatus, setProcessingStatus] = useState<ProcessingStatusType>({
    stage: 'idle',
    message: 'Ready to process patient data',
    progress: 0,
  });

  const handlePatientSubmit = async (patientData: PatientData) => {
    setIsProcessing(true);
    setView('processing');
    
    try {
      // Step 1: Create patient with de-identification
      setProcessingStatus({
        stage: 'masking',
        message: 'Creating patient and de-identifying data with SkyFlow...',
        progress: 50,
      });
      
      const result = await createPatient(
        patientData.firstName + ' ' + patientData.lastName,
        patientData.medicalProblem,
        patientData.symptoms
      );
      
      console.log('✅ Patient created successfully:', result);

      // Step 2: Success!
      setProcessingStatus({
        stage: 'completed',
        message: '✅ Patient created and data de-identified successfully!',
        progress: 100,
      });
      
      setTimeout(() => {
        setIsProcessing(false);
        setView('dashboard');
      }, 2000);
      
    } catch (error) {
      console.error('Error processing patient data:', error);
      setProcessingStatus({
        stage: 'error',
        message: error instanceof Error ? error.message : 'An error occurred during processing',
        progress: 0,
      });
      setIsProcessing(false);
    }
  };

  const handleReset = () => {
    setView('selection');
    setIsProcessing(false);
    setProcessingStatus({
      stage: 'idle',
      message: 'Ready to process patient data',
      progress: 0,
    });
  };

  // Show dashboard
  if (view === 'dashboard') {
    return (
      <div className="h-screen flex flex-col">
        <div className="bg-white border-b border-gray-200 p-4 flex-shrink-0">
          <button
            onClick={handleReset}
            className="px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors inline-flex items-center gap-2"
          >
            ← Back to Registration
          </button>
        </div>
        <div className="flex-1 min-h-0">
          <DoctorDashboard />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="flex items-center justify-center mb-4">
            <Activity className="w-12 h-12 text-blue-600 mr-3" />
            <h1 className="text-4xl font-bold text-gray-900">Doctor's Dashboard</h1>
          </div>
          <p className="text-gray-600">Patient Registration & Medical Research System</p>
          
          {view === 'selection' && (
            <button
              onClick={() => setView('dashboard')}
              className="mt-4 px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              View All Patients
            </button>
          )}
        </div>

        {/* User Type Selection */}
        {view === 'selection' && (
          <UserTypeSelection onSelectType={(type) => {
            if (type === 'existing') {
              setView('dashboard');
            } else {
              setView(type as ViewType);
            }
          }} />
        )}

        {/* New Patient Registration Form */}
        {view === 'new' && (
          <PatientRegistrationForm
            onSubmit={handlePatientSubmit}
            isLoading={isProcessing}
            onBack={handleReset}
          />
        )}

        {/* Processing Status */}
        {view === 'processing' && (
          <ProcessingStatus
            status={processingStatus}
            onReset={handleReset}
          />
        )}

        {/* Footer */}
        <footer className="mt-12 text-center text-gray-500 text-sm">
          <p>Secure Medical Data Processing System | SkyFlow + Postman + Redis</p>
        </footer>
      </div>
    </div>
  );
}

export default App;
