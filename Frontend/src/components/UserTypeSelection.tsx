import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/Card';
import { Button } from './ui/Button';
import { UserPlus, Users } from 'lucide-react';

interface UserTypeSelectionProps {
  onSelectType: (type: 'existing' | 'new') => void;
}

export const UserTypeSelection = ({ onSelectType }: UserTypeSelectionProps) => {
  return (
    <div className="w-full max-w-4xl mx-auto">
      <Card>
        <CardHeader>
          <CardTitle>Patient Registration</CardTitle>
          <CardDescription>
            Select whether you are registering a new patient or uploading results for an existing patient
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Existing User */}
            <button
              onClick={() => onSelectType('existing')}
              className="group relative p-8 border-2 border-gray-200 rounded-lg hover:border-blue-500 hover:shadow-lg transition-all bg-white"
            >
              <div className="flex flex-col items-center text-center space-y-4">
                <div className="p-4 bg-blue-100 rounded-full group-hover:bg-blue-500 transition-colors">
                  <Users className="w-12 h-12 text-blue-600 group-hover:text-white transition-colors" />
                </div>
                <div>
                  <h3 className="text-xl font-semibold text-gray-900 mb-2">
                    Existing Patient
                  </h3>
                  <p className="text-sm text-gray-600">
                    Upload test results for a patient already in the system
                  </p>
                </div>
                <div className="mt-4">
                  <Button variant="outline" className="w-full">
                    Select Existing Patient
                  </Button>
                </div>
              </div>
            </button>

            {/* New User */}
            <button
              onClick={() => onSelectType('new')}
              className="group relative p-8 border-2 border-gray-200 rounded-lg hover:border-green-500 hover:shadow-lg transition-all bg-white"
            >
              <div className="flex flex-col items-center text-center space-y-4">
                <div className="p-4 bg-green-100 rounded-full group-hover:bg-green-500 transition-colors">
                  <UserPlus className="w-12 h-12 text-green-600 group-hover:text-white transition-colors" />
                </div>
                <div>
                  <h3 className="text-xl font-semibold text-gray-900 mb-2">
                    New Patient
                  </h3>
                  <p className="text-sm text-gray-600">
                    Register a new patient and upload their test results
                  </p>
                </div>
                <div className="mt-4">
                  <Button variant="outline" className="w-full">
                    Register New Patient
                  </Button>
                </div>
              </div>
            </button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
