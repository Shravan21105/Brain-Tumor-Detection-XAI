import React, { useEffect, useState } from 'react';
import { useTheme } from '../contexts/ThemeContext';
import { healthService } from '../services/healthService';
import { 
  Sun, Moon, Monitor, Database, Server, 
  CheckCircle2, XCircle, RefreshCw, Sliders, Cpu 
} from 'lucide-react';

const SettingsPage: React.FC = () => {
  const { theme, setTheme, actualTheme } = useTheme();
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

  const themeOptions = [
    {
      id: 'light',
      label: 'Light Mode',
      desc: 'Clean medical contrast with crisp slate typography on light backgrounds',
      icon: Sun,
    },
    {
      id: 'dark',
      label: 'Dark Mode',
      desc: 'Deep navy-slate surfaces optimized for radiology viewing & reduced eye strain',
      icon: Moon,
    },
    {
      id: 'system',
      label: 'System Preference',
      desc: 'Automatically synchronizes with your operating system display scheme',
      icon: Monitor,
    },
  ];

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Header */}
      <div className="space-y-2">
        <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-blue-50 dark:bg-blue-950/60 border border-blue-200/80 dark:border-blue-800/80 text-blue-700 dark:text-blue-300 text-xs font-semibold">
          <Sliders className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
          <span>Application Configuration</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight">
          System Settings & Diagnostics
        </h1>
        <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400">
          Configure interface appearance, verify neural model availability, and inspect persistent database telemetry.
        </p>
      </div>

      {/* Theme Selection Section */}
      <div className="p-6 sm:p-8 rounded-3xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-sm space-y-6">
        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">Appearance & Theme Engine</h2>
          <p className="text-xs text-slate-500 mt-1">
            Global color-scheme token synchronization. Active mode: <strong className="capitalize text-blue-600 dark:text-blue-400">{actualTheme}</strong>
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {themeOptions.map((opt) => {
            const isSelected = theme === opt.id;
            const Icon = opt.icon;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setTheme(opt.id as any)}
                className={`p-5 rounded-2xl border text-left transition-all duration-200 flex flex-col justify-between space-y-4 ${
                  isSelected
                    ? 'border-blue-600 bg-blue-50/50 dark:bg-blue-950/40 shadow-sm ring-2 ring-blue-500/20'
                    : 'border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50 hover:border-slate-300 dark:hover:border-slate-700'
                }`}
              >
                <div className="flex items-center justify-between w-full">
                  <div className={`p-2.5 rounded-xl ${isSelected ? 'bg-blue-600 text-white' : 'bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400'}`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  {isSelected && (
                    <span className="w-2 h-2 rounded-full bg-blue-600 ring-4 ring-blue-500/20" />
                  )}
                </div>

                <div className="space-y-1">
                  <h3 className={`text-sm font-bold ${isSelected ? 'text-blue-900 dark:text-blue-100' : 'text-slate-900 dark:text-white'}`}>
                    {opt.label}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                    {opt.desc}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Real Infrastructure Health Checks */}
      <div className="p-6 sm:p-8 rounded-3xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-sm space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">Active Service Telemetry</h2>
            <p className="text-xs text-slate-500 mt-1">Real-time status check for local APIs, weights, and database</p>
          </div>

          <button
            onClick={checkHealth}
            disabled={loading}
            className="btn-secondary text-xs py-2 px-3 inline-flex items-center space-x-1.5"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Check Telemetry</span>
          </button>
        </div>

        <div className="space-y-3.5">
          {/* Backend API */}
          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800 flex items-center justify-between">
            <div className="flex items-center space-x-3.5">
              <div className="p-2.5 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400">
                <Server className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-slate-900 dark:text-white">FastAPI Backend Service</h4>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {backendHealth ? `${backendHealth.app_name} • v${backendHealth.version}` : 'Connecting to 127.0.0.1:8000...'}
                </p>
              </div>
            </div>

            <div className="flex items-center space-x-2">
              {backendHealth ? (
                <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                  <CheckCircle2 className="w-3.5 h-3.5 mr-1 text-emerald-600" /> Operational
                </span>
              ) : (
                <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300">
                  <XCircle className="w-3.5 h-3.5 mr-1 text-rose-600" /> Offline
                </span>
              )}
            </div>
          </div>

          {/* Model Weights */}
          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800 flex items-center justify-between">
            <div className="flex items-center space-x-3.5">
              <div className="p-2.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400">
                <Cpu className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-slate-900 dark:text-white">VGG16 Neural Checkpoint</h4>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {modelHealth?.is_ready ? `Checkpoint: ${modelHealth.model_name} • Layer: block5_conv3` : 'Model checkpoint loading or uninitialized'}
                </p>
              </div>
            </div>

            <div className="flex items-center space-x-2">
              {modelHealth?.is_ready ? (
                <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                  <CheckCircle2 className="w-3.5 h-3.5 mr-1 text-emerald-600" /> Ready
                </span>
              ) : (
                <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300">
                  <XCircle className="w-3.5 h-3.5 mr-1 text-rose-600" /> Not Loaded
                </span>
              )}
            </div>
          </div>

          {/* Database */}
          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800 flex items-center justify-between">
            <div className="flex items-center space-x-3.5">
              <div className="p-2.5 rounded-xl bg-violet-50 dark:bg-violet-950/60 text-violet-600 dark:text-violet-400">
                <Database className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-slate-900 dark:text-white">PostgreSQL Persistence</h4>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {dbHealth?.connected ? 'Database neuroxai connected on localhost:5432' : 'Database connection unavailable'}
                </p>
              </div>
            </div>

            <div className="flex items-center space-x-2">
              {dbHealth?.connected ? (
                <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                  <CheckCircle2 className="w-3.5 h-3.5 mr-1 text-emerald-600" /> Connected
                </span>
              ) : (
                <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300">
                  <XCircle className="w-3.5 h-3.5 mr-1 text-rose-600" /> Disconnected
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* System Specifications Card */}
      <div className="p-6 sm:p-8 rounded-3xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
        <h2 className="text-lg font-bold text-slate-900 dark:text-white">Platform Specifications</h2>
        <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
          <div className="py-2.5 flex justify-between">
            <span className="text-slate-500">Framework Stack</span>
            <span className="font-semibold text-slate-900 dark:text-white">React 19 + TypeScript + Vite + Tailwind v4</span>
          </div>
          <div className="py-2.5 flex justify-between">
            <span className="text-slate-500">Machine Learning Backend</span>
            <span className="font-semibold text-slate-900 dark:text-white">TensorFlow 2.16 + Keras 3 (VGG16)</span>
          </div>
          <div className="py-2.5 flex justify-between">
            <span className="text-slate-500">Supported Target Classes</span>
            <span className="font-semibold text-slate-900 dark:text-white">Glioma, Meningioma, Pituitary Tumor, No Tumor</span>
          </div>
          <div className="py-2.5 flex justify-between">
            <span className="text-slate-500">Implemented Attribution Methods</span>
            <span className="font-semibold text-slate-900 dark:text-white">Grad-CAM, Grad-CAM++</span>
          </div>
          <div className="py-2.5 flex justify-between">
            <span className="text-slate-500">Reliability Evaluation Engine</span>
            <span className="font-semibold text-slate-900 dark:text-white">Faithfulness AUC, Noise Stability, Consistency, 5 Shortcut Audits</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SettingsPage;
