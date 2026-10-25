import React from 'react';
import { Link } from 'react-router-dom';
import { 
  Brain, Shield, Eye, Layers, ArrowRight, Activity, 
  Sparkles, CheckCircle2, FileText, TrendingUp 
} from 'lucide-react';
import { motion, type Variants } from 'framer-motion';

const LandingPage: React.FC = () => {
  const containerVariants: Variants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: { staggerChildren: 0.1, delayChildren: 0.1 },
    },
  };

  const itemVariants: Variants = {
    hidden: { opacity: 0, y: 15 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.4, ease: 'easeOut' } },
  };

  const workflowSteps = [
    { step: '01', title: 'MRI Upload & Quality Check', desc: 'Accepts JPEG/PNG cranial MRIs with dimension & format validation.', icon: Brain },
    { step: '02', title: 'Standard Preprocessing', desc: 'Resized to 224×224, RGB conversion, and ImageNet normalization.', icon: Activity },
    { step: '03', title: 'VGG16 Neural Inference', desc: 'Deep feature extraction through 13 conv layers + classifier head.', icon: Layers },
    { step: '04', title: 'Dual-Method Explainability', desc: 'Grad-CAM and Grad-CAM++ convolutional attribution heatmaps.', icon: Eye },
    { step: '05', title: 'Reliability & Shortcut Audits', desc: 'Faithfulness AUC curves, noise stability, and 5 shortcut stress tests.', icon: TrendingUp },
    { step: '06', title: 'PostgreSQL Archive & Report', desc: 'Full metric persistence and downloadable clinical research PDF.', icon: FileText },
  ];

  const tumorClasses = [
    { name: 'Glioma', tag: 'Intra-axial glial tumor', color: 'from-blue-600 to-indigo-600', border: 'border-blue-200 dark:border-blue-900/50' },
    { name: 'Meningioma', tag: 'Extra-axial meningeal tumor', color: 'from-indigo-600 to-violet-600', border: 'border-indigo-200 dark:border-indigo-900/50' },
    { name: 'Pituitary', tag: 'Sellar region adenoma', color: 'from-violet-600 to-purple-600', border: 'border-violet-200 dark:border-violet-900/50' },
    { name: 'No Tumor', tag: 'Normal healthy parenchyma', color: 'from-emerald-600 to-teal-600', border: 'border-emerald-200 dark:border-emerald-900/50' },
  ];

  return (
    <div className="w-full space-y-20 pb-16 overflow-hidden">
      {/* ============================================================
          HERO SECTION
          ============================================================ */}
      <section className="relative pt-12 pb-20 md:pt-20 md:pb-28">
        {/* Ambient Gradient Background Glow */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[700px] h-[400px] bg-gradient-to-tr from-blue-500/15 via-indigo-500/15 to-violet-500/15 dark:from-blue-500/20 dark:via-indigo-500/20 dark:to-violet-500/20 blur-3xl pointer-events-none rounded-full" />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative">
          <motion.div 
            className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-8 items-center"
            initial="hidden"
            animate="visible"
            variants={containerVariants}
          >
            {/* Left Headline & Action Block */}
            <motion.div className="lg:col-span-7 space-y-6" variants={itemVariants}>
              <div className="inline-flex items-center space-x-2 px-3.5 py-1.5 rounded-full bg-blue-50 dark:bg-blue-950/60 border border-blue-200/80 dark:border-blue-800/80 text-blue-700 dark:text-blue-300 text-xs font-semibold tracking-wide shadow-xs">
                <Sparkles className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                <span>VGG16 Deep Learning & Explainable AI Research</span>
              </div>

              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-[1.12]">
                <span className="block text-slate-900 dark:text-white">Brain MRI Analysis,</span>
                <span className="block bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 bg-clip-text text-transparent">
                  Made Explainable & Audited.
                </span>
              </h1>

              <p className="text-lg text-slate-600 dark:text-slate-300 max-w-2xl leading-relaxed">
                NeuroXAI bridges the gap between deep learning classification and clinical interpretability. Detect cranial tumors using VGG16 and understand model reasoning through authentic visual explanations, faithfulness metrics, and shortcut audits.
              </p>

              {/* Action Buttons */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4 pt-2">
                <Link to="/analyze" className="btn-primary py-3.5 px-6 text-base group">
                  <span>Scan & Analyse Brain MRI</span>
                  <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                </Link>

                <Link to="/how-it-works" className="btn-secondary py-3.5 px-6 text-base">
                  Explore Architecture
                </Link>
              </div>

              {/* Research Protocol Notice */}
              <div className="flex items-center space-x-2.5 pt-2 text-xs text-amber-700 dark:text-amber-400">
                <Shield className="w-4 h-4 shrink-0 text-amber-600" />
                <span>Academic research prototype — all metrics computed dynamically without synthetic scores.</span>
              </div>
            </motion.div>

            {/* Right Visual Prototype Card */}
            <motion.div className="lg:col-span-5 relative" variants={itemVariants}>
              <div className="relative mx-auto max-w-md bg-white dark:bg-[#111827] rounded-2xl shadow-xl shadow-slate-200/50 dark:shadow-black/60 border border-slate-200 dark:border-slate-800 p-6 space-y-5">
                {/* Visual Header */}
                <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800/80">
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 flex items-center justify-center text-white shadow-xs">
                      <Brain className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-slate-900 dark:text-white">Active VGG16 Pipeline</h4>
                      <p className="text-[11px] text-slate-500">TensorFlow 2.16 • block5_conv3</p>
                    </div>
                  </div>
                  <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                    Online
                  </span>
                </div>

                {/* Classification Preview Widget */}
                <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-100 dark:border-slate-800 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">Predicted Diagnosis</span>
                    <span className="text-xs font-bold text-blue-600 dark:text-blue-400 uppercase tracking-wider">Pituitary Tumor</span>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex justify-between text-xs font-medium">
                      <span className="text-slate-500">Softmax Confidence</span>
                      <span className="font-bold text-slate-900 dark:text-white">96.8%</span>
                    </div>
                    <div className="h-2 w-full bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden">
                      <div className="h-full w-[96.8%] bg-gradient-to-r from-blue-600 to-indigo-600 rounded-full" />
                    </div>
                  </div>
                </div>

                {/* Explainability Mini-Grid */}
                <div className="space-y-2">
                  <span className="text-xs font-semibold text-slate-700 dark:text-slate-300 block">
                    Available Attribution Modalities
                  </span>
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div className="p-2.5 rounded-lg bg-blue-50/60 dark:bg-blue-950/30 border border-blue-100 dark:border-blue-900/40 flex items-center space-x-2">
                      <Eye className="w-3.5 h-3.5 text-blue-600" />
                      <span className="font-medium text-slate-800 dark:text-slate-200">Grad-CAM (Primary)</span>
                    </div>
                    <div className="p-2.5 rounded-lg bg-indigo-50/60 dark:bg-indigo-950/30 border border-indigo-100 dark:border-indigo-900/40 flex items-center space-x-2">
                      <Layers className="w-3.5 h-3.5 text-indigo-600" />
                      <span className="font-medium text-slate-800 dark:text-slate-200">Grad-CAM++ (Refined)</span>
                    </div>
                  </div>
                </div>

                {/* Reliability Footer Badge */}
                <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800 text-[11px] text-slate-500">
                  <span className="flex items-center space-x-1">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                    <span>Faithfulness AUC Evaluated</span>
                  </span>
                  <span>5 Perturbation Audits</span>
                </div>
              </div>
            </motion.div>
          </motion.div>
        </div>
      </section>

      {/* ============================================================
          TUMOR CLASSES SECTION
          ============================================================ */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-3xl mx-auto mb-10 space-y-2">
          <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-tight">
            Comprehensive 4-Class Brain MRI Detection
          </h2>
          <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400">
            Trained and calibrated to differentiate the primary intracranial tumor pathologies alongside healthy brain tissue.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {tumorClasses.map((item) => (
            <div
              key={item.name}
              className={`p-5 rounded-2xl bg-white dark:bg-[#111827] border ${item.border} shadow-sm card-hover flex flex-col justify-between`}
            >
              <div className="space-y-3">
                <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${item.color} flex items-center justify-center text-white shadow-xs`}>
                  <Brain className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white">{item.name}</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{item.tag}</p>
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800/80 flex items-center text-[11px] font-semibold text-blue-600 dark:text-blue-400">
                <span>VGG16 Softmax Class</span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ============================================================
          SYSTEM WORKFLOW PIPELINE
          ============================================================ */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="p-8 sm:p-10 rounded-3xl bg-slate-100/60 dark:bg-slate-900/40 border border-slate-200/80 dark:border-slate-800/80 space-y-10">
          <div className="text-center max-w-2xl mx-auto space-y-2">
            <span className="text-xs font-bold uppercase tracking-widest bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
              End-to-End Pipeline
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
              Rigorous Analytical Workflow
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Every MRI scan advances through 6 verifiable stages with full persistence and auditability.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {workflowSteps.map((step) => {
              const Icon = step.icon;
              return (
                <div
                  key={step.step}
                  className="p-6 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-sm card-hover relative overflow-hidden"
                >
                  <div className="flex items-start justify-between mb-4">
                    <div className="p-2.5 rounded-xl bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 border border-blue-100 dark:border-blue-900/50">
                      <Icon className="w-5 h-5" />
                    </div>
                    <span className="font-mono text-2xl font-black text-slate-200 dark:text-slate-800">
                      {step.step}
                    </span>
                  </div>

                  <h3 className="text-base font-bold text-slate-900 dark:text-white mb-1.5">
                    {step.title}
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                    {step.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ============================================================
          CALL TO ACTION BANNER
          ============================================================ */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="relative rounded-3xl overflow-hidden p-8 sm:p-14 bg-gradient-to-br from-blue-600 via-indigo-600 to-violet-700 text-white shadow-xl shadow-indigo-500/20">
          <div className="max-w-2xl space-y-4 relative z-10">
            <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
              Ready to Inspect Brain MRI Explanations?
            </h2>
            <p className="text-sm sm:text-base text-blue-100 leading-relaxed">
              Upload an MRI scan to generate authentic Grad-CAM and Grad-CAM++ heatmaps, complete with faithfulness curves and shortcut audits.
            </p>
            <div className="pt-2 flex flex-wrap gap-4">
              <Link
                to="/analyze"
                className="px-6 py-3.5 rounded-xl font-bold text-sm bg-white text-blue-700 hover:bg-blue-50 shadow-md transition-all inline-flex items-center space-x-2"
              >
                <span>Launch Analysis Console</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/history"
                className="px-6 py-3.5 rounded-xl font-semibold text-sm bg-blue-700/60 hover:bg-blue-700 text-white border border-white/20 transition-all inline-flex items-center space-x-2"
              >
                <span>View Stored History</span>
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

export default LandingPage;
