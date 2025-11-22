import { useState } from 'react';
import { ScrapedResult, ResultType } from '@/types';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/Card';
import { Tabs, TabsList, TabsTrigger, TabsContent } from './ui/Tabs';
import { ExternalLink, Star, Clock, CheckCircle2, Edit3, Pill, FileText, FlaskConical, Utensils, Sparkles } from 'lucide-react';
import { Button } from './ui/Button';
import { Textarea } from './ui/Textarea';

interface ResultsDisplayProps {
  results: ScrapedResult[];
  onSelectSuggestion: (result: ScrapedResult) => void;
  onManualSuggestion: (customText: string) => void;
  selectedResult?: ScrapedResult | null;
  isManualMode?: boolean;
}

export const ResultsDisplay = ({ results, onSelectSuggestion, selectedResult }: ResultsDisplayProps) => {
  const [activeTab, setActiveTab] = useState<string>('all');
  const [editingResult, setEditingResult] = useState<ScrapedResult | null>(null);
  const [editedSnippet, setEditedSnippet] = useState('');
  const [localResults, setLocalResults] = useState<ScrapedResult[]>(results);

  if (localResults.length === 0) {
    return null;
  }

  const sortedResults = [...localResults].sort((a, b) => b.relevance - a.relevance);

  // Group results by type
  const groupedResults = {
    all: sortedResults,
    prescription: sortedResults.filter(r => r.type === 'prescription'),
    article: sortedResults.filter(r => r.type === 'article'),
    clinical_trial: sortedResults.filter(r => r.type === 'clinical_trial'),
    dietary_plan: sortedResults.filter(r => r.type === 'dietary_plan'),
    custom: sortedResults.filter(r => r.type === 'custom'),
  };

  const handleEdit = (result: ScrapedResult) => {
    setEditingResult(result);
    setEditedSnippet(result.snippet);
  };

  const handleSaveEdit = () => {
    if (editingResult && editedSnippet.trim()) {
      // Update the result in local state
      const updatedResults = localResults.map(r => 
        (r.url === editingResult.url && r.title === editingResult.title)
          ? { ...r, snippet: editedSnippet }
          : r
      );
      setLocalResults(updatedResults);
      
      // Auto-select the edited result
      const updatedResult = { ...editingResult, snippet: editedSnippet };
      onSelectSuggestion(updatedResult);
      
      setEditingResult(null);
      setEditedSnippet('');
    }
  };

  const handleCancelEdit = () => {
    setEditingResult(null);
    setEditedSnippet('');
  };

  const getTypeIcon = (type: ResultType) => {
    switch (type) {
      case 'prescription':
        return <Pill className="w-5 h-5 text-blue-600" />;
      case 'article':
        return <FileText className="w-5 h-5 text-green-600" />;
      case 'clinical_trial':
        return <FlaskConical className="w-5 h-5 text-purple-600" />;
      case 'dietary_plan':
        return <Utensils className="w-5 h-5 text-orange-600" />;
      case 'custom':
        return <Sparkles className="w-5 h-5 text-pink-600" />;
      default:
        return <FileText className="w-5 h-5 text-gray-600" />;
    }
  };

  const getTypeBadge = (type: ResultType) => {
    const badges = {
      prescription: 'bg-blue-100 text-blue-700 border-blue-300',
      article: 'bg-green-100 text-green-700 border-green-300',
      clinical_trial: 'bg-purple-100 text-purple-700 border-purple-300',
      dietary_plan: 'bg-orange-100 text-orange-700 border-orange-300',
      custom: 'bg-pink-100 text-pink-700 border-pink-300',
    };
    const labels = {
      prescription: 'Prescription',
      article: 'Research Article',
      clinical_trial: 'Clinical Trial',
      dietary_plan: 'Dietary Plan',
      custom: 'Custom Plan',
    };
    return (
      <span className={`px-3 py-1 rounded-full text-xs font-semibold border ${badges[type]}`}>
        {labels[type]}
      </span>
    );
  };

  const renderResultCard = (result: ScrapedResult, index: number) => {
    const isSelected = selectedResult?.url === result.url && selectedResult?.title === result.title;
    const isEditing = editingResult?.url === result.url && editingResult?.title === result.title;

    return (
      <div
        key={index}
        className={`p-4 border rounded-lg transition-all ${
          isSelected 
            ? 'border-green-500 bg-green-50 shadow-lg' 
            : 'border-gray-200 bg-white hover:shadow-md'
        }`}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex-1">
            <div className="flex items-center gap-3 mb-3 flex-wrap">
              {getTypeBadge(result.type)}
              <span className="px-2 py-1 text-xs font-medium bg-gray-100 text-gray-700 rounded">
                {result.source}
              </span>
              <div className="flex items-center gap-1 text-yellow-500">
                <Star className="w-4 h-4 fill-current" />
                <span className="text-xs font-medium">
                  {(result.relevance * 100).toFixed(0)}% relevant
                </span>
              </div>
            </div>
            
            <div className="flex items-center gap-2 mb-2">
              {getTypeIcon(result.type)}
              <h3 className="text-lg font-semibold text-gray-900">
                {result.title}
              </h3>
            </div>
            
            {isEditing ? (
              <div className="space-y-3">
                <Textarea
                  value={editedSnippet}
                  onChange={(e) => setEditedSnippet(e.target.value)}
                  rows={10}
                  className="font-mono text-sm"
                />
                <div className="flex gap-2">
                  <Button onClick={handleSaveEdit} size="sm">
                    <CheckCircle2 className="w-4 h-4 mr-1" />
                    Save Changes
                  </Button>
                  <Button onClick={handleCancelEdit} variant="outline" size="sm">
                    Cancel
                  </Button>
                </div>
              </div>
            ) : (
              <div className="text-sm text-gray-700 mb-3 whitespace-pre-wrap bg-gray-50 p-3 rounded border border-gray-200 max-h-48 overflow-y-auto">
                {result.snippet}
              </div>
            )}
            
            <div className="flex items-center gap-4 text-xs text-gray-500">
              <div className="flex items-center gap-1">
                <Clock className="w-3 h-3" />
                <span>{new Date(result.timestamp).toLocaleString()}</span>
              </div>
              {result.url && (
                <a
                  href={result.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-1 hover:text-blue-600"
                >
                  <ExternalLink className="w-3 h-3" />
                  <span>View Source</span>
                </a>
              )}
            </div>
          </div>
          
          <div className="flex flex-col gap-2">
            {/* Only show Edit button for prescriptions, dietary plans, and custom */}
            {!isEditing && (result.type === 'prescription' || result.type === 'dietary_plan' || result.type === 'custom') && (
              <Button
                onClick={() => handleEdit(result)}
                variant="outline"
                size="sm"
                className="whitespace-nowrap"
              >
                <Edit3 className="w-4 h-4 mr-1" />
                Edit
              </Button>
            )}
            
            {/* Show Select button for prescriptions, dietary plans, and custom only */}
            {(result.type === 'prescription' || result.type === 'dietary_plan' || result.type === 'custom') && (
              <Button
                onClick={() => onSelectSuggestion(result)}
                variant={isSelected ? "secondary" : "default"}
                size="sm"
                className="whitespace-nowrap"
              >
                {isSelected ? (
                  <>
                    <CheckCircle2 className="w-4 h-4 mr-1" />
                    Selected
                  </>
                ) : (
                  'Select'
                )}
              </Button>
            )}
            
            {/* For articles and clinical trials, show "View Only" badge */}
            {(result.type === 'article' || result.type === 'clinical_trial') && (
              <div className="px-3 py-2 text-xs font-medium bg-gray-100 text-gray-600 rounded text-center">
                Reference Only
              </div>
            )}
          </div>
        </div>
      </div>
    );
  };

  return (
    <Card className="w-full max-w-6xl mx-auto">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle>Medical Research Results</CardTitle>
            <CardDescription>
              Found {localResults.length} relevant medical resources organized by type. 
              Select prescriptions, dietary plans, or custom treatments to save for patient.
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="mb-4">
            <TabsTrigger value="all" badge={groupedResults.all.length}>
              All Results
            </TabsTrigger>
            <TabsTrigger value="prescription" badge={groupedResults.prescription.length}>
              <Pill className="w-4 h-4 mr-1" />
              Prescriptions
            </TabsTrigger>
            <TabsTrigger value="article" badge={groupedResults.article.length}>
              <FileText className="w-4 h-4 mr-1" />
              Articles
            </TabsTrigger>
            <TabsTrigger value="clinical_trial" badge={groupedResults.clinical_trial.length}>
              <FlaskConical className="w-4 h-4 mr-1" />
              Clinical Trials
            </TabsTrigger>
            <TabsTrigger value="dietary_plan" badge={groupedResults.dietary_plan.length}>
              <Utensils className="w-4 h-4 mr-1" />
              Dietary Plans
            </TabsTrigger>
            <TabsTrigger value="custom" badge={groupedResults.custom.length}>
              <Sparkles className="w-4 h-4 mr-1" />
              Custom
            </TabsTrigger>
          </TabsList>

          {Object.entries(groupedResults).map(([type, typeResults]) => (
            <TabsContent key={type} value={type}>
              <div className="space-y-4">
                {typeResults.map((result, index) => renderResultCard(result, index))}
                {typeResults.length === 0 && (
                  <div className="text-center py-8 text-gray-500">
                    No {type === 'all' ? 'results' : type.replace('_', ' ')} found
                  </div>
                )}
              </div>
            </TabsContent>
          ))}
        </Tabs>
      </CardContent>
    </Card>
  );
};
