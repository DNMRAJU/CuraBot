import { useState, useEffect, useRef } from 'react';
import { Search, User, Calendar, Activity, MessageSquare, X, Sparkles } from 'lucide-react';
import axios from 'axios';
import { askPatientQuestion } from '@/services/api';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5001/api';

interface Patient {
  patientId: string;
  patientName: string;
  searchQuery: string;
  status: string;
  skyflowId: string;
  createdAt: string;
  extractId?: string;
  researchArticles?: Array<{
    url: string;
    title: string;
    publish_date: string;
    excerpts: string[];
    fetchedAt: string;
  }>;
  medicalData?: {
    symptoms: string;
    diagnoses: string[];
    medications: string[];
    labResults: any;
    vitalSigns: any;
  };
}

interface ChatMessage {
  id: string;
  sender: 'doctor' | 'system';
  message: string;
  timestamp: number;
  cached?: boolean;
}

export function DoctorDashboard() {
  const [patients, setPatients] = useState<Patient[]>([]);
  const [selectedPatient, setSelectedPatient] = useState<Patient | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);
  const [chatOpen, setChatOpen] = useState(false);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [sendingMessage, setSendingMessage] = useState(false);
  const [skyflowData, setSkyflowData] = useState<any>(null);
  const [showingSkyflow, setShowingSkyflow] = useState(false);
  const [loadingSkyflow, setLoadingSkyflow] = useState(false);
  const chatMessagesEndRef = useRef<HTMLDivElement>(null);

  // Fetch all patients
  useEffect(() => {
    fetchPatients();
  }, []);

  // Fetch chat when patient selected
  useEffect(() => {
    if (selectedPatient && chatOpen) {
      fetchChatMessages(selectedPatient.patientId);
    }
  }, [selectedPatient, chatOpen]);

  // Auto-scroll to bottom when messages change
  useEffect(() => {
    chatMessagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages]);

  const fetchPatients = async () => {
    try {
      setLoading(true);
      const response = await axios.get(`${API_URL}/patients`);
      setPatients(response.data.patients || []);
    } catch (error) {
      console.error('Error fetching patients:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchChatMessages = async (patientId: string) => {
    try {
      const response = await axios.get(`${API_URL}/chat/${patientId}/messages`);
      console.log('📨 Fetched messages:', response.data);
      const messages = response.data.messages || [];
      setChatMessages(messages);
      console.log('💬 Chat messages state updated:', messages.length, 'messages');
    } catch (error) {
      console.error('Error fetching chat:', error);
    }
  };

  const sendMessage = async () => {
    if (!newMessage.trim() || !selectedPatient || sendingMessage) return;

    const messageToSend = newMessage;
    setNewMessage('');
    setSendingMessage(true);

    try {
      // Use intelligent chat API with LangCache
      console.log('🤔 Asking question:', messageToSend);
      const result = await askPatientQuestion(selectedPatient.patientId, messageToSend);
      
      console.log('✅ Got answer:', result);
      if (result.cached) {
        console.log(`🎯 Answer from cache (similarity: ${result.similarity})`);
      }
      
      // Fetch updated messages (includes both question and answer)
      await fetchChatMessages(selectedPatient.patientId);
    } catch (error) {
      console.error('Error sending message:', error);
      setNewMessage(messageToSend); // Restore message on error
    } finally {
      setSendingMessage(false);
    }
  };

  const fetchSkyflowData = async () => {
    if (!selectedPatient) return;

    setLoadingSkyflow(true);
    try {
      const response = await axios.get(`${API_URL}/patients/${selectedPatient.patientId}/skyflow`);
      setSkyflowData(response.data.skyflowData);
      setShowingSkyflow(true);
      console.log('🔓 SkyFlow data retrieved:', response.data);
    } catch (error) {
      console.error('Error fetching SkyFlow data:', error);
      alert('Failed to fetch de-identified data');
    } finally {
      setLoadingSkyflow(false);
    }
  };

  const filteredPatients = patients.filter(p =>
    p.patientName.toLowerCase().includes(searchTerm.toLowerCase()) ||
    p.patientId.toLowerCase().includes(searchTerm.toLowerCase()) ||
    p.searchQuery?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="h-full bg-gray-50 flex">
      {/* Patient List Sidebar */}
      <div className="w-96 bg-white border-r border-gray-200 flex flex-col h-full">
        <div className="p-6 border-b border-gray-200">
          <h1 className="text-2xl font-bold text-gray-900 mb-4">Doctor Dashboard</h1>
          
          {/* Search */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
            <input
              type="text"
              placeholder="Search patients..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
        </div>

        {/* Patient List */}
        <div className="flex-1 overflow-y-auto">
          {loading ? (
            <div className="p-6 text-center text-gray-500">Loading patients...</div>
          ) : filteredPatients.length === 0 ? (
            <div className="p-6 text-center text-gray-500">No patients found</div>
          ) : (
            filteredPatients.map((patient) => (
              <div
                key={patient.patientId}
                onClick={() => setSelectedPatient(patient)}
                className={`p-4 border-b border-gray-100 cursor-pointer hover:bg-gray-50 transition-colors ${
                  selectedPatient?.patientId === patient.patientId ? 'bg-blue-50 border-l-4 border-l-blue-500' : ''
                }`}
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                      <User className="w-5 h-5 text-blue-600" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-gray-900">{patient.patientName}</h3>
                      <p className="text-sm text-gray-500">{patient.patientId}</p>
                    </div>
                  </div>
                  <span className={`px-2 py-1 text-xs rounded-full ${
                    patient.status === 'completed' ? 'bg-green-100 text-green-700' :
                    patient.status === 'processing' ? 'bg-yellow-100 text-yellow-700' :
                    'bg-gray-100 text-gray-700'
                  }`}>
                    {patient.status}
                  </span>
                </div>
                <p className="mt-2 text-sm text-gray-600 line-clamp-1">{patient.searchQuery}</p>
                <div className="mt-2 flex items-center text-xs text-gray-400">
                  <Calendar className="w-3 h-3 mr-1" />
                  {new Date(patient.createdAt).toLocaleDateString()}
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col">
        {selectedPatient ? (
          <>
            {/* Patient Header */}
            <div className="bg-white border-b border-gray-200 p-6">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-2xl font-bold text-gray-900">{selectedPatient.patientName}</h2>
                  <p className="text-gray-500">{selectedPatient.patientId}</p>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={fetchSkyflowData}
                    disabled={loadingSkyflow}
                    className="flex items-center space-x-2 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors disabled:opacity-50"
                  >
                    <Activity className="w-5 h-5" />
                    <span>{loadingSkyflow ? 'Loading...' : 'View De-identified Data'}</span>
                  </button>
                  <button
                    onClick={() => setChatOpen(!chatOpen)}
                    className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                  >
                    <MessageSquare className="w-5 h-5" />
                    <span>Case Chat</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Patient Details */}
            <div className="flex-1 overflow-y-auto p-6">
              <div className="grid grid-cols-2 gap-6">
                {/* Search Query */}
                <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
                  <h3 className="text-lg font-semibold text-gray-900 mb-3">Search Query</h3>
                  <p className="text-gray-700">{selectedPatient.searchQuery}</p>
                </div>

                {/* SkyFlow ID */}
                <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
                  <h3 className="text-lg font-semibold text-gray-900 mb-3">SkyFlow ID</h3>
                  <p className="text-sm font-mono text-gray-600">{selectedPatient.skyflowId || 'N/A'}</p>
                </div>

                {/* Symptoms */}
                {selectedPatient.medicalData?.symptoms && (
                      <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
                        <h3 className="text-lg font-semibold text-gray-900 mb-3">Symptoms</h3>
                        <p className="text-gray-700">{selectedPatient.medicalData.symptoms}</p>
                      </div>
                    )}

                {/* Diagnoses */}
                {selectedPatient.medicalData?.diagnoses && selectedPatient.medicalData.diagnoses.length > 0 && (
                  <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
                    <h3 className="text-lg font-semibold text-gray-900 mb-3">Diagnoses</h3>
                    <div className="flex flex-wrap gap-2">
                      {selectedPatient.medicalData.diagnoses.map((diagnosis, idx) => (
                            <span key={idx} className="px-3 py-1 bg-red-100 text-red-700 rounded-full text-sm">
                              {diagnosis}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                {/* Medications */}
                {selectedPatient.medicalData?.medications && selectedPatient.medicalData.medications.length > 0 && (
                      <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
                        <h3 className="text-lg font-semibold text-gray-900 mb-3">Medications</h3>
                        <div className="flex flex-wrap gap-2">
                      {selectedPatient.medicalData.medications.map((med, idx) => (
                            <span key={idx} className="px-3 py-1 bg-green-100 text-green-700 rounded-full text-sm">
                              {med}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                {/* Lab Results */}
                {selectedPatient.medicalData?.labResults && Object.keys(selectedPatient.medicalData.labResults).length > 0 && (
                      <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200 col-span-2">
                        <h3 className="text-lg font-semibold text-gray-900 mb-3">Lab Results</h3>
                        <div className="grid grid-cols-3 gap-4">
                      {Object.entries(selectedPatient.medicalData.labResults).map(([key, value]) => (
                            <div key={key} className="p-3 bg-gray-50 rounded">
                              <p className="text-sm text-gray-500 capitalize">{key.replace(/_/g, ' ')}</p>
                              <p className="text-lg font-semibold text-gray-900">{value as string}</p>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                {/* Vital Signs */}
                {selectedPatient.medicalData?.vitalSigns && Object.keys(selectedPatient.medicalData.vitalSigns).length > 0 && (
                      <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200 col-span-2">
                        <h3 className="text-lg font-semibold text-gray-900 mb-3">Vital Signs</h3>
                        <div className="grid grid-cols-3 gap-4">
                      {Object.entries(selectedPatient.medicalData.vitalSigns).map(([key, value]) => (
                            <div key={key} className="p-3 bg-gray-50 rounded">
                              <p className="text-sm text-gray-500 capitalize">{key.replace(/([A-Z])/g, ' $1').trim()}</p>
                              <p className="text-lg font-semibold text-gray-900">{value as string}</p>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                {/* Research Articles */}
                {selectedPatient.researchArticles && selectedPatient.researchArticles.length > 0 && (
                  <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200 col-span-2">
                    <h3 className="text-lg font-semibold text-gray-900 mb-4">Research Articles</h3>
                    <div className="space-y-4">
                      {selectedPatient.researchArticles.map((article, idx) => (
                        <div key={idx} className="p-4 bg-blue-50 rounded-lg border border-blue-200">
                          <a
                            href={article.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-blue-600 hover:text-blue-800 font-semibold text-base block mb-2"
                          >
                            {article.title}
                          </a>
                          <p className="text-sm text-gray-500 mb-2">
                            Published: {new Date(article.publish_date).toLocaleDateString()}
                          </p>
                          {article.excerpts && article.excerpts.length > 0 && (
                            <div className="text-sm text-gray-700">
                              <p className="line-clamp-3">{article.excerpts[0]}</p>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center text-gray-400">
            <div className="text-center">
              <Activity className="w-16 h-16 mx-auto mb-4 opacity-50" />
              <p className="text-lg">Select a patient to view details</p>
            </div>
          </div>
        )}
      </div>

      {/* SkyFlow Data Modal */}
      {showingSkyflow && skyflowData && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-xl max-w-4xl w-full mx-4 max-h-[90vh] overflow-hidden flex flex-col">
            {/* Modal Header */}
            <div className="p-6 border-b border-gray-200 flex items-center justify-between">
              <h2 className="text-2xl font-bold text-gray-900">De-identified Patient Data (SkyFlow)</h2>
              <button
                onClick={() => setShowingSkyflow(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            {/* Modal Content */}
            <div className="flex-1 overflow-y-auto p-6">
              <div className="space-y-4">
                {skyflowData.fields && Object.entries(skyflowData.fields).map(([key, value]) => (
                  <div key={key} className="bg-gray-50 p-4 rounded-lg">
                    <p className="text-sm font-semibold text-gray-600 uppercase mb-2">
                      {key.replace(/_/g, ' ')}
                    </p>
                    <p className="text-gray-900 whitespace-pre-wrap break-words">
                      {typeof value === 'string' && value.length > 500
                        ? value.substring(0, 500) + '...'
                        : String(value)}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Modal Footer */}
            <div className="p-6 border-t border-gray-200 flex justify-end">
              <button
                onClick={() => setShowingSkyflow(false)}
                className="px-6 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Chat Sidebar */}
      {chatOpen && selectedPatient && (
        <div className="w-96 bg-white border-l border-gray-200 flex flex-col h-screen">
          {/* Chat Header */}
          <div className="p-4 border-b border-gray-200 flex items-center justify-between flex-shrink-0">
            <h3 className="font-semibold text-gray-900">Case Chat</h3>
            <button
              onClick={() => setChatOpen(false)}
              className="text-gray-400 hover:text-gray-600"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Chat Messages */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4 min-h-0">
            {chatMessages.length === 0 ? (
              <p className="text-center text-gray-400 text-sm">No messages yet. Start a conversation!</p>
            ) : (
              <>
                <p className="text-xs text-gray-400 text-center mb-2">
                  {chatMessages.length} message{chatMessages.length !== 1 ? 's' : ''}
                </p>
                {chatMessages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`flex ${msg.sender === 'doctor' ? 'justify-end' : 'justify-start'}`}
                  >
                    <div
                      className={`max-w-[80%] p-3 rounded-lg ${
                        msg.sender === 'doctor'
                          ? 'bg-blue-600 text-white'
                          : 'bg-gray-100 text-gray-900'
                      }`}
                    >
                      <div className="flex items-start gap-2">
                        <p className="text-sm flex-1">{msg.message}</p>
                        {msg.cached && msg.sender === 'system' && (
                          <Sparkles className="w-4 h-4 text-yellow-500 flex-shrink-0" />
                        )}
                      </div>
                      <p className={`text-xs mt-1 ${msg.sender === 'doctor' ? 'text-blue-100' : 'text-gray-500'}`}>
                        {new Date(msg.timestamp).toLocaleTimeString()}
                        {msg.cached && msg.sender === 'system' && (
                          <span className="ml-2 text-yellow-600">⚡ Cached</span>
                        )}
                      </p>
                    </div>
                  </div>
                ))}
                <div ref={chatMessagesEndRef} />
              </>
            )}
          </div>

          {/* Chat Input */}
          <div className="p-4 border-t border-gray-200 flex-shrink-0">
            <div className="flex space-x-2">
              <input
                type="text"
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && sendMessage()}
                placeholder="Type a message..."
                className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
              <button
                onClick={sendMessage}
                disabled={sendingMessage || !newMessage.trim()}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {sendingMessage ? 'Sending...' : 'Send'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
