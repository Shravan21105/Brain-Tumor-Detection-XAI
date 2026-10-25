import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Upload, X, CheckCircle2, AlertCircle, Loader2, Eye,
  TrendingUp, Download, ArrowRight, Brain, FileText, Sparkles, RefreshCw
} from 'lucide-react';
import { motion } from 'framer-motion';
import { analysisService } from '../services/analysisService';
import type { Analysis } from '../types';

const AnalyzePage: React.FC = () => {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);
  const [analysis, setAnalysis] = useState<Analysis | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [xaiLoading, setXaiLoading] = useState(false);
  const [reliabilityLoading, setReliabilityLoading] = useState(false);
  const [reportLoading, setReportLoading] = useState(false);

  const analysisSteps = [
    'Validating Cranial MRI Image',
    'Preprocessing & Normalization (224×224)',
    'Executing VGG16 Forward Pass',
    'Evaluating Softmax Distribution',
    'Saving Record to PostgreSQL'
  ];

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      processSelectedFile(file);
    }
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      processSelectedFile(file);
    }
  };

  const processSelectedFile = (file: File) => {
    if (!['image/jpeg', 'image/png', 'image/jpg'].includes(file.type)) {
      setError('Unsupported file type. Please upload a standard JPEG or PNG brain MRI scan.');
      return;
    }
    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
    setError(null);
    setAnalysis(null);
    setCurrentStep(0);
  };

  const handleAnalyze = async () => {
    if (!selectedFile) return;

    setIsAnalyzing(true);
    setError(null);
    setCurrentStep(0);

    const stepInterval = setInterval(() => {
      setCurrentStep(prev => (prev < analysisSteps.length - 1 ? prev + 1 : prev));
    }, 700);

    try {
      const result = await analysisService.createAnalysis(selectedFile);
      clearInterval(stepInterval);
      setCurrentStep(analysisSteps.length);
      setAnalysis(result);

      if (result.status === 'failed') {
        setError(result.error_message || 'Inference execution failed on server.');
      }
    } catch (err: any) {
      clearInterval(stepInterval);
      setError(err.response?.data?.detail || err.message || 'Analysis processing encountered an error.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleGenerateXAI = async () => {
    if (!analysis) return;
    setXaiLoading(true);
    try {
      const updated = await analysisService.generateXAI(analysis.id);
      setAnalysis(updated);
    } catch (err: any) {
      alert('Failed to generate XAI: ' + (err.response?.data?.detail || err.message));
    } finally {
      setXaiLoading(false);
    }
  };

  const handleGenerateReliability = async () => {
    if (!analysis) return;
    setReliabilityLoading(true);
    try {
      const updated = await analysisService.generateReliability(analysis.id);
      setAnalysis(updated);
    } catch (err: any) {
      alert('Failed to generate reliability analysis: ' + (err.response?.data?.detail || err.message));
    } finally {
      setReliabilityLoading(false);
    }
  };

  const handleGenerateReport = async () => {
    if (!analysis) return;
    setReportLoading(true);
    try {
      await analysisService.generateReport(analysis.id);
      const downloadUrl = analysisService.getReportDownloadUrl(analysis.id);
      window.open(downloadUrl, '_blank');
    } catch (err: any) {
      alert('Failed to generate PDF report: ' + (err.response?.data?.detail || err.message));
    } finally {
      setReportLoading(false);
    }
  };

  const clearSelection = () => {
    setSelectedFile(null);
    setPreviewUrl(null);
    setError(null);
    setAnalysis(null);
    setCurrentStep(0);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Page Header */}
      <div className="space-y-2">
        <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-blue-50 dark:bg-blue-950/60 border border-blue-200/80 dark:border-blue-800/80 text-blue-700 dark:text-blue-300 text-xs font-semibold">
          <Brain className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
          <span>VGG16 Inference Console</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight">
          Scan & Analyse Cranial MRI
        </h1>
        <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400 max-w-3xl">
          Upload a high-resolution brain MRI to trigger deep neural inference, visual attributions (Grad-CAM and Grad-CAM++), and rigorous reliability audits.
        </p>
      </div>

      {/* Upload Dropzone */}
      {!selectedFile && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          className={`relative rounded-3xl border-2 border-dashed transition-all duration-200 cursor-pointer p-12 text-center ${isDragging
              ? 'border-blue-500 bg-blue-50/50 dark:bg-blue-950/30 shadow-lg shadow-blue-500/10'
              : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-[#111827] hover:border-blue-400 dark:hover:border-blue-600 hover:bg-slate-50/50 dark:hover:bg-slate-900/50 shadow-sm'
            }`}
        >
          <div className="max-w-md mx-auto space-y-4">
            <div className="w-16 h-16 mx-auto rounded-2xl bg-gradient-to-br from-blue-500 to-indigo-600 text-white flex items-center justify-center shadow-md shadow-blue-500/20">
              <Upload className="w-8 h-8" />
            </div>

            <div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                Drag & drop your Brain MRI here
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Axial, coronal, or sagittal T1/T2/FLAIR cranial scans supported
              </p>
            </div>

            <div className="pt-2">
              <label className="btn-primary cursor-pointer">
                <span>Browse Files</span>
                <input
                  type="file"
                  accept="image/jpeg,image/jpg,image/png"
                  onChange={handleFileSelect}
                  className="hidden"
                />
              </label>
            </div>

            <div className="flex items-center justify-center space-x-4 text-[11px] text-slate-400 dark:text-slate-500 pt-2 border-t border-slate-100 dark:border-slate-800">
              <span>JPEG, PNG formats</span>
              <span>•</span>
              <span>Max size 15 MB</span>
              <span>•</span>
              <span>Auto 224×224 rescaling</span>
            </div>
          </div>
        </motion.div>
      )}

      {/* Selected File Review Card */}
      {selectedFile && !analysis && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="p-6 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-sm space-y-6"
        >
          <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
            <div className="flex items-center space-x-3">
              <div className="p-2 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400">
                <Brain className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">Prepared MRI Scan</h3>
                <p className="text-xs text-slate-500">Ready for VGG16 tensor preprocessing</p>
              </div>
            </div>

            <button
              onClick={clearSelection}
              disabled={isAnalyzing}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
              title="Remove selected file"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
            {/* Image Preview Container */}
            <div className="md:col-span-5 flex justify-center">
              <div className="relative rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-950 max-h-72 aspect-square flex items-center justify-center shadow-inner">
                {previewUrl && (
                  <img
                    src={previewUrl}
                    alt="Selected MRI Scan Preview"
                    className="h-full w-full object-contain"
                  />
                )}
              </div>
            </div>

            {/* Metadata & Launch CTA */}
            <div className="md:col-span-7 space-y-5">
              <div className="grid grid-cols-2 gap-4">
                <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-100 dark:border-slate-800">
                  <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block">File Name</span>
                  <span className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate block mt-0.5" title={selectedFile.name}>
                    {selectedFile.name}
                  </span>
                </div>

                <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-100 dark:border-slate-800">
                  <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block">File Size</span>
                  <span className="text-xs font-bold text-slate-800 dark:text-slate-200 block mt-0.5">
                    {(selectedFile.size / 1024).toFixed(1)} KB
                  </span>
                </div>

                <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-100 dark:border-slate-800">
                  <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block">Target Architecture</span>
                  <span className="text-xs font-bold text-blue-600 dark:text-blue-400 block mt-0.5">
                    VGG16 (Sequential)
                  </span>
                </div>

                <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-100 dark:border-slate-800">
                  <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block">Conv Layer</span>
                  <span className="text-xs font-bold text-indigo-600 dark:text-indigo-400 block mt-0.5">
                    block5_conv3 (512 fmaps)
                  </span>
                </div>
              </div>

              <div className="pt-2">
                <button
                  onClick={handleAnalyze}
                  disabled={isAnalyzing}
                  className="btn-primary w-full py-3.5 text-base shadow-md disabled:opacity-50"
                >
                  {isAnalyzing ? (
                    <>
                      <Loader2 className="w-5 h-5 animate-spin" />
                      <span>Executing Neural Analysis...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-5 h-5" />
                      <span>Run VGG16 Classification</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </motion.div>
      )}

      {/* Inference Progress Tracker */}
      {isAnalyzing && (
        <motion.div
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          className="p-6 rounded-2xl bg-white dark:bg-[#111827] border border-blue-200/80 dark:border-blue-900/60 shadow-lg shadow-blue-500/5 space-y-5"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center space-x-2">
              <Loader2 className="w-5 h-5 text-blue-600 animate-spin" />
              <span>Inference Pipeline Executing</span>
            </h3>
            <span className="text-xs font-bold text-blue-600 dark:text-blue-400">
              Step {Math.min(currentStep + 1, analysisSteps.length)} of {analysisSteps.length}
            </span>
          </div>

          <div className="space-y-3">
            {analysisSteps.map((step, idx) => {
              const isPast = idx < currentStep;
              const isCurrent = idx === currentStep;
              return (
                <div key={step} className="flex items-center space-x-3 text-xs sm:text-sm">
                  {isPast ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                  ) : isCurrent ? (
                    <Loader2 className="w-4 h-4 text-blue-600 animate-spin shrink-0" />
                  ) : (
                    <div className="w-4 h-4 rounded-full border border-slate-300 dark:border-slate-700 shrink-0" />
                  )}
                  <span className={isPast ? 'text-slate-500 line-through' : isCurrent ? 'font-bold text-blue-600 dark:text-blue-400' : 'text-slate-400'}>
                    {step}
                  </span>
                </div>
              );
            })}
          </div>

          <div className="h-2 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 transition-all duration-300"
              style={{ width: `${((currentStep + 1) / analysisSteps.length) * 100}%` }}
            />
          </div>
        </motion.div>
      )}

      {/* Error Alert Display */}
      {error && (
        <div className="p-5 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 flex items-start space-x-3">
          <AlertCircle className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
          <div className="space-y-2 flex-grow">
            <h4 className="text-sm font-bold text-rose-900 dark:text-rose-200">Analysis Error</h4>
            <p className="text-xs text-rose-700 dark:text-rose-300 leading-relaxed">{error}</p>
            <button onClick={clearSelection} className="btn-secondary text-xs py-1.5 px-3">
              Reset & Try Again
            </button>
          </div>
        </div>
      )}

      {/* Analysis Results */}
      {analysis && analysis.status === 'completed' && (
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-8"
        >
          {/* Main Prediction Card */}
          <div className="p-6 sm:p-8 rounded-3xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-md space-y-6">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center pb-5 border-b border-slate-100 dark:border-slate-800 gap-2">
              <div>
                <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Classification Outcome</span>
                <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white mt-1">
                  VGG16 Prediction Results
                </h2>
              </div>
              <span className="text-xs font-mono px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                ID: {analysis.id.slice(0, 8)}
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
              {/* Primary Class Spotlight */}
              <div className="md:col-span-5 p-6 rounded-2xl bg-gradient-to-br from-blue-50/70 to-indigo-50/70 dark:from-blue-950/30 dark:to-indigo-950/30 border border-blue-200/80 dark:border-blue-900/60 space-y-4">
                <span className="text-xs font-bold uppercase tracking-wider text-blue-700 dark:text-blue-300">
                  Predicted Classification
                </span>

                <h3 className="text-3xl font-black capitalize bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 bg-clip-text text-transparent">
                  {analysis.predicted_class?.replace('notumor', 'No Tumor')}
                </h3>

                <div className="space-y-1">
                  <div className="flex justify-between text-xs font-semibold">
                    <span className="text-slate-500">Confidence Score</span>
                    <span className="text-slate-900 dark:text-white font-mono text-sm">
                      {(analysis.confidence! * 100).toFixed(2)}%
                    </span>
                  </div>
                  <div className="h-2.5 w-full bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-blue-600 to-indigo-600 rounded-full"
                      style={{ width: `${analysis.confidence! * 100}%` }}
                    />
                  </div>
                </div>

                <p className="text-[11px] text-slate-500 dark:text-slate-400 italic">
                  Note: Softmax output probabilities are uncalibrated and reflect relative categorical ranking.
                </p>
              </div>

              {/* 4-Class Probability Breakdown */}
              <div className="md:col-span-7 space-y-3.5">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 block mb-2">
                  Complete Softmax Class Distribution
                </span>

                {analysis.probabilities.map((prob) => {
                  const isTop = prob.class_name === analysis.predicted_class;
                  return (
                    <div key={prob.class_name} className="space-y-1">
                      <div className="flex justify-between text-xs font-medium">
                        <span className={`capitalize ${isTop ? 'font-bold text-blue-600 dark:text-blue-400' : 'text-slate-700 dark:text-slate-300'}`}>
                          {prob.class_name.replace('notumor', 'No Tumor')}
                        </span>
                        <span className={`font-mono ${isTop ? 'font-bold text-blue-600 dark:text-blue-400' : 'text-slate-600 dark:text-slate-400'}`}>
                          {(prob.probability * 100).toFixed(2)}%
                        </span>
                      </div>
                      <div className="h-2 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${isTop
                              ? 'bg-gradient-to-r from-blue-600 to-indigo-600'
                              : 'bg-slate-300 dark:bg-slate-700'
                            }`}
                          style={{ width: `${prob.probability * 100}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Quick Actions Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {/* Generate / View XAI */}
            <div className="p-5 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col justify-between space-y-4">
              <div className="space-y-2">
                <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center">
                  <Eye className="w-5 h-5" />
                </div>
                <h4 className="text-base font-bold text-slate-900 dark:text-white">Explainability (XAI)</h4>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Compute Grad-CAM and Grad-CAM++ attribution heatmaps for block5_conv3.
                </p>
              </div>

              <div className="pt-2 flex flex-col gap-2">
                {analysis.xai_results.length > 0 ? (
                  <Link
                    to={`/analysis/${analysis.id}/xai`}
                    className="btn-primary w-full text-xs justify-center"
                  >
                    <span>Open XAI Dashboard</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                ) : (
                  <button
                    onClick={handleGenerateXAI}
                    disabled={xaiLoading}
                    className="btn-primary w-full text-xs justify-center disabled:opacity-50"
                  >
                    {xaiLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                    <span>{xaiLoading ? 'Computing Explanations...' : 'Generate 2 XAI Heatmaps'}</span>
                  </button>
                )}
              </div>
            </div>

            {/* Generate / View Reliability */}
            <div className="p-5 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col justify-between space-y-4">
              <div className="space-y-2">
                <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                  <TrendingUp className="w-5 h-5" />
                </div>
                <h4 className="text-base font-bold text-slate-900 dark:text-white">Reliability & Audits</h4>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Evaluate Faithfulness deletion AUC, Gaussian perturbation stability, and 5 shortcut tests.
                </p>
              </div>

              <div className="pt-2 flex flex-col gap-2">
                {analysis.reliability_results.length > 0 ? (
                  <Link
                    to={`/analysis/${analysis.id}/reliability`}
                    className="px-4 py-2.5 rounded-lg text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white inline-flex items-center justify-center space-x-1.5 shadow-xs transition"
                  >
                    <span>Open Reliability Dashboard</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                ) : (
                  <button
                    onClick={handleGenerateReliability}
                    disabled={reliabilityLoading || analysis.xai_results.length === 0}
                    className="btn-secondary w-full text-xs justify-center disabled:opacity-50"
                  >
                    {reliabilityLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
                    <span>{reliabilityLoading ? 'Running Audits...' : 'Run Reliability Suite'}</span>
                  </button>
                )}
              </div>
            </div>

            {/* Research PDF Report */}
            <div className="p-5 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col justify-between space-y-4">
              <div className="space-y-2">
                <div className="w-10 h-10 rounded-xl bg-violet-50 dark:bg-violet-950/60 text-violet-600 dark:text-violet-400 flex items-center justify-center">
                  <FileText className="w-5 h-5" />
                </div>
                <h4 className="text-base font-bold text-slate-900 dark:text-white">Research PDF Report</h4>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Compile complete metrics, heatmaps, and audit findings into an academic PDF document.
                </p>
              </div>

              <div className="pt-2">
                <button
                  onClick={handleGenerateReport}
                  disabled={reportLoading}
                  className="btn-secondary w-full text-xs justify-center disabled:opacity-50"
                >
                  {reportLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
                  <span>{reportLoading ? 'Compiling PDF...' : 'Download Analysis Report'}</span>
                </button>
              </div>
            </div>
          </div>

          {/* Reset Action */}
          <div className="flex justify-center pt-4">
            <button onClick={clearSelection} className="btn-secondary text-xs">
              Analyse Another Brain MRI
            </button>
          </div>
        </motion.div>
      )}
    </div>
  );
};

export default AnalyzePage;
