import React, { useState } from 'react';
import { Upload, X, CheckCircle, AlertCircle, Loader2, Eye, TrendingUp, Download } from 'lucide-react';
import { analysisService } from '../services/analysisService';
import type { Analysis } from '../types';

const AnalyzePage: React.FC = () => {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);
  const [analysis, setAnalysis] = useState<Analysis | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [xaiLoading, setXaiLoading] = useState(false);
  const [reliabilityLoading, setReliabilityLoading] = useState(false);
  const [reportLoading, setReportLoading] = useState(false);

  const analysisSteps = [
    'Uploading MRI',
    'Validating Image',
    'Preprocessing Image',
    'Running VGG16 Prediction',
    'Calculating Class Probabilities',
    'Saving Analysis'
  ];

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedFile(file);
      setPreviewUrl(URL.createObjectURL(file));
      setError(null);
      setAnalysis(null);
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (file) {
      setSelectedFile(file);
      setPreviewUrl(URL.createObjectURL(file));
      setError(null);
      setAnalysis(null);
    }
  };

  const handleAnalyze = async () => {
    if (!selectedFile) return;

    setIsAnalyzing(true);
    setError(null);
    setCurrentStep(0);

    try {
      const progressInterval = setInterval(() => {
        setCurrentStep(prev => {
          if (prev < analysisSteps.length - 1) return prev + 1;
          return prev;
        });
      }, 800);

      const result = await analysisService.createAnalysis(selectedFile);

      clearInterval(progressInterval);
      setCurrentStep(analysisSteps.length);
      setAnalysis(result);

      if (result.status === 'failed') {
        setError(result.error_message || 'Analysis failed');
      }
    } catch (err: any) {
      setError(err.response?.data?.detail || err.message || 'Analysis failed');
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
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-gray-900 dark:text-white mb-2">
            Scan & Analyse Brain MRI
          </h1>
          <p className="text-lg text-gray-600 dark:text-gray-300">
            Upload a brain MRI image to generate a model prediction, visual explanations, and reliability analysis.
          </p>
        </div>

        {/* Upload Section */}
        {!selectedFile && (
          <div
            onDrop={handleDrop}
            onDragOver={(e) => e.preventDefault()}
            className="card border-2 border-dashed border-gray-300 dark:border-gray-700 hover:border-blue-500 dark:hover:border-blue-500 transition-colors cursor-pointer"
          >
            <div className="text-center py-12">
              <Upload className="w-16 h-16 text-gray-400 mx-auto mb-4" />
              <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
                Drop your brain MRI image here
              </h3>
              <p className="text-gray-600 dark:text-gray-400 mb-4">
                or browse files from your device
              </p>
              <label className="btn-primary cursor-pointer inline-block">
                <input
                  type="file"
                  accept="image/jpeg,image/jpg,image/png"
                  onChange={handleFileSelect}
                  className="hidden"
                />
                Browse Files
              </label>
              <p className="text-sm text-gray-500 dark:text-gray-400 mt-4">
                Supported formats: JPEG, PNG
              </p>
            </div>
          </div>
        )}

        {/* Selected File Preview */}
        {selectedFile && !analysis && (
          <div className="card">
            <div className="flex items-start justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Selected MRI</h3>
              <button onClick={clearSelection} className="p-1 hover:bg-gray-100 dark:hover:bg-gray-800 rounded">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                {previewUrl && (
                  <img src={previewUrl} alt="MRI Preview" className="w-full rounded-lg border border-gray-200 dark:border-gray-800" />
                )}
              </div>

              <div className="space-y-4">
                <div>
                  <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Filename</label>
                  <p className="text-gray-900 dark:text-white">{selectedFile.name}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-700 dark:text-gray-300">File Size</label>
                  <p className="text-gray-900 dark:text-white">{(selectedFile.size / 1024).toFixed(2)} KB</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Type</label>
                  <p className="text-gray-900 dark:text-white">{selectedFile.type}</p>
                </div>

                <button
                  onClick={handleAnalyze}
                  disabled={isAnalyzing}
                  className="btn-primary w-full disabled:opacity-50"
                >
                  {isAnalyzing ? (
                    <>
                      <Loader2 className="w-5 h-5 animate-spin mr-2" />
                      Analyzing...
                    </>
                  ) : (
                    'Analyse MRI'
                  )}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Analysis Progress */}
        {isAnalyzing && (
          <div className="card">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-6">Analysis in Progress</h3>
            <div className="space-y-3">
              {analysisSteps.map((step, index) => (
                <div key={index} className="flex items-center space-x-3">
                  {index < currentStep ? (
                    <CheckCircle className="w-5 h-5 text-green-500 flex-shrink-0" />
                  ) : index === currentStep ? (
                    <Loader2 className="w-5 h-5 text-blue-500 animate-spin flex-shrink-0" />
                  ) : (
                    <div className="w-5 h-5 rounded-full border-2 border-gray-300 dark:border-gray-700 flex-shrink-0" />
                  )}
                  <span className={index <= currentStep ? 'text-gray-900 dark:text-white font-medium' : 'text-gray-500 dark:text-gray-400'}>
                    {step}
                  </span>
                </div>
              ))}
            </div>
            <div className="mt-6">
              <div className="h-2 bg-gray-200 dark:bg-gray-800 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-blue-500 to-indigo-600 transition-all duration-500"
                  style={{ width: `${(currentStep / analysisSteps.length) * 100}%` }}
                />
              </div>
            </div>
          </div>
        )}

        {/* Error Display */}
        {error && (
          <div className="card bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800">
            <div className="flex items-start space-x-3">
              <AlertCircle className="w-5 h-5 text-red-600 dark:text-red-400 flex-shrink-0 mt-0.5" />
              <div>
                <h3 className="font-semibold text-red-900 dark:text-red-100 mb-1">Analysis Failed</h3>
                <p className="text-red-700 dark:text-red-300">{error}</p>
                <button onClick={clearSelection} className="btn-secondary mt-4">
                  Try Again
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Analysis Results */}
        {analysis && analysis.status === 'completed' && (
          <div className="space-y-6">
            {/* Prediction Summary */}
            <div className="card bg-gradient-to-br from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20 border-blue-200 dark:border-blue-800">
              <div className="flex items-start justify-between mb-4">
                <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Prediction Results</h2>
                <div className="text-sm text-gray-600 dark:text-gray-400">
                  Analysis ID: {analysis.id.slice(0, 8)}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <div>
                    <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Predicted Class</label>
                    <p className="text-3xl font-bold text-blue-600 dark:text-blue-400 capitalize">
                      {analysis.predicted_class?.replace('notumor', 'No Tumor')}
                    </p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Confidence</label>
                    <p className="text-2xl font-bold text-gray-900 dark:text-white">
                      {(analysis.confidence! * 100).toFixed(2)}%
                    </p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Model</label>
                    <p className="text-gray-900 dark:text-white">{analysis.model_name} - TensorFlow/Keras</p>
                  </div>
                </div>

                <div>
                  <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-3 block">
                    Class Probabilities
                  </label>
                  <div className="space-y-3">
                    {analysis.probabilities.map((prob) => (
                      <div key={prob.class_name}>
                        <div className="flex justify-between text-sm mb-1">
                          <span className="text-gray-700 dark:text-gray-300 capitalize">
                            {prob.class_name.replace('notumor', 'No Tumor')}
                          </span>
                          <span className="font-medium text-gray-900 dark:text-white">
                            {(prob.probability * 100).toFixed(2)}%
                          </span>
                        </div>
                        <div className="h-2 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-gradient-to-r from-blue-500 to-indigo-600 rounded-full"
                            style={{ width: `${prob.probability * 100}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <button
                onClick={handleGenerateXAI}
                disabled={xaiLoading}
                className="card hover:shadow-lg transition-shadow cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <div className="flex items-center space-x-3">
                  {xaiLoading ? (
                    <Loader2 className="w-8 h-8 text-blue-600 animate-spin" />
                  ) : (
                    <Eye className="w-8 h-8 text-blue-600" />
                  )}
                  <div className="text-left">
                    <h3 className="font-semibold text-gray-900 dark:text-white">Generate XAI</h3>
                    <p className="text-sm text-gray-600 dark:text-gray-400">
                      {xaiLoading ? 'Generating...' : 'Grad-CAM, SHAP, LIME'}
                    </p>
                  </div>
                </div>
              </button>

              <button
                onClick={handleGenerateReliability}
                disabled={reliabilityLoading || analysis.xai_results.length === 0}
                className="card hover:shadow-lg transition-shadow cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <div className="flex items-center space-x-3">
                  {reliabilityLoading ? (
                    <Loader2 className="w-8 h-8 text-indigo-600 animate-spin" />
                  ) : (
                    <TrendingUp className="w-8 h-8 text-indigo-600" />
                  )}
                  <div className="text-left">
                    <h3 className="font-semibold text-gray-900 dark:text-white">Reliability Analysis</h3>
                    <p className="text-sm text-gray-600 dark:text-gray-400">
                      {reliabilityLoading ? 'Analyzing...' : 'Faithfulness, Stability'}
                    </p>
                  </div>
                </div>
              </button>

              <button
                onClick={handleGenerateReport}
                disabled={reportLoading}
                className="card hover:shadow-lg transition-shadow cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <div className="flex items-center space-x-3">
                  {reportLoading ? (
                    <Loader2 className="w-8 h-8 text-violet-600 animate-spin" />
                  ) : (
                    <Download className="w-8 h-8 text-violet-600" />
                  )}
                  <div className="text-left">
                    <h3 className="font-semibold text-gray-900 dark:text-white">Research PDF Report</h3>
                    <p className="text-sm text-gray-600 dark:text-gray-400">
                      {reportLoading ? 'Generating PDF...' : 'Download Analysis PDF'}
                    </p>
                  </div>
                </div>
              </button>
            </div>

            {/* XAI Results Display */}
            {analysis.xai_results.length > 0 && (
              <div className="card">
                <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-4">
                  Explainability Analysis Results
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                  {analysis.xai_results.map((xai) => (
                    <div key={xai.id} className="border border-gray-200 dark:border-gray-800 rounded-lg p-4">
                      <h4 className="font-semibold text-gray-900 dark:text-white mb-2 capitalize">
                        {xai.method_name.replace('_', ' ')}
                      </h4>
                      <p className={`text-sm ${xai.status === 'completed' ? 'text-green-600' : 'text-red-600'}`}>
                        Status: {xai.status}
                      </p>
                      {xai.processing_time_seconds && (
                        <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">
                          Duration: {xai.processing_time_seconds.toFixed(2)}s
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Reliability Results Display */}
            {analysis.reliability_results.length > 0 && (
              <div className="card">
                <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-4">
                  Reliability Analysis Results
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {analysis.reliability_results.map((rel) => (
                    <div key={rel.id} className="border border-gray-200 dark:border-gray-800 rounded-lg p-4">
                      <h4 className="font-semibold text-gray-900 dark:text-white mb-2 capitalize">
                        {rel.metric_name}
                      </h4>
                      <p className={`text-sm ${rel.status === 'completed' ? 'text-green-600' : 'text-red-600'}`}>
                        Status: {rel.status}
                      </p>
                      {rel.score !== undefined && (
                        <p className="text-lg font-bold text-gray-900 dark:text-white mt-2">
                          Score: {rel.score.toFixed(4)}
                        </p>
                      )}
                      {rel.interpretation && (
                        <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">
                          {rel.interpretation}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="flex justify-center">
              <button onClick={clearSelection} className="btn-secondary">
                Analyze Another MRI
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default AnalyzePage;
