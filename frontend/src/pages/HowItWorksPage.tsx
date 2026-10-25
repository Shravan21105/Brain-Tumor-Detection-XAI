import React from 'react';
import { Link } from 'react-router-dom';
import { 
  Upload, Brain, Eye, BarChart3, FileText, 
  ArrowRight, Activity, Sparkles 
} from 'lucide-react';

const HowItWorksPage: React.FC = () => {
  const steps = [
    {
      num: '01',
      title: 'MRI Upload & Quality Validation',
      desc: 'Users upload cranial MRI scans via drag-and-drop. The pipeline enforces JPEG/PNG integrity, dimension constraints, and file size limits before tensor conversion.',
      icon: Upload,
      accent: 'from-blue-600 to-indigo-600'
    },
    {
      num: '02',
      title: 'Image Preprocessing & Normalization',
      desc: 'Images are resized to 224×224 pixels, transformed to RGB, and normalized using standard ImageNet mean subtraction to match the VGG16 training distribution.',
      icon: Activity,
      accent: 'from-indigo-600 to-violet-600'
    },
    {
      num: '03',
      title: 'VGG16 Deep Neural Inference',
      desc: 'Feature representations are extracted through 13 convolutional layers (VGG16 blocks 1-5). Global Average Pooling and dense classifier head produce 4-class probabilities.',
      icon: Brain,
      accent: 'from-violet-600 to-purple-600'
    },
    {
      num: '04',
      title: 'Grad-CAM & Grad-CAM++ Explainability',
      desc: 'First-order and higher-order gradient attribution heatmaps are dynamically computed targeting VGG16 layer block5_conv3.',
      icon: Eye,
      accent: 'from-blue-600 to-teal-600'
    },
    {
      num: '05',
      title: 'Reliability & Shortcut-Learning Audits',
      desc: 'Faithfulness deletion/insertion AUC curves, Gaussian noise stability (SSIM), cross-method consistency, and 5 shortcut stress-tests are calculated.',
      icon: BarChart3,
      accent: 'from-emerald-600 to-teal-600'
    },
    {
      num: '06',
      title: 'PostgreSQL Storage & PDF Report Generation',
      desc: 'Full analysis telemetry is persisted in relational tables. A formatted clinical research PDF with visual heatmaps is assembled on demand.',
      icon: FileText,
      accent: 'from-blue-600 to-violet-600'
    }
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-12">
      {/* Page Header */}
      <div className="text-center max-w-3xl mx-auto space-y-3">
        <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-blue-50 dark:bg-blue-950/60 border border-blue-200/80 dark:border-blue-800/80 text-blue-700 dark:text-blue-300 text-xs font-semibold">
          <Sparkles className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
          <span>Scientific Methodology & Architecture</span>
        </div>
        <h1 className="text-3xl sm:text-5xl font-extrabold text-slate-900 dark:text-white tracking-tight">
          How NeuroXAI Operates
        </h1>
        <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400 leading-relaxed">
          Explore the exact data pipeline from raw cranial MRI upload to VGG16 feature extraction, mathematical Explainable AI attributions, and rigorous shortcut audits.
        </p>
      </div>

      {/* Connected Architecture Cards */}
      <div className="space-y-4">
        <h2 className="text-xl font-bold text-slate-900 dark:text-white text-center">
          End-to-End System Pipeline
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 pt-4">
          {steps.map((s, idx) => {
            const Icon = s.icon;
            return (
              <div
                key={s.num}
                className="p-6 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-sm card-hover flex flex-col justify-between space-y-4"
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div className={`p-2.5 rounded-xl bg-gradient-to-br ${s.accent} text-white shadow-xs`}>
                      <Icon className="w-5 h-5" />
                    </div>
                    <span className="font-mono text-2xl font-black text-slate-200 dark:text-slate-800">
                      {s.num}
                    </span>
                  </div>

                  <h3 className="text-base font-bold text-slate-900 dark:text-white">
                    {s.title}
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                    {s.desc}
                  </p>
                </div>

                <div className="pt-2 flex items-center text-[11px] font-semibold text-blue-600 dark:text-blue-400">
                  <span>Stage {idx + 1} of 6</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Deep-Dive Methodology Sections */}
      <div className="space-y-6 pt-4">
        <h2 className="text-xl font-bold text-slate-900 dark:text-white text-center">
          Detailed Mathematical Frameworks
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* XAI Mathematical Formulations */}
          <div className="p-6 sm:p-8 rounded-3xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
            <div className="flex items-center space-x-3 text-blue-600 dark:text-blue-400">
              <Eye className="w-6 h-6" />
              <h3 className="text-base font-bold text-slate-900 dark:text-white">Explainability Formulations</h3>
            </div>

            <div className="space-y-3 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-100 dark:border-slate-800">
                <h4 className="font-bold text-slate-900 dark:text-white mb-1">Grad-CAM (Selvaraju et al.)</h4>
                <p>Global average pooled gradients weight the final convolutional activation maps: α_k^c = (1/Z) Σ_i Σ_j (∂Y^c / ∂A_ij^k), followed by positive ReLU thresholding.</p>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-100 dark:border-slate-800">
                <h4 className="font-bold text-slate-900 dark:text-white mb-1">Grad-CAM++ (Chattopadhyay et al.)</h4>
                <p>Computes 2nd and 3rd order gradient derivatives using nested GradientTapes for pixel-wise weighting coefficients, achieving superior multi-instance localization.</p>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-100 dark:border-slate-800">
                <h4 className="font-bold text-slate-900 dark:text-white mb-1">Receptive Field & Spatial Interpolation</h4>
                <p>The 14×14 convolutional activation maps from block5_conv3 are bilinearly upsampled to 224×224, aligning neural feature activations with original cranial MRI anatomy.</p>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-100 dark:border-slate-800">
                <h4 className="font-bold text-slate-900 dark:text-white mb-1">Inter-Method Attribution Consistency</h4>
                <p>Calculates Pearson correlation, Structural Similarity (SSIM), and top-20% salient IoU between Grad-CAM and Grad-CAM++ to quantify gradient convergence across orders.</p>
              </div>
            </div>
          </div>

          {/* Reliability & Audit Framework */}
          <div className="p-6 sm:p-8 rounded-3xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
            <div className="flex items-center space-x-3 text-emerald-600 dark:text-emerald-400">
              <BarChart3 className="w-6 h-6" />
              <h3 className="text-base font-bold text-slate-900 dark:text-white">Reliability & Audit Metrics</h3>
            </div>

            <div className="space-y-3 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-100 dark:border-slate-800">
                <h4 className="font-bold text-slate-900 dark:text-white mb-1">Faithfulness (Deletion/Insertion AUC)</h4>
                <p>Progressively removes top-salient pixels and computes confidence decline trajectory. A faithful explanation exhibits sharp initial confidence collapse (low deletion AUC).</p>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-100 dark:border-slate-800">
                <h4 className="font-bold text-slate-900 dark:text-white mb-1">Perturbation Stability</h4>
                <p>Tests explanation structural resilience under 5 trials of imperceptible Gaussian noise (σ=0.05) using Structural Similarity (SSIM) and Pearson correlation.</p>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-100 dark:border-slate-800">
                <h4 className="font-bold text-slate-900 dark:text-white mb-1">Inter-Method Consistency</h4>
                <p>Evaluates cross-method spatial alignment and top-20% salient Intersection-over-Union (IoU) between gradient, game-theoretic, and perturbation methods.</p>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-100 dark:border-slate-800">
                <h4 className="font-bold text-slate-900 dark:text-white mb-1">Shortcut-Learning Audits</h4>
                <p>5 synthetic stress tests (10% border mask, background cleansing, padding shifts, intensity shift, synthetic watermark) test if the network exploits spurious cues.</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Action CTA */}
      <div className="text-center pt-4">
        <Link to="/analyze" className="btn-primary py-3 px-6 text-sm inline-flex items-center space-x-2">
          <span>Run Brain MRI Analysis</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    </div>
  );
};

export default HowItWorksPage;
