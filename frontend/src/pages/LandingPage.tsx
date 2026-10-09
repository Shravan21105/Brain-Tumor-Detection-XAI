import React from 'react';
import { Link } from 'react-router-dom';
import { Brain, Shield, Eye, Layers, ArrowRight } from 'lucide-react';

const LandingPage: React.FC = () => {
  return (
    <div className="w-full">
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-br from-blue-50 via-indigo-50 to-violet-50 dark:from-gray-900 dark:via-indigo-950/20 dark:to-violet-950/20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 lg:py-28">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            {/* Left Content */}
            <div className="space-y-6">
              <div className="inline-flex items-center px-3 py-1 rounded-full bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 text-sm font-medium">
                RESEARCH PROTOTYPE
              </div>

              <h1 className="text-5xl lg:text-6xl font-bold leading-tight">
                <span className="block text-gray-900 dark:text-white">Brain MRI Analysis,</span>
                <span className="block bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 bg-clip-text text-transparent">
                  Made Explainable.
                </span>
              </h1>

              <p className="text-xl text-gray-600 dark:text-gray-300">
                Explore brain MRI classification using deep learning and understand model predictions through visual explanations and reliability analysis.
              </p>

              <div className="flex flex-col sm:flex-row gap-4">
                <Link to="/analyze" className="btn-primary inline-flex items-center justify-center space-x-2">
                  <span>Scan & Analyse MRI</span>
                  <ArrowRight className="w-5 h-5" />
                </Link>
                <Link to="/how-it-works" className="btn-secondary inline-flex items-center justify-center">
                  Explore How It Works
                </Link>
              </div>

              <p className="text-sm text-amber-600 dark:text-amber-400 flex items-center space-x-2">
                <Shield className="w-4 h-4" />
                <span>Research tool — not intended for clinical diagnosis</span>
              </p>
            </div>

            {/* Right Visual */}
            <div className="relative hidden lg:block">
              <div className="relative bg-white dark:bg-gray-900 rounded-2xl shadow-2xl p-6 border border-gray-200 dark:border-gray-800">
                <div className="space-y-4">
                  <div className="flex items-center space-x-3">
                    <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-lg flex items-center justify-center">
                      <Brain className="w-6 h-6 text-white" />
                    </div>
                    <div>
                      <div className="text-sm font-medium text-gray-900 dark:text-white">VGG16 Analysis</div>
                      <div className="text-xs text-gray-500 dark:text-gray-400">Deep Learning Classification</div>
                    </div>
                  </div>

                  <div className="h-40 bg-gradient-to-br from-blue-100 to-indigo-100 dark:from-blue-900/20 dark:to-indigo-900/20 rounded-lg flex items-center justify-center">
                    <Layers className="w-16 h-16 text-blue-600 dark:text-blue-400 opacity-50" />
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-gray-600 dark:text-gray-400">Confidence</span>
                      <span className="font-semibold text-gray-900 dark:text-white">92.4%</span>
                    </div>
                    <div className="h-2 bg-gray-200 dark:bg-gray-800 rounded-full overflow-hidden">
                      <div className="h-full w-[92%] bg-gradient-to-r from-blue-500 to-indigo-600 rounded-full"></div>
                    </div>
                  </div>

                  <div className="text-xs text-gray-500 dark:text-gray-400 italic text-center">
                    Illustration only
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Project Overview */}
      <section className="py-16 bg-white dark:bg-gray-900">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-gray-900 dark:text-white mb-4">
              From Prediction to Understanding
            </h2>
            <p className="text-lg text-gray-600 dark:text-gray-300 max-w-3xl mx-auto">
              Classification alone doesn't reveal why a model made a prediction. NeuroXAI bridges that gap.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="card text-center">
              <div className="w-16 h-16 bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl flex items-center justify-center mx-auto mb-4">
                <Brain className="w-8 h-8 text-white" />
              </div>
              <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
                Classify Brain MRI
              </h3>
              <p className="text-gray-600 dark:text-gray-400">
                VGG16-based deep learning model trained to identify glioma, meningioma, pituitary tumors, and normal scans.
              </p>
            </div>

            <div className="card text-center">
              <div className="w-16 h-16 bg-gradient-to-br from-indigo-500 to-indigo-600 rounded-xl flex items-center justify-center mx-auto mb-4">
                <Eye className="w-8 h-8 text-white" />
              </div>
              <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
                Explain Predictions
              </h3>
              <p className="text-gray-600 dark:text-gray-400">
                Visualize which regions influenced the model's decision using Grad-CAM, SHAP, and LIME.
              </p>
            </div>

            <div className="card text-center">
              <div className="w-16 h-16 bg-gradient-to-br from-violet-500 to-violet-600 rounded-xl flex items-center justify-center mx-auto mb-4">
                <Shield className="w-8 h-8 text-white" />
              </div>
              <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
                Investigate Reliability
              </h3>
              <p className="text-gray-600 dark:text-gray-400">
                Assess explanation faithfulness, stability, and consistency through systematic reliability analysis.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Supported Classes */}
      <section className="py-16 bg-gray-50 dark:bg-gray-950">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-gray-900 dark:text-white mb-4">
              Supported MRI Classes
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              { name: 'Glioma', color: 'blue' },
              { name: 'Meningioma', color: 'indigo' },
              { name: 'Pituitary Tumor', color: 'violet' },
              { name: 'No Tumor', color: 'green' }
            ].map((item) => (
              <div key={item.name} className="card text-center hover:shadow-lg transition-shadow">
                <div className={`w-12 h-12 bg-${item.color}-500 rounded-lg mx-auto mb-3 flex items-center justify-center`}>
                  <Brain className="w-6 h-6 text-white" />
                </div>
                <h3 className="font-semibold text-gray-900 dark:text-white">{item.name}</h3>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* XAI Methods */}
      <section className="py-16 bg-white dark:bg-gray-900">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-gray-900 dark:text-white mb-4">
              Explainable AI Methods
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="card">
              <h3 className="font-semibold text-gray-900 dark:text-white mb-2">Grad-CAM</h3>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Gradient-weighted Class Activation Mapping shows class-specific heatmaps highlighting important regions.
              </p>
            </div>

            <div className="card">
              <h3 className="font-semibold text-gray-900 dark:text-white mb-2">Grad-CAM++</h3>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Improved gradient-based visualization with better localization for multiple instances.
              </p>
            </div>

            <div className="card">
              <h3 className="font-semibold text-gray-900 dark:text-white mb-2">SHAP</h3>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                SHapley Additive exPlanations estimates feature contributions using game theory principles.
              </p>
            </div>

            <div className="card">
              <h3 className="font-semibold text-gray-900 dark:text-white mb-2">LIME</h3>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Local Interpretable Model-agnostic Explanations approximates local model behavior.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="py-20 bg-gradient-to-br from-blue-600 via-indigo-600 to-violet-600">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-4xl font-bold text-white mb-4">
            Ready to Explore an MRI Analysis?
          </h2>
          <p className="text-xl text-blue-100 mb-8">
            Upload a brain MRI image and see the complete pipeline in action.
          </p>
          <Link to="/analyze" className="inline-flex items-center space-x-2 bg-white text-blue-600 px-8 py-4 rounded-lg font-semibold hover:shadow-xl transition-shadow">
            <span>Start Analysis</span>
            <ArrowRight className="w-5 h-5" />
          </Link>
        </div>
      </section>
    </div>
  );
};

export default LandingPage;
