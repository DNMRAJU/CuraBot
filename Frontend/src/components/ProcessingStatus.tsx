import { ProcessingStatus as ProcessingStatusType } from '@/types';
import { Card, CardContent, CardHeader, CardTitle } from './ui/Card';
import { Loader2, CheckCircle2, AlertCircle, Database, Search, Shield } from 'lucide-react';

interface ProcessingStatusProps {
  status: ProcessingStatusType;
  onReset?: () => void;
}

export const ProcessingStatus = ({ status, onReset }: ProcessingStatusProps) => {
  const getIcon = () => {
    switch (status.stage) {
      case 'masking':
        return <Shield className="w-5 h-5 animate-pulse text-blue-500" />;
      case 'querying':
        return <Search className="w-5 h-5 animate-pulse text-purple-500" />;
      case 'scraping':
        return <Database className="w-5 h-5 animate-pulse text-orange-500" />;
      case 'completed':
        return <CheckCircle2 className="w-5 h-5 text-green-500" />;
      case 'error':
        return <AlertCircle className="w-5 h-5 text-red-500" />;
      default:
        return <Loader2 className="w-5 h-5 animate-spin text-gray-500" />;
    }
  };

  const getStatusColor = () => {
    switch (status.stage) {
      case 'completed':
        return 'bg-green-100 border-green-300';
      case 'error':
        return 'bg-red-100 border-red-300';
      default:
        return 'bg-blue-50 border-blue-300';
    }
  };

  return (
    <Card className={`w-full max-w-4xl mx-auto ${getStatusColor()}`}>
      <CardHeader>
        <CardTitle className="flex items-center gap-3">
          {getIcon()}
          <span>Processing Status</span>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium">{status.message}</span>
            <span className="text-sm text-muted-foreground">{status.progress}%</span>
          </div>
          
          <div className="w-full bg-gray-200 rounded-full h-2.5">
            <div
              className="bg-blue-600 h-2.5 rounded-full transition-all duration-500"
              style={{ width: `${status.progress}%` }}
            />
          </div>

          <div className="grid grid-cols-4 gap-2 mt-4">
            <div className={`p-3 rounded-lg text-center ${status.stage === 'masking' || status.progress > 25 ? 'bg-blue-100' : 'bg-gray-100'}`}>
              <Shield className="w-5 h-5 mx-auto mb-1" />
              <p className="text-xs font-medium">Masking</p>
            </div>
            <div className={`p-3 rounded-lg text-center ${status.stage === 'querying' || status.progress > 50 ? 'bg-purple-100' : 'bg-gray-100'}`}>
              <Search className="w-5 h-5 mx-auto mb-1" />
              <p className="text-xs font-medium">Querying</p>
            </div>
            <div className={`p-3 rounded-lg text-center ${status.stage === 'scraping' || status.progress > 75 ? 'bg-orange-100' : 'bg-gray-100'}`}>
              <Database className="w-5 h-5 mx-auto mb-1" />
              <p className="text-xs font-medium">Scraping</p>
            </div>
            <div className={`p-3 rounded-lg text-center ${status.stage === 'completed' ? 'bg-green-100' : 'bg-gray-100'}`}>
              <CheckCircle2 className="w-5 h-5 mx-auto mb-1" />
              <p className="text-xs font-medium">Complete</p>
            </div>
          </div>

          {status.stage === 'error' && onReset && (
            <div className="mt-4 flex justify-center">
              <button
                onClick={onReset}
                className="px-6 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
              >
                Try Again
              </button>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
};
