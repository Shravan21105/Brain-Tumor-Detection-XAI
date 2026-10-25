import React from 'react';
import { Link } from 'react-router-dom';
import { Brain, Shield, Layers, Activity, FileText } from 'lucide-react';

const Footer: React.FC = () => {
  return (
    <footer className="bg-slate-50 dark:bg-[#080c14] border-t border-slate-200/80 dark:border-slate-800/80 mt-auto transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-10">
          {/* Brand & Abstract */}
          <div className="col-span-1 md:col-span-2 space-y-4">
            <div className="flex items-center space-x-3">
              <div className="p-2 rounded-xl bg-gradient-to-br from-blue-600 via-indigo-600 to-violet-600 shadow-sm shadow-blue-500/20">
                <Brain className="w-5 h-5 text-white" />
              </div>
              <span className="text-xl font-extrabold tracking-tight bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 bg-clip-text text-transparent">
                NeuroXAI
              </span>
            </div>
            
            <p className="text-sm text-slate-600 dark:text-slate-400 max-w-md leading-relaxed">
              A comprehensive Explainable AI and Reliability platform for deep learning-based Brain MRI classification, pairing VGG16 with multi-method visual attributions and rigorous shortcut-learning audits.
            </p>

            <div className="inline-flex items-center space-x-2 text-xs font-medium text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 border border-amber-200/60 dark:border-amber-900/50 px-3.5 py-1.5 rounded-lg">
              <Shield className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
              <span>Academic research prototype — not intended for clinical diagnostic decisions.</span>
            </div>
          </div>

          {/* Platform Navigation */}
          <div className="space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-slate-100">
              Platform Workflow
            </h3>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link to="/" className="text-slate-600 dark:text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 transition-colors">
                  Overview & Architecture
                </Link>
              </li>
              <li>
                <Link to="/analyze" className="text-slate-600 dark:text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 transition-colors">
                  Scan & Analyse MRI
                </Link>
              </li>
              <li>
                <Link to="/history" className="text-slate-600 dark:text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 transition-colors">
                  Analysis Archive
                </Link>
              </li>
              <li>
                <Link to="/how-it-works" className="text-slate-600 dark:text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 transition-colors">
                  Methodology & Mathematical Formulas
                </Link>
              </li>
            </ul>
          </div>

          {/* Technical Implementation Stack */}
          <div className="space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-slate-100">
              Explainability Stack
            </h3>
            <div className="space-y-2 text-xs text-slate-600 dark:text-slate-400">
              <div className="flex items-center space-x-2">
                <Layers className="w-3.5 h-3.5 text-blue-500" />
                <span>Grad-CAM & Grad-CAM++ (block5_conv3)</span>
              </div>
              <div className="flex items-center space-x-2">
                <Activity className="w-3.5 h-3.5 text-indigo-500" />
                <span>Dual-Attribution Gradient Localization</span>
              </div>
              <div className="flex items-center space-x-2">
                <FileText className="w-3.5 h-3.5 text-violet-500" />
                <span>Faithfulness & Noise Stability Audits</span>
              </div>
              <div className="flex items-center space-x-2 pt-1 border-t border-slate-200 dark:border-slate-800 text-[11px] text-slate-500">
                <span>FastAPI • PostgreSQL • TensorFlow/Keras VGG16</span>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-12 pt-6 border-t border-slate-200/80 dark:border-slate-800/80 flex flex-col sm:flex-row justify-between items-center gap-4 text-xs text-slate-500 dark:text-slate-400">
          <p>© 2026 NeuroXAI Research Project. Final Year Engineering Thesis.</p>
          <div className="flex items-center space-x-4">
            <span>Built with React 19, TypeScript & Tailwind CSS</span>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
