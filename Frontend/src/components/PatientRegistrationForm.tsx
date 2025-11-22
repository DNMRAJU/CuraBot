import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/Card';
import { Input } from './ui/Input';
import { Label } from './ui/Label';
import { Button } from './ui/Button';
import { PatientData } from '@/types';
import { UserCircle, Mail, Upload, ArrowLeft, CheckCircle2, Edit3 } from 'lucide-react';
import { Textarea } from './ui/Textarea';

interface PatientRegistrationFormProps {
  onSubmit: (data: PatientData, testResults: File[]) => void;
  isLoading: boolean;
  onBack?: () => void;
}

export const PatientRegistrationForm = ({ onSubmit, isLoading, onBack }: PatientRegistrationFormProps) => {
  const [patientName, setPatientName] = useState('');
  const [testResults, setTestResults] = useState<File[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [extractedText, setExtractedText] = useState<string>('');
  const [isExtracting, setIsExtracting] = useState(false);
  const [showReview, setShowReview] = useState(false);
  const [isEditingText, setIsEditingText] = useState(false);
  const [editableText, setEditableText] = useState('');
  const [isEditingInForm, setIsEditingInForm] = useState(false);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const files = Array.from(e.target.files);
      setTestResults(files);
      
      // Extract text from PDFs
      setIsExtracting(true);
      let allText = '';
      
      for (const file of files) {
        if (file.type === 'application/pdf') {
          const text = await extractTextFromPDF(file);
          allText += `\n--- ${file.name} ---\n${text}\n`;
        }
      }
      
      setExtractedText(allText);
      setIsExtracting(false);
    }
  };

  const extractTextFromPDF = async (file: File): Promise<string> => {
    try {
      const pdfjsLib = await import('pdfjs-dist');
      
      // Use jsdelivr CDN for worker (more reliable)
      pdfjsLib.GlobalWorkerOptions.workerSrc = `https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.worker.min.js`;
      
      const arrayBuffer = await file.arrayBuffer();
      const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer });
      const pdf = await loadingTask.promise;
      
      let fullText = `=== ${file.name} ===\n`;
      fullText += `Total Pages: ${pdf.numPages}\n`;
      fullText += `File Size: ${(file.size / 1024).toFixed(2)} KB\n\n`;
      
      // Extract text from each page
      for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
        const page = await pdf.getPage(pageNum);
        const textContent = await page.getTextContent();
        
        // Better text extraction with proper spacing
        let pageText = '';
        let lastY = -1;
        
        textContent.items.forEach((item: any) => {
          // Add line break if Y position changed significantly
          if (lastY !== -1 && Math.abs(item.transform[5] - lastY) > 5) {
            pageText += '\n';
          }
          
          // Add space between words if needed
          if (pageText.length > 0 && !pageText.endsWith(' ') && !pageText.endsWith('\n')) {
            pageText += ' ';
          }
          
          pageText += item.str;
          lastY = item.transform[5];
        });
        
        fullText += `${'='.repeat(60)}\n`;
        fullText += `PAGE ${pageNum} of ${pdf.numPages}\n`;
        fullText += `${'='.repeat(60)}\n\n`;
        fullText += pageText.trim() + '\n\n';
      }
      
      fullText += `${'='.repeat(60)}\n`;
      fullText += `END OF DOCUMENT\n`;
      fullText += `Total characters extracted: ${fullText.length}\n`;
      
      return fullText;
    } catch (error) {
      console.error('Error extracting PDF text:', error);
      // Return file info if extraction fails
      return `PDF: ${file.name} (${(file.size / 1024).toFixed(2)} KB)\n[Text extraction failed - file will be processed by backend]`;
    }
  };

  const handleReview = (e: React.FormEvent) => {
    e.preventDefault();
    setEditableText(extractedText); // Initialize editable text
    setShowReview(true);
  };

  const handleEditText = () => {
    setIsEditingText(true);
  };

  const handleSaveText = () => {
    setExtractedText(editableText);
    setIsEditingText(false);
  };

  const handleCancelEditText = () => {
    setEditableText(extractedText);
    setIsEditingText(false);
  };

  const handleConfirmSubmit = () => {
    // Create minimal patient data with search query and extracted text
    const minimalData: PatientData = {
      firstName: patientName.split(' ')[0] || patientName,
      lastName: patientName.split(' ').slice(1).join(' ') || '',
      dateOfBirth: '',
      gender: '',
      email: '',
      phone: '',
      address: '',
      medicalProblem: searchQuery, // Use search query as medical problem
      symptoms: extractedText, // Store extracted text as symptoms
      duration: '',
      severity: '',
    };
    onSubmit(minimalData, testResults);
  };

  const handleEditAgain = () => {
    setShowReview(false);
  };

  return (
    <div className="w-full max-w-4xl mx-auto space-y-4">
      {onBack && (
        <Button onClick={onBack} variant="ghost">
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to Selection
        </Button>
      )}
      
      <Card className="w-full">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <UserCircle className="w-6 h-6" />
            New Patient Registration
          </CardTitle>
          <CardDescription>
            Enter patient name and upload test results. Postman will extract all medical data from the uploaded files.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {showReview ? (
            // Review Step
            <div className="space-y-6">
              <div className="bg-blue-50 p-4 rounded-lg border-2 border-blue-200">
                <h3 className="text-lg font-semibold text-blue-900 mb-4 flex items-center gap-2">
                  <CheckCircle2 className="w-5 h-5" />
                  Review Before Submission
                </h3>
                <p className="text-sm text-blue-700 mb-4">
                  Please review the extracted information before submitting for processing.
                </p>
              </div>

              <div className="space-y-4">
                {/* Patient Name */}
                <div className="p-4 bg-gray-50 rounded-lg border">
                  <Label className="text-sm font-semibold text-gray-700">Patient Name</Label>
                  <p className="mt-1 text-gray-900">{patientName}</p>
                </div>

                {/* Search Query */}
                <div className="p-4 bg-gray-50 rounded-lg border">
                  <Label className="text-sm font-semibold text-gray-700">Search Query</Label>
                  <p className="mt-1 text-gray-900">{searchQuery}</p>
                </div>

                {/* Uploaded Files */}
                <div className="p-4 bg-gray-50 rounded-lg border">
                  <Label className="text-sm font-semibold text-gray-700">Uploaded Files ({testResults.length})</Label>
                  <ul className="mt-2 space-y-1">
                    {testResults.map((file, idx) => (
                      <li key={idx} className="text-sm text-gray-700 flex items-center gap-2">
                        <span className="w-2 h-2 bg-blue-500 rounded-full"></span>
                        {file.name} ({(file.size / 1024).toFixed(2)} KB)
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Extracted Text */}
                {extractedText && (
                  <div className="p-4 bg-gradient-to-br from-blue-50 to-purple-50 rounded-lg border-2 border-blue-200">
                    <div className="flex items-center justify-between mb-3">
                      <div>
                        <Label className="text-base font-bold text-gray-800">
                          📄 Extracted Text from PDFs
                        </Label>
                        <p className="text-xs text-gray-600 mt-1">
                          {isEditingText ? editableText.length : extractedText.length} characters extracted
                        </p>
                      </div>
                      {!isEditingText && (
                        <Button
                          type="button"
                          onClick={handleEditText}
                          variant="default"
                          size="sm"
                          className="bg-blue-600 hover:bg-blue-700"
                        >
                          <Edit3 className="w-4 h-4 mr-2" />
                          Edit Extracted Text
                        </Button>
                      )}
                    </div>
                    
                    {isEditingText ? (
                      <div className="space-y-3">
                        <div className="bg-yellow-50 p-3 rounded border border-yellow-200">
                          <p className="text-sm text-yellow-800">
                            ✏️ <strong>Edit Mode:</strong> You can correct any OCR errors, add notes, or modify the extracted text before submitting.
                          </p>
                        </div>
                        <Textarea
                          value={editableText}
                          onChange={(e) => setEditableText(e.target.value)}
                          rows={20}
                          className="font-mono text-sm bg-white"
                          placeholder="Edit the extracted text..."
                        />
                        <div className="flex gap-3">
                          <Button
                            type="button"
                            onClick={handleSaveText}
                            size="sm"
                            className="bg-green-600 hover:bg-green-700"
                          >
                            <CheckCircle2 className="w-4 h-4 mr-2" />
                            Save Changes
                          </Button>
                          <Button
                            type="button"
                            onClick={handleCancelEditText}
                            variant="outline"
                            size="sm"
                          >
                            Cancel
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <div>
                        <div className="bg-white p-4 rounded-lg border-2 border-gray-200 shadow-sm">
                          <div className="mb-2 flex items-center justify-between">
                            <span className="text-xs font-semibold text-gray-500 uppercase">Full Extracted Content - All Pages</span>
                            <span className="text-xs text-blue-600 font-medium">👇 Scroll down to see all pages</span>
                          </div>
                          <div className="h-[600px] overflow-y-auto bg-gray-50 p-4 rounded border border-gray-300">
                            <pre className="text-sm text-gray-800 whitespace-pre-wrap font-mono leading-relaxed">
{extractedText}
                            </pre>
                          </div>
                          <div className="mt-2 text-xs text-gray-600 text-center">
                            📄 Showing complete extracted text from all pages
                          </div>
                        </div>
                        <div className="mt-3 bg-blue-50 p-3 rounded border border-blue-200">
                          <p className="text-xs text-blue-700">
                            💡 <strong>Tip:</strong> Click "Edit Extracted Text" above if you need to correct any errors or add additional information.
                          </p>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {!extractedText && (
                  <div className="p-4 bg-yellow-50 rounded-lg border border-yellow-200">
                    <p className="text-sm text-yellow-800">
                      ⚠️ No text was extracted from the uploaded files. The system will process the files directly.
                    </p>
                  </div>
                )}
              </div>

              {/* Action Buttons */}
              <div className="flex gap-3 pt-4">
                <Button
                  type="button"
                  onClick={handleEditAgain}
                  variant="outline"
                  className="flex-1"
                  disabled={isLoading}
                >
                  <ArrowLeft className="w-4 h-4 mr-2" />
                  Edit Information
                </Button>
                <Button
                  type="button"
                  onClick={handleConfirmSubmit}
                  className="flex-1"
                  disabled={isLoading}
                >
                  {isLoading ? (
                    <>Processing...</>
                  ) : (
                    <>
                      <CheckCircle2 className="w-4 h-4 mr-2" />
                      Confirm & Submit
                    </>
                  )}
                </Button>
              </div>
            </div>
          ) : (
            // Form Step
            <form onSubmit={handleReview} className="space-y-6">
            {/* Minimal Patient Information */}
            <div className="space-y-4">
              <h3 className="text-lg font-semibold flex items-center gap-2">
                <UserCircle className="w-5 h-5" />
                Patient Information
              </h3>
              <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="patientName">Patient Name *</Label>
                <Input
                  id="patientName"
                  value={patientName}
                  onChange={(e) => setPatientName(e.target.value)}
                  placeholder="e.g., John Doe"
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="searchQuery">What to Search For *</Label>
                <Input
                  id="searchQuery"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="e.g., High blood pressure treatment, Diabetes management, etc."
                  required
                />
                <p className="text-xs text-gray-500">
                  Describe the condition or symptoms to search for medical recommendations
                </p>
              </div>
            </div>
            </div>

            {/* Test Results Upload - REQUIRED */}
            <div className="space-y-4 pt-6 border-t">
              <h3 className="text-lg font-semibold flex items-center gap-2">
                <Upload className="w-5 h-5 text-blue-600" />
                Upload Test Results *
              </h3>
              <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
                <p className="text-sm text-blue-700 flex items-center gap-2 mb-2">
                  <span className="font-semibold">Important:</span>
                  Upload patient's medical test results. System will extract text from PDFs automatically.
                </p>
                {isExtracting && (
                  <p className="text-xs text-blue-600 animate-pulse">
                    📄 Extracting text from PDFs...
                  </p>
                )}
                {extractedText && !isExtracting && (
                  <div className="mt-3 bg-white p-3 rounded border border-blue-300">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-semibold text-blue-700">
                        ✅ Text Extracted ({isEditingInForm ? editableText.length : extractedText.length} characters)
                      </span>
                      {!isEditingInForm && (
                        <Button
                          type="button"
                          onClick={() => {
                            setEditableText(extractedText);
                            setIsEditingInForm(true);
                          }}
                          variant="outline"
                          size="sm"
                        >
                          <Edit3 className="w-3 h-3 mr-1" />
                          Edit
                        </Button>
                      )}
                    </div>
                    
                    {isEditingInForm ? (
                      <div className="space-y-3">
                        <Textarea
                          value={editableText}
                          onChange={(e) => setEditableText(e.target.value)}
                          rows={12}
                          className="font-mono text-xs bg-white"
                          placeholder="Edit the extracted text..."
                        />
                        <div className="flex gap-2">
                          <Button
                            type="button"
                            onClick={() => {
                              setExtractedText(editableText);
                              setIsEditingInForm(false);
                            }}
                            size="sm"
                            className="bg-green-600 hover:bg-green-700"
                          >
                            <CheckCircle2 className="w-3 h-3 mr-1" />
                            Save Changes
                          </Button>
                          <Button
                            type="button"
                            onClick={() => {
                              setEditableText(extractedText);
                              setIsEditingInForm(false);
                            }}
                            variant="outline"
                            size="sm"
                          >
                            Cancel
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <div>
                        <div className="max-h-48 overflow-y-auto bg-gray-50 p-3 rounded border">
                          <pre className="text-xs text-gray-700 whitespace-pre-wrap font-mono">
{extractedText}
                          </pre>
                        </div>
                        <p className="text-xs text-blue-600 mt-2">
                          💡 Click "Edit" above to modify the extracted text before submitting
                        </p>
                      </div>
                    )}
                  </div>
                )}
              </div>
              <div className="space-y-2">
                <Label htmlFor="testResults">Medical Test Results / Reports *</Label>
                <Input
                  id="testResults"
                  type="file"
                  multiple
                  accept=".pdf,.jpg,.jpeg,.png,.doc,.docx"
                  onChange={handleFileUpload}
                  required
                />
                <p className="text-xs text-gray-500">
                  Accepted formats: PDF, JPG, PNG, DOC, DOCX | Multiple files allowed
                </p>
              </div>

              {testResults.length > 0 && (
                <div className="space-y-2">
                  <Label>Selected Files ({testResults.length})</Label>
                  <div className="bg-gray-50 p-3 rounded border space-y-1">
                    {testResults.map((file, index) => (
                      <div key={index} className="text-sm text-gray-700 flex items-center gap-2">
                        <span className="w-2 h-2 bg-blue-500 rounded-full"></span>
                        {file.name} ({(file.size / 1024).toFixed(2)} KB)
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="flex justify-end pt-4">
              <Button 
                type="submit" 
                disabled={isLoading || testResults.length === 0} 
                size="lg"
                className="w-full md:w-auto"
              >
                {isLoading ? 'Processing...' : 'Review & Submit'}
              </Button>
            </div>
          </form>
          )}
        </CardContent>
      </Card>
    </div>
  );
};
