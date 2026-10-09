import React from 'react';
import { Link } from 'react-router-dom';
import { Brain, Shield } from 'lucide-react';

const Footer: React.FC = () => {
  return (
    <footer className="bg-gray-50 dark:bg-gray-900 border-t border-gray-200 dark:border-gray-800 mt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          {/* Logo & Description */}
          <div className="col-span-1 md:col-span-2">
            <div className="flex items-center space-x-2">
              <div className="p-2 bg-gradient-to-br from-blue-600 to-indigo-600 rounded-lg">
                <Brain className="w-5 h-5 text-white" />
              </div>
              <span className="text-lg font-bold bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
                NeuroXAI
              </span>
            </div>
            <p className="mt-4 text-sm text-gray-600 dark:text-gray-400 max-w-md">
              A research-oriented platform for brain MRI classification using VGG16 with comprehensive Explainable AI visualizations and reliability metrics.
            </p>
            <div className="mt-4 flex items-center space-x-2 text-xs text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/50 px-3 py-1.5 rounded-lg w-fit">
              <Shield className="w-4 h-4" />
              <span>Research prototype — not intended for clinical diagnosis</span>
            </div>
          </div>

          {/* Quick Links */}
          <div>
            <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100 uppercase tracking-wider">
              Quick Links
            </h3>
            <ul className="mt-4 space-y-2">
              <li>
                <Link to="/" className="text-sm text-gray-600 dark:text-gray-400 hover:text-blue-600 dark:hover:text-blue-400">
                  Home
                </Link>
              </li>
              <li>
                <Link to="/analyze" className="text-sm text-gray-600 dark:text-gray-400 hover:text-blue-600 dark:hover:text-blue-400">
                  Scan & Analyse MRI
                </Link>
              </li>
              <li>
                <Link to="/history" className="text-sm text-gray-600 dark:text-gray-400 hover:text-blue-600 dark:hover:text-blue-400">
                  Analysis History
                </Link>
              </li>
              <li>
                <Link to="/how-it-works" className="text-sm text-gray-600 dark:text-gray-400 hover:text-blue-600 dark:hover:text-blue-400">
                  How It Works
                </Link>
              </li>
            </ul>
          </div>

          {/* Technical Info */}
          <div>
            <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100 uppercase tracking-wider">
              Technology Stack
            </h3>
            <ul className="mt-4 space-y-2 text-sm text-gray-600 dark:text-gray-400">
              <li>Model: VGG16 (Keras)</li>
              <li>XAI: Grad-CAM, Grad-CAM++, SHAP, LIME</li>
              <li>Backend: FastAPI + Python</li>
              <li>Frontend: React + TypeScript + Vite</li>
              <li>Database: PostgreSQL</li>
            </ul>
          </div>
        </div>

        <div className="mt-8 pt-8 border-t border-gray-200 dark:border-gray-800 flex flex-col md:flex-row justify-between items-center text-xs text-gray-500 dark:text-gray-400">
          <p>© 2026 NeuroXAI. Final Year Engineering Research Project.</p>
          <p className="mt-2 md:mt-0 flex items-center">
            Built with deep learning and explainable AI
          </p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
