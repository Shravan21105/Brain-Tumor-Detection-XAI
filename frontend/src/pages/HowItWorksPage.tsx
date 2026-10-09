import React from 'react';
import { Upload, Brain, Eye, BarChart3, Database, FileText, ArrowRight } from 'lucide-react';

const HowItWorksPage: React.FC = () => {
  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold text-gray-900 dark:text-white mb-4">
            How NeuroXAI Works
          </h1>
          <p className="text-xl text-gray-600 dark:text-gray-300 max-w-3xl mx-auto">
            Explore how a brain MRI moves through preprocessing, VGG16 inference, explainability,
            reliability analysis, database storage, and report generation.
          </p>
        </div>

        {/* Architecture Flow */}
        <div className="card mb-12">
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-6 text-center">
            System Architecture
          </h2>

          <div className="flex flex-col items-center space-y-4">
            {[
              { icon: Upload, label: 'MRI Upload', desc: 'User uploads brain MRI image' },
              { icon: Brain, label: 'VGG16 Inference', desc: 'Deep learning classification' },
              { icon: Eye, label: 'XAI Generation', desc: 'Grad-CAM, SHAP, LIME' },
              { icon: BarChart3, label: 'Reliability Analysis', desc: 'Faithfulness, stability, consistency' },
              { icon: Database, label: 'Database Storage', desc: 'PostgreSQL persistence' },
              { icon: FileText, label: 'PDF Report', desc: 'Research analysis document' },
            ].map((step, index) => (
              <React.Fragment key={index}>
                <div className="flex items-center space-x-4 p-6 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl w-full max-w-2xl hover:shadow-lg transition-shadow">
                  <div className="flex-shrink-0 w-12 h-12 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-lg flex items-center justify-center">
                    <step.icon className="w-6 h-6 text-white" />
                  </div>
                  <div className="flex-grow">
                    <h3 className="font-semibold text-gray-900 dark:text-white">{step.label}</h3>
                    <p className="text-sm text-gray-600 dark:text-gray-400">{step.desc}</p>
                  </div>
                  <span className="text-2xl font-bold text-gray-300 dark:text-gray-700">
                    {index + 1}
                  </span>
                </div>
                {index < 5 && (
                  <ArrowRight className="w-6 h-6 text-gray-400 transform rotate-90" />
                )}
              </React.Fragment>
            ))}
          </div>
        </div>

        {/* Detailed Steps */}
        <div className="space-y-8">
          <div className="card">
            <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-3">1. MRI Upload & Validation</h3>
            <p className="text-gray-600 dark:text-gray-400">
              Users upload brain MRI images through a drag-and-drop interface. The system validates
              file format (JPEG, PNG), dimensions, and file size before proceeding.
            </p>
          </div>

          <div className="card">
            <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-3">2. Image Preprocessing</h3>
            <p className="text-gray-600 dark:text-gray-400">
              Images are resized to 224×224 pixels, converted to RGB format, and normalized to [0, 1] range
              to match the training pipeline exactly.
            </p>
          </div>

          <div className="card">
            <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-3">3. VGG16 Inference</h3>
            <p className="text-gray-600 dark:text-gray-400">
              The trained VGG16 model (93 MB Keras checkpoint) generates class predictions across
              four categories: Glioma, Meningioma, Pituitary Tumor, and No Tumor. The model outputs
              probability distributions and confidence scores.
            </p>
          </div>

          <div className="card">
            <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-3">4. Explainable AI (XAI)</h3>
            <div className="space-y-3 text-gray-600 dark:text-gray-400">
              <p><strong className="text-gray-900 dark:text-white">Grad-CAM:</strong> Gradient-weighted Class Activation Mapping highlights regions that influenced the prediction using gradients from the last convolutional layer.</p>
              <p><strong className="text-gray-900 dark:text-white">Grad-CAM++:</strong> Enhanced version with improved localization using weighted gradient combinations.</p>
              <p><strong className="text-gray-900 dark:text-white">SHAP:</strong> SHapley Additive exPlanations estimates pixel-level feature importance using game theory.</p>
              <p><strong className="text-gray-900 dark:text-white">LIME:</strong> Local Interpretable Model-agnostic Explanations segments the image and perturbs regions to understand local model behavior.</p>
            </div>
          </div>

          <div className="card">
            <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-3">5. Reliability Analysis</h3>
            <div className="space-y-3 text-gray-600 dark:text-gray-400">
              <p><strong className="text-gray-900 dark:text-white">Faithfulness:</strong> Measures how prediction confidence changes when important regions are masked using deletion curves.</p>
              <p><strong className="text-gray-900 dark:text-white">Stability:</strong> Evaluates explanation consistency under small input perturbations using SSIM similarity metrics.</p>
              <p><strong className="text-gray-900 dark:text-white">Consistency:</strong> Compares agreement between different XAI methods using correlation and SSIM.</p>
            </div>
          </div>

          <div className="card">
            <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-3">6. Database Persistence</h3>
            <p className="text-gray-600 dark:text-gray-400">
              Analysis results, class probabilities, XAI visualizations, and reliability metrics are stored
              in PostgreSQL using SQLAlchemy ORM with proper relationships and cascade deletion.
            </p>
          </div>

          <div className="card">
            <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-3">7. PDF Report Generation</h3>
            <p className="text-gray-600 dark:text-gray-400">
              A comprehensive research report is generated using ReportLab, including the original MRI,
              prediction results, all XAI visualizations, reliability metrics, and interpretation guidance.
            </p>
          </div>
        </div>

        {/* Technology Stack */}
        <div className="card mt-12">
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-6 text-center">
            Technology Stack
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <h3 className="font-semibold text-gray-900 dark:text-white mb-3">Frontend</h3>
              <ul className="space-y-2 text-gray-600 dark:text-gray-400">
                <li>• React + TypeScript</li>
                <li>• Vite (Build tool)</li>
                <li>• Tailwind CSS (Styling)</li>
                <li>• React Router (Navigation)</li>
                <li>• Axios (HTTP client)</li>
                <li>• Framer Motion (Animations)</li>
              </ul>
            </div>
            <div>
              <h3 className="font-semibold text-gray-900 dark:text-white mb-3">Backend</h3>
              <ul className="space-y-2 text-gray-600 dark:text-gray-400">
                <li>• FastAPI + Python</li>
                <li>• TensorFlow 2.15 + Keras</li>
                <li>• SHAP + LIME</li>
                <li>• PostgreSQL + SQLAlchemy</li>
                <li>• ReportLab (PDF generation)</li>
                <li>• OpenCV + Pillow</li>
              </ul>
            </div>
          </div>
        </div>

        {/* Limitations */}
        <div className="card mt-8 bg-amber-50 dark:bg-amber-950/20 border-amber-200 dark:border-amber-800">
          <h2 className="text-xl font-bold text-amber-900 dark:text-amber-100 mb-3">
            Current Limitations
          </h2>
          <ul className="space-y-2 text-amber-800 dark:text-amber-200">
            <li>• The model supports only its verified four output classes</li>
            <li>• XAI outputs depend on the explanation method used</li>
            <li>• Reliability metrics depend on experimental protocol</li>
            <li>• System is a research prototype, not clinically validated</li>
            <li>• Not intended for medical diagnosis or clinical use</li>
          </ul>
        </div>
      </div>
    </div>
  );
};

export default HowItWorksPage;
