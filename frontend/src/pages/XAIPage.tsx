import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { 
  ArrowLeft, 
  RefreshCw, 
  ShieldCheck, 
  AlertCircle, 
  Sparkles, 
  Layers, 
  Copy, 
  Check 
} from 'lucide-react';
import { analysisService } from '../services/analysisService';
import type { Analysis } from '../types';
import ExplanationImageViewer from '../components/xai/ExplanationImageViewer';
import ScientificExplanationEngine from '../components/xai/ScientificExplanationEngine';
import { formatISTDateTime } from '../utils/dateUtils';

const CLASS_NAMES = ['pituitary', 'glioma', 'meningioma', 'notumor'];
const CLASS_LABELS: Record<string, string> = {
  pituitary: 'Pituitary Tumor',
  glioma: 'Glioma',
  meningioma: 'Meningioma',
  notumor: 'No Tumor'
};

const XAIPage: React.FC = () => {
  const { analysisId } = useParams<{ analysisId: string }>();
  const [analysis, setAnalysis] = useState<Analysis | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [generating, setGenerating] = useState<boolean>(false);
  const [copied, setCopied] = useState<boolean>(false);

  useEffect(() => {
    fetchAnalysis();
  }, [analysisId]);

  const fetchAnalysis = async () => {
    if (!analysisId) return;
    try {
      setLoading(true);
      setError(null);
      const data = await analysisService.getAnalysis(analysisId);
      setAnalysis(data);

      // Auto-generate XAI if none exists and status is completed
      if (data.status === 'completed' && (!data.xai_results || data.xai_results.length === 0)) {
        handleGenerateXAI(data.predicted_index ?? 0);
      }
    } catch (err: any) {
      setError(err.response?.data?.detail || err.message || 'Failed to load analysis record.');
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateXAI = async (classIdx?: number) => {
    if (!analysisId) return;
    try {
      setGenerating(true);
      setError(null);
      const targetIdx = classIdx !== undefined ? classIdx : (analysis?.predicted_index ?? 0);
      const data = await analysisService.generateXAI(analysisId, targetIdx);
      setAnalysis(data);
    } catch (err: any) {
      setError(err.response?.data?.detail || err.message || 'Failed to generate explanation artifacts.');
    } finally {
      setGenerating(false);
    }
  };

  const handleRetryMethod = async (method: string) => {
    if (!analysisId) return;
    try {
      setGenerating(true);
      setError(null);
      const targetIdx = analysis?.predicted_index ?? 0;
      await analysisService.generateMethodXAI(analysisId, method, targetIdx);
      const updated = await analysisService.getAnalysis(analysisId);
      setAnalysis(updated);
    } catch (err: any) {
      setError(err.response?.data?.detail || err.message || `Failed to compute ${method} explanation.`);
      try {
        const updated = await analysisService.getAnalysis(analysisId);
        setAnalysis(updated);
      } catch (_) {}
    } finally {
      setGenerating(false);
    }
  };

  const copyAnalysisId = () => {
    if (!analysisId) return;
    navigator.clipboard.writeText(analysisId);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] space-y-4">
        <div className="w-12 h-12 border-3 border-indigo-600 border-t-transparent rounded-full animate-spin" />
        <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Loading analysis metadata...</p>
      </div>
    );
  }

  if (error || !analysis) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16 text-center space-y-6">
        <div className="w-16 h-16 rounded-full bg-rose-100 dark:bg-rose-950/60 text-rose-600 mx-auto flex items-center justify-center">
          <AlertCircle className="w-8 h-8" />
        </div>
        <div className="space-y-2">
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Unable to Load Analysis</h2>
          <p className="text-gray-600 dark:text-gray-400 text-sm max-w-md mx-auto">{error || 'Analysis record could not be found.'}</p>
        </div>
        <div className="flex justify-center space-x-4">
          <Link
            to="/history"
            className="px-4 py-2 rounded-xl text-sm font-medium border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-200 hover:bg-gray-50"
          >
            Return to History
          </Link>
          <button
            onClick={() => fetchAnalysis()}
            className="px-4 py-2 rounded-xl text-sm font-medium bg-indigo-600 text-white hover:bg-indigo-700 shadow-sm"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  const targetClassIdx = analysis.predicted_index ?? 0;
  const targetClassLabel = CLASS_LABELS[analysis.predicted_class || ''] || analysis.predicted_class || CLASS_LABELS[CLASS_NAMES[targetClassIdx]] || 'Predicted Target';

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Top Breadcrumb & Action Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-white dark:bg-gray-900 p-6 rounded-2xl shadow-sm border border-gray-200 dark:border-gray-800">
        <div className="space-y-1">
          <div className="flex items-center space-x-2 text-xs text-gray-500 dark:text-gray-400">
            <Link to="/history" className="hover:text-indigo-600 flex items-center">
              <ArrowLeft className="w-3.5 h-3.5 mr-1" /> Analyses
            </Link>
            <span>/</span>
            <span className="font-mono text-gray-800 dark:text-gray-200">{analysis.id.slice(0, 8)}</span>
            <span>/</span>
            <span className="text-indigo-600 font-medium">Explainability</span>
          </div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
            NeuroXAI Explainability Dashboard
          </h1>
          <div className="flex flex-wrap items-center gap-2 text-xs text-gray-500 pt-1">
            <span>File: <strong className="text-gray-700 dark:text-gray-300">{analysis.original_filename}</strong></span>
            <span>•</span>
            <span>Architecture: <strong className="text-gray-700 dark:text-gray-300">{analysis.model_name} (v{analysis.model_version})</strong></span>
            <span>•</span>
            <button
              onClick={copyAnalysisId}
              className="inline-flex items-center text-indigo-600 dark:text-indigo-400 hover:underline"
            >
              ID: {analysis.id.slice(0, 12)}... {copied ? <Check className="w-3 h-3 ml-1 text-emerald-600" /> : <Copy className="w-3 h-3 ml-1" />}
            </button>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center gap-3">
          <Link
            to={`/analysis/${analysis.id}/reliability`}
            className="inline-flex items-center space-x-2 px-4 py-2.5 rounded-xl text-sm font-medium border border-emerald-300 dark:border-emerald-800 bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/50 dark:hover:bg-emerald-900/50 text-emerald-800 dark:text-emerald-300 transition"
          >
            <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            <span>Reliability & Audits</span>
          </Link>
          <button
            onClick={() => handleGenerateXAI()}
            disabled={generating}
            className="inline-flex items-center space-x-2 px-4 py-2.5 rounded-xl text-sm font-medium bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm transition disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 ${generating ? 'animate-spin' : ''}`} />
            <span>{generating ? 'Computing Grad-CAM...' : 'Recompute All XAI'}</span>
          </button>
        </div>
      </div>

      {/* Model Prediction Overview (Expanded to full horizontal width) */}
      <div className="w-full bg-white dark:bg-gray-900 p-6 rounded-2xl shadow-sm border border-gray-200 dark:border-gray-800 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-100 dark:border-gray-800 pb-3">
          <div>
            <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Classification Result</span>
            <div className="flex items-center space-x-3 mt-1">
              <span className="text-2xl font-extrabold text-indigo-600 dark:text-indigo-400 capitalize">
                {CLASS_LABELS[analysis.predicted_class || ''] || analysis.predicted_class || 'Unknown'}
              </span>
              <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-indigo-100 text-indigo-800 dark:bg-indigo-950 dark:text-indigo-300">
                {analysis.confidence ? `${(analysis.confidence * 100).toFixed(2)}% Output Score` : 'N/A'}
              </span>
            </div>
          </div>
          <div className="text-right text-xs text-gray-500">
            <span>Timestamp: </span>
            <span className="font-mono">{formatISTDateTime(analysis.created_at)}</span>
          </div>
        </div>

        {/* Probabilities Distribution */}
        <div>
          <div className="flex justify-between items-center text-xs font-medium text-gray-500 mb-2">
            <span>Class Output Distribution</span>
            <span className="italic text-gray-400">*Raw Softmax Scores (Uncalibrated)</span>
          </div>
          <div className="space-y-2">
            {analysis.probabilities.map((prob) => {
              const isPredicted = prob.class_name === analysis.predicted_class;
              const percentage = Math.round(prob.probability * 1000) / 10;
              return (
                <div key={prob.class_name} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className={`font-medium ${isPredicted ? 'text-indigo-600 dark:text-indigo-400 font-bold' : 'text-gray-700 dark:text-gray-300'}`}>
                      {CLASS_LABELS[prob.class_name] || prob.class_name}
                    </span>
                    <span className="font-mono text-gray-600 dark:text-gray-400">{percentage.toFixed(1)}%</span>
                  </div>
                  <div className="h-2 w-full bg-gray-100 dark:bg-gray-800 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        isPredicted ? 'bg-indigo-600' : 'bg-gray-400 dark:bg-gray-600'
                      }`}
                      style={{ width: `${Math.max(percentage, 1)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Main Interactive Explanation Image Viewer */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-gray-900 dark:text-white flex items-center gap-2">
            <Layers className="w-5 h-5 text-indigo-600" />
            Interactive Explanation Visualizer
          </h2>
          <span className="text-xs text-gray-500">
            Target Class: <strong className="text-indigo-600">{targetClassLabel}</strong>
          </span>
        </div>

        <ExplanationImageViewer
          originalImageUrl={analysis.original_image_url}
          xaiResults={analysis.xai_results}
          predictedClass={analysis.predicted_class}
          targetClassName={targetClassLabel}
          onRetry={handleRetryMethod}
          isGenerating={generating}
        />
      </section>

      {/* Dual-Method Comparison Grid: Grad-CAM and Grad-CAM++ Only */}
      <section className="bg-white dark:bg-gray-900 p-6 rounded-2xl shadow-sm border border-gray-200 dark:border-gray-800 space-y-6">
        <div>
          <h2 className="text-lg font-bold text-gray-900 dark:text-white flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-indigo-600" />
            Comparative Attribution Matrix (Grad-CAM & Grad-CAM++)
          </h2>
          <p className="text-xs text-gray-500 mt-1">
            Comparing how Grad-CAM (coarse gradient pooling) and Grad-CAM++ (higher-order gradient logit weighting) interpret the model's decision for {targetClassLabel}.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Method 1: Grad-CAM */}
          {(() => {
            const res = analysis.xai_results.find(x => x.method_name === 'gradcam');
            const imgUrl = res?.overlay_url ? analysisService.resolveImageUrl(res.overlay_url) : res?.heatmap_url ? analysisService.resolveImageUrl(res.heatmap_url) : null;
            return (
              <div className="rounded-2xl border border-gray-200 dark:border-gray-800 p-5 bg-gray-50/60 dark:bg-gray-800/40 space-y-4 flex flex-col justify-between shadow-xs">
                <div>
                  <div className="flex justify-between items-center mb-3">
                    <h3 className="font-bold text-sm text-gray-900 dark:text-white flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-blue-500" />
                      Grad-CAM (Primary)
                    </h3>
                    <span className={`text-[10px] px-2.5 py-0.5 rounded-full font-semibold ${
                      res?.status === 'completed' 
                        ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300' 
                        : res?.status === 'failed' 
                        ? 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300'
                        : 'bg-gray-200 text-gray-700 dark:bg-gray-700 dark:text-gray-300'
                    }`}>
                      {res?.status ? res.status.charAt(0).toUpperCase() + res.status.slice(1) : 'Pending'}
                    </span>
                  </div>
                  <div className="w-full max-w-sm mx-auto h-64 sm:h-72 rounded-xl overflow-hidden bg-black flex items-center justify-center border border-gray-200 dark:border-gray-700/80 shadow-inner p-1">
                    {imgUrl ? (
                      <img src={imgUrl} alt="Grad-CAM Overlay" className="max-h-full max-w-full object-contain" />
                    ) : (
                      <span className="text-xs text-gray-500">Not generated</span>
                    )}
                  </div>
                </div>
                <div className="text-xs text-gray-500 dark:text-gray-400 space-y-1 pt-2 border-t border-gray-100 dark:border-gray-700/50">
                  <div className="flex justify-between">
                    <span>Attribution Type:</span>
                    <strong className="text-gray-700 dark:text-gray-300">Gradient Pooling (Coarse)</strong>
                  </div>
                  <div className="flex justify-between">
                    <span>Convolutional Layer:</span>
                    <code className="text-indigo-600 dark:text-indigo-400 font-mono">block5_conv3</code>
                  </div>
                  <div className="flex justify-between">
                    <span>Color Representation:</span>
                    <span className="text-indigo-600 dark:text-indigo-400 font-medium">Jet Palette</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Computation Time:</span>
                    <span className="font-mono text-gray-700 dark:text-gray-300">{res?.processing_time_seconds ? `${res.processing_time_seconds.toFixed(2)}s` : 'N/A'}</span>
                  </div>
                </div>
              </div>
            );
          })()}

          {/* Method 2: Grad-CAM++ */}
          {(() => {
            const res = analysis.xai_results.find(x => x.method_name === 'gradcam_plusplus');
            const imgUrl = res?.overlay_url ? analysisService.resolveImageUrl(res.overlay_url) : res?.heatmap_url ? analysisService.resolveImageUrl(res.heatmap_url) : null;
            return (
              <div className="rounded-2xl border border-gray-200 dark:border-gray-800 p-5 bg-gray-50/60 dark:bg-gray-800/40 space-y-4 flex flex-col justify-between shadow-xs">
                <div>
                  <div className="flex justify-between items-center mb-3">
                    <h3 className="font-bold text-sm text-gray-900 dark:text-white flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-indigo-500" />
                      Grad-CAM++ (Secondary)
                    </h3>
                    <span className={`text-[10px] px-2.5 py-0.5 rounded-full font-semibold ${
                      res?.status === 'completed' 
                        ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300' 
                        : res?.status === 'failed' 
                        ? 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300'
                        : 'bg-gray-200 text-gray-700 dark:bg-gray-700 dark:text-gray-300'
                    }`}>
                      {res?.status ? res.status.charAt(0).toUpperCase() + res.status.slice(1) : 'Pending'}
                    </span>
                  </div>
                  <div className="w-full max-w-sm mx-auto h-64 sm:h-72 rounded-xl overflow-hidden bg-black flex items-center justify-center border border-gray-200 dark:border-gray-700/80 shadow-inner p-1">
                    {imgUrl ? (
                      <img src={imgUrl} alt="Grad-CAM++ Overlay" className="max-h-full max-w-full object-contain" />
                    ) : (
                      <span className="text-xs text-gray-500">Not generated</span>
                    )}
                  </div>
                </div>
                <div className="text-xs text-gray-500 dark:text-gray-400 space-y-1 pt-2 border-t border-gray-100 dark:border-gray-700/50">
                  <div className="flex justify-between">
                    <span>Attribution Type:</span>
                    <strong className="text-gray-700 dark:text-gray-300">Higher-Order Logit Weighting</strong>
                  </div>
                  <div className="flex justify-between">
                    <span>Convolutional Layer:</span>
                    <code className="text-indigo-600 dark:text-indigo-400 font-mono">block5_conv3</code>
                  </div>
                  <div className="flex justify-between">
                    <span>Color Representation:</span>
                    <span className="text-indigo-600 dark:text-indigo-400 font-medium">Jet Palette</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Computation Time:</span>
                    <span className="font-mono text-gray-700 dark:text-gray-300">{res?.processing_time_seconds ? `${res.processing_time_seconds.toFixed(2)}s` : 'N/A'}</span>
                  </div>
                </div>
              </div>
            );
          })()}
        </div>
      </section>

      {/* Scientific Explanation & Anatomy-Aware Engine */}
      <ScientificExplanationEngine
        analysis={analysis}
        selectedTargetClassIdx={targetClassIdx}
        onRefreshAll={fetchAnalysis}
      />

      {/* Methodological Deep-Dive Card (Focused on Grad-CAM & Grad-CAM++) */}
      <section className="w-full">
        <div className="bg-white dark:bg-gray-900 p-6 rounded-2xl shadow-sm border border-gray-200 dark:border-gray-800 space-y-3">
          <h3 className="text-sm font-bold text-gray-900 dark:text-white flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-indigo-600" />
            Grad-CAM & Grad-CAM++ Active Methodology
          </h3>
          <p className="text-xs text-gray-600 dark:text-gray-400 leading-relaxed">
            Grad-CAM extracts gradients flowing into the final convolutional layer (<code>block5_conv3</code>) with respect to the predicted class score, pooling them to weight feature maps. Grad-CAM++ generalizes this with second- and third-order derivatives to weight positive gradients, enabling better capture of multi-focal features and sub-structure boundaries without modifying underlying VGG16 weights.
          </p>
          <div className="bg-gray-50 dark:bg-gray-800 p-3 rounded-xl text-[11px] text-gray-500 space-y-1">
            <p><strong>Strengths:</strong> Fast, deterministic gradient pooling directly faithful to VGG16 convolutional feature layers.</p>
            <p><strong>Methodological Bounds:</strong> Resolution is inherently bounded by the receptive field of <code>block5_conv3</code> (14×14 grid interpolated to MRI dimensions).</p>
          </div>
        </div>
      </section>
    </div>
  );
};

export default XAIPage;
