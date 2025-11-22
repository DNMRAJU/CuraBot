import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/Card';
import { Input } from './ui/Input';
import { Label } from './ui/Label';
import { Button } from './ui/Button';
import { Search, Upload, ArrowLeft } from 'lucide-react';

interface ExistingPatientSearchProps {
  onPatientSelected: (patientId: string, testResults: File[]) => void;
  onBack: () => void;
}

export const ExistingPatientSearch = ({ onPatientSelected, onBack }: ExistingPatientSearchProps) => {
  const [patientId, setPatientId] = useState('');
  const [patientName, setPatientName] = useState('');
  const [testResults, setTestResults] = useState<File[]>([]);
  const [searchPerformed, setSearchPerformed] = useState(false);

  const handleSearch = () => {
    // In real implementation, this would search the backend/Redis
    setSearchPerformed(true);
    // Mock: For now, we'll just accept any ID
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      setTestResults(Array.from(e.target.files));
    }
  };

  const handleSubmit = () => {
    if (patientId && testResults.length > 0) {
      onPatientSelected(patientId, testResults);
    }
  };

  return (
    <div className="w-full max-w-4xl mx-auto space-y-6">
      <Button onClick={onBack} variant="ghost" className="mb-4">
        <ArrowLeft className="w-4 h-4 mr-2" />
        Back to Selection
      </Button>

      <Card>
        <CardHeader>
          <CardTitle>Search Existing Patient</CardTitle>
          <CardDescription>
            Enter Patient ID or Name to find existing patient records
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-6">
            {/* Search Section */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="searchPatientId">Patient ID</Label>
                <Input
                  id="searchPatientId"
                  value={patientId}
                  onChange={(e) => setPatientId(e.target.value)}
                  placeholder="e.g., patient_1234567890"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="searchPatientName">Patient Name (Optional)</Label>
                <Input
                  id="searchPatientName"
                  value={patientName}
                  onChange={(e) => setPatientName(e.target.value)}
                  placeholder="e.g., John Doe"
                />
              </div>
            </div>

            <Button onClick={handleSearch} className="w-full" disabled={!patientId}>
              <Search className="w-4 h-4 mr-2" />
              Search Patient
            </Button>

            {/* Patient Found - Show Upload Section */}
            {searchPerformed && patientId && (
              <div className="mt-6 p-4 bg-green-50 border border-green-200 rounded-lg">
                <h3 className="text-lg font-semibold text-green-800 mb-4">
                  Patient Found: {patientId}
                </h3>

                {/* File Upload */}
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="testResults">Upload Test Results</Label>
                    <div className="flex items-center gap-4">
                      <Input
                        id="testResults"
                        type="file"
                        multiple
                        accept=".pdf,.jpg,.jpeg,.png,.doc,.docx"
                        onChange={handleFileUpload}
                        className="flex-1"
                      />
                      <Upload className="w-5 h-5 text-gray-500" />
                    </div>
                    <p className="text-xs text-gray-500">
                      Accepted formats: PDF, JPG, PNG, DOC, DOCX
                    </p>
                  </div>

                  {testResults.length > 0 && (
                    <div className="space-y-2">
                      <Label>Selected Files ({testResults.length})</Label>
                      <div className="bg-white p-3 rounded border space-y-1">
                        {testResults.map((file, index) => (
                          <div key={index} className="text-sm text-gray-700 flex items-center gap-2">
                            <span className="w-2 h-2 bg-blue-500 rounded-full"></span>
                            {file.name} ({(file.size / 1024).toFixed(2)} KB)
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  <Button
                    onClick={handleSubmit}
                    disabled={testResults.length === 0}
                    className="w-full"
                    size="lg"
                  >
                    Upload & Process Test Results
                  </Button>
                </div>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
