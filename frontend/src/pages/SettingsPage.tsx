import React, { useEffect, useState } from 'react';
import { useTheme } from '../contexts/ThemeContext';
import { healthService } from '../services/healthService';
import { Sun, Moon, Monitor, Activity, Database, Server, CheckCircle, XCircle, Loader2 } from 'lucide-react';

const SettingsPage: React.FC = () => {
  const { theme, setTheme } = useTheme();
  const [backendHealth, setBackendHealth] = useState<any>(null);
  const [modelHealth, setModelHealth] = useState<any>(null);
  const [dbHealth, setDbHealth] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    checkHealth();
  }, []);

  const checkHealth = async () => {
    setLoading(true);
    try {
      const [backend, model, db] = await Promise.all([
        healthService.checkHealth().catch(() => null),
        healthService.checkModelHealth().catch(() => null),
        healthService.checkDatabaseHealth().catch(() => null),
      ]);
      setBackendHealth(backend);
      setModelHealth(model);
      setDbHealth(db);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950 py-8">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-gray-900 dark:text-white mb-2">Settings</h1>
          <p className="text-lg text-gray-600 dark:text-gray-300">
            Manage appearance and inspect system health.
          </p>
        </div>

        {/* Appearance */}
        <div className="card mb-6">
          <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">Appearance</h2>
          <div className="space-y-4">
            <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Theme</label>
            <div className="flex items-center space-x-3">
              <button
                onClick={() => setTheme('light')}
                className={`flex items-center space-x-2 px-4 py-2 rounded-lg border transition-all ${
                  theme === 'light'
                    ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-300'
                    : 'border-gray-300 dark:border-gray-700 hover:bg-gray-100 dark:hover:bg-gray-800'
                }`}
              >
                <Sun className="w-5 h-5" />
                <span>Light</span>
              </button>
              <button
                onClick={() => setTheme('dark')}
                className={`flex items-center space-x-2 px-4 py-2 rounded-lg border transition-all ${
                  theme === 'dark'
                    ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-300'
                    : 'border-gray-300 dark:border-gray-700 hover:bg-gray-100 dark:hover:bg-gray-800'
                }`}
              >
                <Moon className="w-5 h-5" />
                <span>Dark</span>
              </button>
              <button
                onClick={() => setTheme('system')}
                className={`flex items-center space-x-2 px-4 py-2 rounded-lg border transition-all ${
                  theme === 'system'
                    ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-300'
                    : 'border-gray-300 dark:border-gray-700 hover:bg-gray-100 dark:hover:bg-gray-800'
                }`}
              >
                <Monitor className="w-5 h-5" />
                <span>System</span>
              </button>
            </div>
          </div>
        </div>

        {/* System Status */}
        <div className="card mb-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white">System Status</h2>
            <button onClick={checkHealth} disabled={loading} className="btn-secondary text-sm py-2">
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Refresh'}
            </button>
          </div>

          <div className="space-y-4">
            {/* Backend Status */}
            <div className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-800 rounded-lg">
              <div className="flex items-center space-x-3">
                <Server className="w-6 h-6 text-gray-600 dark:text-gray-400" />
                <div>
                  <h3 className="font-medium text-gray-900 dark:text-white">Backend API</h3>
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    {backendHealth ? `${backendHealth.app_name} v${backendHealth.version}` : 'Checking...'}
                  </p>
                </div>
              </div>
              {backendHealth ? (
                <CheckCircle className="w-6 h-6 text-green-500" />
              ) : (
                <XCircle className="w-6 h-6 text-red-500" />
              )}
            </div>

            {/* Model Status */}
            <div className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-800 rounded-lg">
              <div className="flex items-center space-x-3">
                <Activity className="w-6 h-6 text-gray-600 dark:text-gray-400" />
                <div>
                  <h3 className="font-medium text-gray-900 dark:text-white">VGG16 Model</h3>
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    {modelHealth?.is_ready ? 'Ready for inference' : 'Not ready'}
                  </p>
                </div>
              </div>
              {modelHealth?.is_ready ? (
                <CheckCircle className="w-6 h-6 text-green-500" />
              ) : (
                <XCircle className="w-6 h-6 text-red-500" />
              )}
            </div>

            {/* Database Status */}
            <div className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-800 rounded-lg">
              <div className="flex items-center space-x-3">
                <Database className="w-6 h-6 text-gray-600 dark:text-gray-400" />
                <div>
                  <h3 className="font-medium text-gray-900 dark:text-white">PostgreSQL Database</h3>
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    {dbHealth?.connected ? 'Connected' : 'Disconnected'}
                  </p>
                </div>
              </div>
              {dbHealth?.connected ? (
                <CheckCircle className="w-6 h-6 text-green-500" />
              ) : (
                <XCircle className="w-6 h-6 text-red-500" />
              )}
            </div>
          </div>
        </div>

        {/* Project Info */}
        <div className="card">
          <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">Project Information</h2>
          <div className="space-y-3 text-sm">
            <div className="flex justify-between">
              <span className="text-gray-600 dark:text-gray-400">Application</span>
              <span className="font-medium text-gray-900 dark:text-white">NeuroXAI</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600 dark:text-gray-400">Model</span>
              <span className="font-medium text-gray-900 dark:text-white">VGG16 (TensorFlow/Keras)</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600 dark:text-gray-400">Supported Classes</span>
              <span className="font-medium text-gray-900 dark:text-white">4 (Glioma, Meningioma, Pituitary, No Tumor)</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600 dark:text-gray-400">XAI Methods</span>
              <span className="font-medium text-gray-900 dark:text-white">Grad-CAM, Grad-CAM++, SHAP, LIME</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SettingsPage;
