import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './components/ui/Card';
import { Input } from './components/ui/Input';
import { Label } from './components/ui/Label';
import { Button } from './components/ui/Button';
import { ScrapedResult } from './types';
import { getPatientPrescription } from './services/api';
import { User, FileText, Calendar, ExternalLink, Loader2, AlertCircle } from 'lucide-react';

function App() {
  const [patientId, setPatientId] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [prescription, setPrescription] = useState<ScrapedResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSearch = async () => {
    if (!patientId.trim()) {
      setError('Please enter your Patient ID');
      return;
    }

    setIsLoading(true);
    setError(null);
    setPrescription(null);

    try {
      const result = await getPatientPrescription(patientId);
      setPrescription(result);
    } catch (err) {
      setError('Prescription not found. Please check your Patient ID.');
      console.error('Error fetching prescription:', err);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 via-white to-blue-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center gap-3">
            <User className="w-8 h-8 text-green-600" />
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Patient Portal</h1>
              <p className="text-sm text-gray-600">
                View Your Medical Prescription & Treatment Plan
              </p>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8 space-y-8">
        {/* Patient ID Input */}
        <Card className="w-full max-w-2xl mx-auto">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileText className="w-6 h-6" />
              Access Your Prescription
            </CardTitle>
            <CardDescription>
              Enter your Patient ID to view your prescription
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="patientId">Patient ID</Label>
                <Input
                  id="patientId"
                  value={patientId}
                  onChange={(e) => setPatientId(e.target.value)}
                  placeholder="e.g., patient_1234567890"
                  onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
                />
              </div>

              <Button
                onClick={handleSearch}
                disabled={isLoading}
                className="w-full"
                size="lg"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Loading...
                  </>
                ) : (
                  'View Prescription'
                )}
              </Button>

              {error && (
                <div className="flex items-center gap-2 p-4 bg-red-50 border border-red-200 rounded-lg text-red-700">
                  <AlertCircle className="w-5 h-5" />
                  <span>{error}</span>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Prescription Display */}
        {prescription && (
          <Card className="w-full max-w-4xl mx-auto border-2 border-green-500">
            <CardHeader className="bg-green-50">
              <CardTitle className="flex items-center gap-2 text-green-800">
                <FileText className="w-6 h-6" />
                Your Prescription
              </CardTitle>
              <CardDescription className="flex items-center gap-2 text-gray-600">
                <Calendar className="w-4 h-4" />
                Issued on: {new Date(prescription.timestamp).toLocaleDateString('en-US', {
                  year: 'numeric',
                  month: 'long',
                  day: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit'
                })}
              </CardDescription>
            </CardHeader>
            <CardContent className="pt-6">
              <div className="space-y-6">
                {/* Source Badge */}
                <div className="flex items-center gap-2">
                  <span className="px-3 py-1 text-sm font-medium bg-blue-100 text-blue-800 rounded-full">
                    {prescription.source}
                  </span>
                  {prescription.relevance && prescription.relevance > 0 && (
                    <span className="px-3 py-1 text-sm font-medium bg-yellow-100 text-yellow-800 rounded-full">
                      {(prescription.relevance * 100).toFixed(0)}% Relevance
                    </span>
                  )}
                </div>

                {/* Title */}
                {prescription.title && (
                  <div>
                    <h3 className="text-sm font-medium text-gray-500 mb-1">Treatment Plan</h3>
                    <p className="text-xl font-semibold text-gray-900">{prescription.title}</p>
                  </div>
                )}

                {/* Prescription Content */}
                <div className="bg-gray-50 p-6 rounded-lg border border-gray-200">
                  <h3 className="text-sm font-medium text-gray-500 mb-3">Prescription Details</h3>
                  <div className="prose prose-sm max-w-none">
                    <pre className="whitespace-pre-wrap font-sans text-gray-800 leading-relaxed">
                      {prescription.snippet}
                    </pre>
                  </div>
                </div>

                {/* Source Link (if available) */}
                {prescription.url && (
                  <div className="pt-4 border-t">
                    <a
                      href={prescription.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 text-blue-600 hover:text-blue-800 hover:underline"
                    >
                      <ExternalLink className="w-4 h-4" />
                      <span>View Original Source</span>
                    </a>
                  </div>
                )}

                {/* Important Notice */}
                <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                  <p className="text-sm text-yellow-800">
                    <strong>Important:</strong> This prescription is for your reference. Please follow your doctor's instructions carefully. 
                    If you have any questions or concerns, contact your healthcare provider immediately.
                  </p>
                </div>

                {/* Action Buttons */}
                <div className="flex gap-3 pt-4">
                  <Button
                    onClick={() => window.print()}
                    variant="outline"
                    className="flex-1"
                  >
                    Print Prescription
                  </Button>
                  <Button
                    onClick={() => {
                      setPrescription(null);
                      setPatientId('');
                    }}
                    variant="secondary"
                    className="flex-1"
                  >
                    Search Another ID
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        )}
      </main>

      {/* Footer */}
      <footer className="bg-white border-t mt-16">
        <div className="container mx-auto px-4 py-6">
          <p className="text-center text-sm text-gray-600">
            Patient Portal | Secure Medical Prescription System
          </p>
        </div>
      </footer>
    </div>
  );
}

export default App;
