import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { 
  ArrowLeft, 
  RefreshCw, 
  AlertTriangle, 
  HelpCircle, 
  ChevronDown, 
  ChevronUp, 
  Layers, 
  Check, 
  XCircle
} from 'lucide-react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  Cell
} from 'recharts';
import { analysisService } from '../services/analysisService';
import { useTheme } from '../contexts/ThemeContext';
import type { Analysis, ReliabilityResult } from '../types';
import MathFormula from '../components/common/MathFormula';

const ReliabilityPage: React.FC = () => {
  const { analysisId } = useParams<{ analysisId: string }>();
  const [analysis, setAnalysis] = useState<Analysis | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [generatingMetric, setGeneratingMetric] = useState<string | null>(null);

  // Accordion state for methodology
  const [expandedSections, setExpandedSections] = useState<Record<string, boolean>>({
    faithfulness: false,
    stability: false,
    consistency: false,
    shortcut: false,
  });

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

      // Auto-generate Reliability audits if none exist and status is completed
      if (data.status === 'completed' && (!data.reliability_results || data.reliability_results.length === 0)) {
        handleGenerateReliability();
      }
    } catch (err: any) {
      setError(err.response?.data?.detail || err.message || 'Failed to load analysis record.');
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateReliability = async (metric?: string) => {
    if (!analysisId) return;
    try {
      setGeneratingMetric(metric || 'all');
      setError(null);
      const data = await analysisService.generateReliability(analysisId, metric);
      setAnalysis(data);
    } catch (err: any) {
      setError(err.response?.data?.detail || err.message || 'Failed to execute reliability audits.');
    } finally {
      setGeneratingMetric(null);
    }
  };

  const toggleSection = (key: string) => {
    setExpandedSections(prev => ({ ...prev, [key]: !prev[key] }));
  };

  const renderStatusBadge = (res?: ReliabilityResult, metricKey?: string) => {
    const isRunning = generatingMetric === 'all' || generatingMetric === metricKey;
    if (isRunning) {
      return (
        <span className="inline-flex items-center space-x-1.5 text-xs px-2.5 py-1 rounded-full font-medium bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300">
          <RefreshCw className="w-3 h-3 animate-spin" />
          <span>Processing</span>
        </span>
      );
    }
    if (!res || res.status === 'pending') {
      return (
        <span className="text-xs px-2.5 py-1 rounded-full font-medium bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400">
          Pending
        </span>
      );
    }
    if (res.status === 'failed') {
      return (
        <span className="inline-flex items-center space-x-1 text-xs px-2.5 py-1 rounded-full font-semibold bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300">
          <XCircle className="w-3 h-3" />
          <span>Audit Failed</span>
        </span>
      );
    }
    return (
      <span className="inline-flex items-center space-x-1 text-xs px-2.5 py-1 rounded-full font-medium bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
        <Check className="w-3 h-3" />
        <span>Audit Complete</span>
      </span>
    );
  };

  const renderFailedView = (res: ReliabilityResult, metricKey: string, metricLabel: string) => {
    const isRunning = generatingMetric === 'all' || generatingMetric === metricKey;
    return (
      <div className="p-6 rounded-xl bg-rose-50/70 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/50 space-y-4">
        <div className="flex items-start space-x-3">
          <AlertTriangle className="w-5 h-5 text-rose-600 dark:text-rose-400 mt-0.5 flex-shrink-0" />
          <div className="space-y-1">
            <h4 className="text-sm font-semibold text-rose-900 dark:text-rose-200">
              {metricLabel} Evaluation Failed
            </h4>
            <p className="text-xs text-rose-700 dark:text-rose-300 font-mono break-all">
              {res.error_message || 'Evaluation encountered an unexpected error during execution.'}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => handleGenerateReliability(metricKey)}
            disabled={generatingMetric !== null}
            className="inline-flex items-center space-x-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-rose-600 hover:bg-rose-700 text-white shadow-sm transition disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRunning ? 'animate-spin' : ''}`} />
            <span>Retry {metricLabel}</span>
          </button>
        </div>
      </div>
    );
  };

  const renderPendingView = (metricKey: string, metricLabel: string, explanationText: string) => {
    const isRunning = generatingMetric === 'all' || generatingMetric === metricKey;
    if (isRunning) {
      return (
        <div className="text-center py-10 space-y-3">
          <div className="w-8 h-8 border-2 border-emerald-600 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-xs text-gray-600 dark:text-gray-400 font-medium">Computing {metricLabel}...</p>
        </div>
      );
    }
    return (
      <div className="text-center py-8 space-y-3">
        <p className="text-xs text-gray-500 max-w-md mx-auto">
          {explanationText}
        </p>
        <button
          onClick={() => handleGenerateReliability(metricKey)}
          disabled={generatingMetric !== null}
          className="inline-flex items-center space-x-1.5 px-3.5 py-1.5 rounded-lg text-xs font-medium border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700 shadow-sm transition disabled:opacity-50"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Run {metricLabel} Audit</span>
        </button>
      </div>
    );
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] space-y-4">
        <div className="w-12 h-12 border-3 border-emerald-600 border-t-transparent rounded-full animate-spin" />
        <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Loading reliability assessment...</p>
      </div>
    );
  }

  if (error || !analysis) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16 text-center space-y-6">
        <div className="w-16 h-16 rounded-full bg-rose-100 dark:bg-rose-950/60 text-rose-600 mx-auto flex items-center justify-center">
          <AlertTriangle className="w-8 h-8" />
        </div>
        <div className="space-y-2">
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Unable to Load Reliability Data</h2>
          <p className="text-gray-600 dark:text-gray-400 text-sm max-w-md mx-auto">{error || 'Record could not be found.'}</p>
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
            className="px-4 py-2 rounded-xl text-sm font-medium bg-emerald-600 text-white hover:bg-emerald-700 shadow-sm"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  // Extract individual metrics
  const getMetric = (name: string): ReliabilityResult | undefined => 
    analysis.reliability_results.find(r => r.metric_name === name);

  const faithfulnessRes = getMetric('faithfulness');
  const stabilityRes = getMetric('stability');
  const consistencyRes = getMetric('consistency');
  const shortcutRes = getMetric('shortcut') || getMetric('shortcut_sensitivity');

  const completedAudits = analysis.reliability_results.filter(r => r.status === 'completed').length;
  const failedAudits = analysis.reliability_results.filter(r => r.status === 'failed').length;

  // Prepare Faithfulness Chart Data
  const faithTrajectory = faithfulnessRes?.metrics_data?.trajectory;
  const faithfulnessChartData = faithTrajectory?.percentages?.map((pct: number, idx: number) => ({
    percentage: `${pct}%`,
    deletion: faithTrajectory.deletion_confidences?.[idx] !== undefined 
      ? faithTrajectory.deletion_confidences[idx] * 100 
      : faithTrajectory.deletion_scores?.[idx] !== undefined 
      ? faithTrajectory.deletion_scores[idx] * 100 
      : null,
    insertion: faithTrajectory.insertion_confidences?.[idx] !== undefined 
      ? faithTrajectory.insertion_confidences[idx] * 100 
      : faithTrajectory.insertion_scores?.[idx] !== undefined 
      ? faithTrajectory.insertion_scores[idx] * 100 
      : null,
  })) || [];

  // Prepare Stability Chart Data
  const stabilityTrials = stabilityRes?.metrics_data?.trials?.map((t: any) => ({
    name: `Trial ${t.trial}`,
    ssim: t.ssim,
    correlation: t.pearson_correlation,
    confidence: t.perturbed_confidence * 100
  })) || [];

  // Prepare Shortcut Audit Chart Data
  const shortcutAuditsList = shortcutRes?.metrics_data?.audits || [];
  const shortcutChartData = shortcutAuditsList.map((a: any) => ({
    name: a.test_name.replace(' Sensitivity', '').replace(' Shift', ''),
    score_change: Math.abs(a.score_change * 100),
    raw_delta: a.score_change * 100,
    status: a.status
  }));

  // Theme-aware chart styling
  const { isDark } = useTheme();
  const gridColor = isDark ? '#242f49' : '#e2e8f0';
  const axisColor = isDark ? '#94a3b8' : '#64748b';
  const tooltipBg = isDark ? '#111827' : '#ffffff';
  const tooltipBorder = isDark ? '#334155' : '#e2e8f0';
  const tooltipText = isDark ? '#f8fafc' : '#0f172a';

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Header Banner */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-white dark:bg-gray-900 p-6 rounded-2xl shadow-sm border border-gray-200 dark:border-gray-800">
        <div className="space-y-1">
          <div className="flex items-center space-x-2 text-xs text-gray-500 dark:text-gray-400">
            <Link to="/history" className="hover:text-emerald-600 flex items-center">
              <ArrowLeft className="w-3.5 h-3.5 mr-1" /> Analyses
            </Link>
            <span>/</span>
            <span className="font-mono text-gray-800 dark:text-gray-200">{analysis.id.slice(0, 8)}</span>
            <span>/</span>
            <span className="text-emerald-600 font-medium">Reliability</span>
          </div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
            NeuroXAI Reliability & Audit Suite
          </h1>
          <p className="text-xs text-gray-500">
            Faithfulness • Perturbation Stability • Inter-Method Consistency • Shortcut-Learning Audits
          </p>
        </div>

        {/* Header Actions */}
        <div className="flex flex-wrap items-center gap-3">
          <Link
            to={`/analysis/${analysis.id}/xai`}
            className="inline-flex items-center space-x-2 px-4 py-2.5 rounded-xl text-sm font-medium border border-indigo-200 dark:border-indigo-800 bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-950/50 dark:hover:bg-indigo-900/50 text-indigo-700 dark:text-indigo-300 transition"
          >
            <Layers className="w-4 h-4 text-indigo-600" />
            <span>Explainability View</span>
          </Link>
          <button
            onClick={() => handleGenerateReliability()}
            disabled={generatingMetric !== null}
            className="inline-flex items-center space-x-2 px-4 py-2.5 rounded-xl text-sm font-medium bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm transition disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 ${generatingMetric === 'all' ? 'animate-spin' : ''}`} />
            <span>{generatingMetric === 'all' ? 'Running Audits...' : 'Run All Reliability Audits'}</span>
          </button>
        </div>
      </div>

      {/* Overview Status Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white dark:bg-gray-900 p-5 rounded-2xl shadow-sm border border-gray-200 dark:border-gray-800 space-y-2">
          <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Evaluation Status</span>
          <div className="flex items-center space-x-2">
            <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold ${
              completedAudits === 4 
                ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300' 
                : completedAudits > 0 
                ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300' 
                : 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-300'
            }`}>
              {completedAudits === 4 ? 'Complete' : completedAudits > 0 ? 'Partial' : 'Not Evaluated'}
            </span>
            <span className="text-xs text-gray-500">
              ({completedAudits}/4 Completed{failedAudits > 0 ? `, ${failedAudits} Failed` : ''})
            </span>
          </div>
          <p className="text-[11px] text-gray-400">Zero synthetic composite scores used.</p>
        </div>

        <div className="bg-white dark:bg-gray-900 p-5 rounded-2xl shadow-sm border border-gray-200 dark:border-gray-800 space-y-2">
          <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Model Target</span>
          <p className="text-lg font-bold text-gray-900 dark:text-white capitalize">
            {analysis.predicted_class || 'Unknown'}
          </p>
          <p className="text-[11px] text-gray-500">
            Confidence: {analysis.confidence ? `${(analysis.confidence * 100).toFixed(1)}%` : 'N/A'} • VGG16 v{analysis.model_version}
          </p>
        </div>

        <div className="bg-white dark:bg-gray-900 p-5 rounded-2xl shadow-sm border border-gray-200 dark:border-gray-800 space-y-2">
          <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Faithfulness Drop</span>
          <p className="text-lg font-bold text-emerald-600 dark:text-emerald-400">
            {faithfulnessRes?.score !== undefined && faithfulnessRes.score !== null 
              ? `${(faithfulnessRes.score * 100).toFixed(1)}%` 
              : 'N/A'}
          </p>
          <p className="text-[11px] text-gray-500">Confidence drop under salient region deletion</p>
        </div>

        <div className="bg-white dark:bg-gray-900 p-5 rounded-2xl shadow-sm border border-gray-200 dark:border-gray-800 space-y-2">
          <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Shortcut Audit Pass</span>
          <p className="text-lg font-bold text-indigo-600 dark:text-indigo-400">
            {shortcutRes?.score !== undefined && shortcutRes.score !== null 
              ? `${shortcutRes.score}% Pass Rate` 
              : 'N/A'}
          </p>
          <p className="text-[11px] text-gray-500">
            {shortcutRes?.metrics_data?.passed_audits ?? 0}/5 Controlled Stress-Tests Passed
          </p>
        </div>
      </div>

      {generatingMetric === 'all' && (
        <div className="p-12 bg-white dark:bg-gray-900 rounded-2xl shadow-sm border border-gray-200 dark:border-gray-800 flex flex-col items-center justify-center space-y-3">
          <div className="w-12 h-12 border-3 border-emerald-600 border-t-transparent rounded-full animate-spin" />
          <h3 className="text-base font-semibold text-gray-900 dark:text-white">Executing Multi-Trial Reliability Audits</h3>
          <p className="text-xs text-gray-500 max-w-md text-center">
            Progressively perturbing regions, evaluating deletion/insertion curves, executing Gaussian trials, and testing shortcut boundaries.
          </p>
        </div>
      )}

      {/* 1. FAITHFULNESS SECTION */}
      <section className="bg-white dark:bg-gray-900 p-6 rounded-2xl shadow-sm border border-gray-200 dark:border-gray-800 space-y-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
          <div>
            <div className="flex items-center space-x-2">
              <span className="w-3 h-3 rounded-full bg-emerald-500" />
              <h2 className="text-lg font-bold text-gray-900 dark:text-white">1. Faithfulness — Deletion & Insertion Analysis</h2>
            </div>
            <p className="text-xs text-gray-500 mt-1">
              Evaluates whether the heatmap actually highlights features critical to the model's prediction by progressively removing and restoring salient pixels.
            </p>
          </div>
          <div className="flex items-center space-x-2">
            {renderStatusBadge(faithfulnessRes, 'faithfulness')}
            {faithfulnessRes?.status === 'completed' && (
              <button
                onClick={() => handleGenerateReliability('faithfulness')}
                disabled={generatingMetric !== null}
                title="Re-run Faithfulness Audit"
                className="p-1.5 rounded-lg text-gray-400 hover:text-emerald-600 dark:hover:text-emerald-400 hover:bg-gray-100 dark:hover:bg-gray-800 transition disabled:opacity-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${generatingMetric === 'faithfulness' ? 'animate-spin' : ''}`} />
              </button>
            )}
          </div>
        </div>

        {faithfulnessRes?.status === 'completed' ? (
          <div className="space-y-6">
            {/* Trajectory Recharts Chart */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2 bg-gray-50/70 dark:bg-gray-950/60 p-4 rounded-xl border border-gray-100 dark:border-gray-800">
                <div className="flex flex-wrap justify-between items-center mb-3 gap-2">
                  <span className="text-xs font-semibold text-gray-700 dark:text-gray-300">
                    Perturbation Trajectory Curves (Confidence vs % Masked)
                  </span>
                  <div className="flex items-center space-x-2 text-[11px] text-gray-500">
                    <span className="px-2 py-0.5 rounded bg-gray-200 dark:bg-gray-800 font-mono">
                      Ref: {faithfulnessRes.metrics_data?.evaluated_method || 'gradcam'}
                    </span>
                    <span className="px-2 py-0.5 rounded bg-gray-200 dark:bg-gray-800 font-mono">
                      Baseline: {faithfulnessRes.metrics_data?.baseline || 'neutral_gray_128'}
                    </span>
                  </div>
                </div>
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={faithfulnessChartData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke={gridColor} opacity={0.7} />
                      <XAxis dataKey="percentage" stroke={axisColor} tick={{ fill: axisColor, fontSize: 11 }} />
                      <YAxis unit="%" stroke={axisColor} tick={{ fill: axisColor, fontSize: 11 }} domain={[0, 100]} />
                      <Tooltip 
                        contentStyle={{ backgroundColor: tooltipBg, borderColor: tooltipBorder, color: tooltipText, borderRadius: '0.75rem', boxShadow: '0 4px 12px rgba(0,0,0,0.15)' }} 
                        itemStyle={{ color: tooltipText }}
                        formatter={(value: any) => [`${parseFloat(value).toFixed(2)}%`, '']} 
                      />
                      <Legend wrapperStyle={{ color: axisColor, fontSize: '12px' }} />
                      <Line 
                        type="monotone" 
                        dataKey="deletion" 
                        name="Deletion Curve (Drop = Faithful)" 
                        stroke="#f43f5e" 
                        strokeWidth={2.5} 
                        dot={{ r: 3, fill: '#f43f5e' }} 
                      />
                      <Line 
                        type="monotone" 
                        dataKey="insertion" 
                        name="Insertion Curve (Rise = Faithful)" 
                        stroke="#10b981" 
                        strokeWidth={2.5} 
                        dot={{ r: 3, fill: '#10b981' }} 
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Faithfulness Metrics Summary Cards */}
              <div className="space-y-3 flex flex-col justify-between">
                <div className="p-4 rounded-xl bg-gray-50/70 dark:bg-gray-800/50 border border-gray-100 dark:border-gray-800 space-y-1">
                  <span className="text-xs text-gray-500">Confidence Drop (Original vs 100% Deletion)</span>
                  <p className="text-xl font-extrabold text-rose-600 dark:text-rose-400">
                    {faithfulnessRes.metrics_data?.confidence_drop !== undefined
                      ? `${(faithfulnessRes.metrics_data.confidence_drop * 100).toFixed(1)}%`
                      : 'N/A'}
                  </p>
                  <p className="text-[11px] text-gray-500">Greater drop reflects higher faithfulness.</p>
                </div>

                <div className="p-4 rounded-xl bg-gray-50/70 dark:bg-gray-800/50 border border-gray-100 dark:border-gray-800 space-y-1">
                  <span className="text-xs text-gray-500">Deletion Area Under Curve (AUC)</span>
                  <p className="text-xl font-bold text-gray-900 dark:text-white">
                    {faithfulnessRes.metrics_data?.deletion_auc !== undefined
                      ? faithfulnessRes.metrics_data.deletion_auc.toFixed(3)
                      : 'N/A'}
                  </p>
                  <p className="text-[11px] text-gray-500">Lower AUC indicates steep, rapid drop.</p>
                </div>

                <div className="p-4 rounded-xl bg-gray-50/70 dark:bg-gray-800/50 border border-gray-100 dark:border-gray-800 space-y-1">
                  <span className="text-xs text-gray-500">Insertion Area Under Curve (AUC)</span>
                  <p className="text-xl font-bold text-gray-900 dark:text-white">
                    {faithfulnessRes.metrics_data?.insertion_auc !== undefined
                      ? faithfulnessRes.metrics_data.insertion_auc.toFixed(3)
                      : 'N/A'}
                  </p>
                  <p className="text-[11px] text-gray-500">Higher AUC indicates rapid information recovery.</p>
                </div>
              </div>
            </div>

            {/* Interpretation */}
            <div className="p-4 rounded-xl bg-emerald-50/60 dark:bg-emerald-950/30 border border-emerald-100 dark:border-emerald-900/40 text-xs text-emerald-900 dark:text-emerald-300">
              <strong>Findings:</strong> {faithfulnessRes.interpretation}
            </div>
          </div>
        ) : faithfulnessRes?.status === 'failed' ? (
          renderFailedView(faithfulnessRes, 'faithfulness', 'Faithfulness Audit')
        ) : (
          renderPendingView('faithfulness', 'Faithfulness', 'Faithfulness evaluation has not run yet. Click below to compute progressive deletion and insertion curves.')
        )}
      </section>

      {/* 2. STABILITY SECTION */}
      <section className="bg-white dark:bg-gray-900 p-6 rounded-2xl shadow-sm border border-gray-200 dark:border-gray-800 space-y-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
          <div>
            <div className="flex items-center space-x-2">
              <span className="w-3 h-3 rounded-full bg-blue-500" />
              <h2 className="text-lg font-bold text-gray-900 dark:text-white">2. Stability — Perturbation Robustness Analysis</h2>
            </div>
            <p className="text-xs text-gray-500 mt-1">
              Measures explanation consistency when subtle, imperceptible Gaussian noise (σ = 0.05) is introduced across multiple stochastic trials.
            </p>
          </div>
          <div className="flex items-center space-x-2">
            {renderStatusBadge(stabilityRes, 'stability')}
            {stabilityRes?.status === 'completed' && (
              <button
                onClick={() => handleGenerateReliability('stability')}
                disabled={generatingMetric !== null}
                title="Re-run Stability Audit"
                className="p-1.5 rounded-lg text-gray-400 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-gray-100 dark:hover:bg-gray-800 transition disabled:opacity-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${generatingMetric === 'stability' ? 'animate-spin' : ''}`} />
              </button>
            )}
          </div>
        </div>

        {stabilityRes?.status === 'completed' ? (
          <div className="space-y-6">
            {/* Stability Trial Bar Chart */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2 bg-gray-50/70 dark:bg-gray-950/60 p-4 rounded-xl border border-gray-100 dark:border-gray-800">
                <span className="text-xs font-semibold text-gray-700 dark:text-gray-300 block mb-3">
                  Trial-by-Trial Explanation Similarity (SSIM vs Pearson Correlation)
                </span>
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={stabilityTrials} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke={gridColor} opacity={0.7} />
                      <XAxis dataKey="name" stroke={axisColor} tick={{ fill: axisColor, fontSize: 11 }} />
                      <YAxis domain={[0, 1.0]} stroke={axisColor} tick={{ fill: axisColor, fontSize: 11 }} />
                      <Tooltip 
                        contentStyle={{ backgroundColor: tooltipBg, borderColor: tooltipBorder, color: tooltipText, borderRadius: '0.75rem', boxShadow: '0 4px 12px rgba(0,0,0,0.15)' }} 
                        itemStyle={{ color: tooltipText }}
                        formatter={(value: any) => [parseFloat(value).toFixed(3), '']} 
                      />
                      <Legend wrapperStyle={{ color: axisColor, fontSize: '12px' }} />
                      <Bar dataKey="ssim" name="Structural Similarity (SSIM)" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="correlation" name="Pearson Correlation" fill="#6366f1" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Stability Summary Cards */}
              <div className="space-y-3 flex flex-col justify-between">
                <div className="p-4 rounded-xl bg-gray-50/70 dark:bg-gray-800/50 border border-gray-100 dark:border-gray-800 space-y-1">
                  <span className="text-xs text-gray-500">Mean SSIM Similarity</span>
                  <p className="text-xl font-bold text-blue-600 dark:text-blue-400">
                    {stabilityRes.metrics_data?.average_ssim?.toFixed(3) || 'N/A'}
                  </p>
                  <p className="text-[11px] text-gray-500">Std Dev: ±{stabilityRes.metrics_data?.std_ssim?.toFixed(3) || '0.000'}</p>
                </div>

                <div className="p-4 rounded-xl bg-gray-50/70 dark:bg-gray-800/50 border border-gray-100 dark:border-gray-800 space-y-1">
                  <span className="text-xs text-gray-500">Mean Pearson Correlation</span>
                  <p className="text-xl font-bold text-indigo-600 dark:text-indigo-400">
                    {stabilityRes.metrics_data?.average_correlation?.toFixed(3) || 'N/A'}
                  </p>
                  <p className="text-[11px] text-gray-500">Linear feature map co-occurrence</p>
                </div>

                <div className="p-4 rounded-xl bg-gray-50/70 dark:bg-gray-800/50 border border-gray-100 dark:border-gray-800 space-y-1">
                  <span className="text-xs text-gray-500">Prediction Consistency</span>
                  <p className="text-xl font-bold text-emerald-600 dark:text-emerald-400">
                    {stabilityRes.metrics_data?.prediction_consistency_pct ?? 100}%
                  </p>
                  <p className="text-[11px] text-gray-500">Predicted class preserved across all noise trials</p>
                </div>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-blue-50/60 dark:bg-blue-950/30 border border-blue-100 dark:border-blue-900/40 text-xs text-blue-900 dark:text-blue-300">
              <strong>Findings:</strong> {stabilityRes.interpretation}
            </div>
          </div>
        ) : stabilityRes?.status === 'failed' ? (
          renderFailedView(stabilityRes, 'stability', 'Stability Robustness Audit')
        ) : (
          renderPendingView('stability', 'Stability', 'Stability evaluation pending. Click below to inject Gaussian noise and compute robustness metrics across 5 stochastic trials.')
        )}
      </section>

      {/* 3. CONSISTENCY SECTION */}
      <section className="bg-white dark:bg-gray-900 p-6 rounded-2xl shadow-sm border border-gray-200 dark:border-gray-800 space-y-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
          <div>
            <div className="flex items-center space-x-2">
              <span className="w-3 h-3 rounded-full bg-purple-500" />
              <h2 className="text-lg font-bold text-gray-900 dark:text-white">3. Consistency — Inter-Method Agreement Matrix</h2>
            </div>
            <p className="text-xs text-gray-500 mt-1">
              Cross-validates whether distinct Explainable AI paradigms converge on the same anatomical structures.
            </p>
          </div>
          <div className="flex items-center space-x-2">
            {renderStatusBadge(consistencyRes, 'consistency')}
            {consistencyRes?.status === 'completed' && (
              <button
                onClick={() => handleGenerateReliability('consistency')}
                disabled={generatingMetric !== null}
                title="Re-run Consistency Audit"
                className="p-1.5 rounded-lg text-gray-400 hover:text-purple-600 dark:hover:text-purple-400 hover:bg-gray-100 dark:hover:bg-gray-800 transition disabled:opacity-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${generatingMetric === 'consistency' ? 'animate-spin' : ''}`} />
              </button>
            )}
          </div>
        </div>

        {consistencyRes?.status === 'completed' ? (
          <div className="space-y-6">
            {/* Pairwise comparisons table */}
            <div className="overflow-x-auto rounded-xl border border-gray-200 dark:border-gray-800">
              <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-800 text-xs">
                <thead className="bg-gray-50 dark:bg-gray-800/60 text-gray-600 dark:text-gray-400">
                  <tr>
                    <th className="py-3 px-4 text-left font-semibold">Method Pair</th>
                    <th className="py-3 px-4 text-center font-semibold">Pearson Correlation</th>
                    <th className="py-3 px-4 text-center font-semibold">SSIM Index</th>
                    <th className="py-3 px-4 text-center font-semibold">Top-20% Salient IoU</th>
                    <th className="py-3 px-4 text-right font-semibold">Agreement Level</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200 dark:divide-gray-800 bg-white dark:bg-gray-900">
                  {consistencyRes.metrics_data?.pairwise_comparisons?.map((pair: any, i: number) => (
                    <tr key={i} className="hover:bg-gray-50/50 dark:hover:bg-gray-800/40">
                      <td className="py-3 px-4 font-medium text-gray-900 dark:text-white capitalize">
                        {pair.method1.replace('_', ' ')} <span className="text-gray-400">vs</span> {pair.method2.replace('_', ' ')}
                      </td>
                      <td className="py-3 px-4 text-center font-mono text-gray-800 dark:text-gray-200">
                        {pair.correlation.toFixed(3)}
                      </td>
                      <td className="py-3 px-4 text-center font-mono text-gray-800 dark:text-gray-200">
                        {pair.ssim.toFixed(3)}
                      </td>
                      <td className="py-3 px-4 text-center font-mono text-gray-800 dark:text-gray-200">
                        {pair.salient_iou.toFixed(3)}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <span className={`inline-flex px-2 py-0.5 rounded text-[10px] font-semibold ${
                          pair.agreement_level === 'High'
                            ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                            : pair.agreement_level === 'Moderate'
                            ? 'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300'
                            : 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                        }`}>
                          {pair.agreement_level}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="p-4 rounded-xl bg-purple-50/60 dark:bg-purple-950/30 border border-purple-100 dark:border-purple-900/40 text-xs text-purple-900 dark:text-purple-300">
              <strong>Findings:</strong> {consistencyRes.interpretation}
            </div>
          </div>
        ) : consistencyRes?.status === 'failed' ? (
          renderFailedView(consistencyRes, 'consistency', 'Consistency Cross-Validation')
        ) : (
          renderPendingView('consistency', 'Consistency', 'Consistency audit pending. Requires completed Grad-CAM and Grad-CAM++ visualizations to cross-validate attribution agreement.')
        )}
      </section>

      {/* 4. SHORTCUT-LEARNING AUDITS SECTION */}
      <section className="bg-white dark:bg-gray-900 p-6 rounded-2xl shadow-sm border border-gray-200 dark:border-gray-800 space-y-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
          <div>
            <div className="flex items-center space-x-2">
              <span className="w-3 h-3 rounded-full bg-amber-500" />
              <h2 className="text-lg font-bold text-gray-900 dark:text-white">4. Shortcut-Learning & Spurious Correlation Audits</h2>
            </div>
            <p className="text-xs text-gray-500 mt-1">
              Controlled stress-tests to determine whether the VGG16 model relies on non-anatomical shortcuts like border lines, dark background noise, padding, or scanner watermarks.
            </p>
          </div>
          <div className="flex items-center space-x-2">
            {renderStatusBadge(shortcutRes, 'shortcut')}
            {shortcutRes?.status === 'completed' && (
              <button
                onClick={() => handleGenerateReliability('shortcut')}
                disabled={generatingMetric !== null}
                title="Re-run Shortcut Audits"
                className="p-1.5 rounded-lg text-gray-400 hover:text-amber-600 dark:hover:text-amber-400 hover:bg-gray-100 dark:hover:bg-gray-800 transition disabled:opacity-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${generatingMetric === 'shortcut' ? 'animate-spin' : ''}`} />
              </button>
            )}
          </div>
        </div>

        {shortcutRes?.status === 'completed' ? (
          <div className="space-y-6">
            {/* Audit Score Change Bar Chart */}
            <div className="bg-gray-50/70 dark:bg-gray-950/60 p-4 rounded-xl border border-gray-100 dark:border-gray-800">
              <span className="text-xs font-semibold text-gray-700 dark:text-gray-300 block mb-3">
                Score Sensitivity Under Controlled Perturbations (|Δ Score| %)
              </span>
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={shortcutChartData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke={gridColor} opacity={0.7} />
                    <XAxis dataKey="name" stroke={axisColor} tick={{ fill: axisColor, fontSize: 10 }} />
                    <YAxis unit="%" stroke={axisColor} tick={{ fill: axisColor, fontSize: 11 }} />
                    <Tooltip 
                      contentStyle={{ backgroundColor: tooltipBg, borderColor: tooltipBorder, color: tooltipText, borderRadius: '0.75rem', boxShadow: '0 4px 12px rgba(0,0,0,0.15)' }} 
                      itemStyle={{ color: tooltipText }}
                      formatter={(value: any) => [`${parseFloat(value).toFixed(2)}%`, 'Score Shift']} 
                    />
                    <Bar dataKey="score_change" name="Score Shift" radius={[4, 4, 0, 0]}>
                      {shortcutChartData.map((entry: any, index: number) => (
                        <Cell key={`cell-${index}`} fill={entry.status === 'Passed' ? '#10b981' : '#f59e0b'} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Detailed Audits Table */}
            <div className="overflow-x-auto rounded-xl border border-gray-200 dark:border-gray-800">
              <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-800 text-xs">
                <thead className="bg-gray-50 dark:bg-gray-800/60 text-gray-600 dark:text-gray-400">
                  <tr>
                    <th className="py-3 px-4 text-left font-semibold">Test Audit</th>
                    <th className="py-3 px-4 text-left font-semibold">Hypothesis / Description</th>
                    <th className="py-3 px-4 text-center font-semibold">Original Score</th>
                    <th className="py-3 px-4 text-center font-semibold">Modified Score</th>
                    <th className="py-3 px-4 text-center font-semibold">Δ Score</th>
                    <th className="py-3 px-4 text-center font-semibold">Class Invariance</th>
                    <th className="py-3 px-4 text-right font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200 dark:divide-gray-800 bg-white dark:bg-gray-900">
                  {shortcutAuditsList.map((test: any, i: number) => (
                    <tr key={i} className="hover:bg-gray-50/50 dark:hover:bg-gray-800/40">
                      <td className="py-3 px-4 font-semibold text-gray-900 dark:text-white">
                        {test.test_name}
                      </td>
                      <td className="py-3 px-4 text-gray-600 dark:text-gray-400 max-w-xs">
                        {test.description}
                      </td>
                      <td className="py-3 px-4 text-center font-mono text-gray-800 dark:text-gray-200">
                        {(test.original_score * 100).toFixed(1)}%
                      </td>
                      <td className="py-3 px-4 text-center font-mono text-gray-800 dark:text-gray-200">
                        {(test.modified_score * 100).toFixed(1)}%
                      </td>
                      <td className={`py-3 px-4 text-center font-mono font-medium ${
                        Math.abs(test.score_change) < 0.20 ? 'text-emerald-600' : 'text-amber-600'
                      }`}>
                        {(test.score_change * 100).toFixed(1)}%
                      </td>
                      <td className="py-3 px-4 text-center">
                        {test.class_preserved ? (
                          <span className="inline-flex items-center text-emerald-600 font-semibold text-[11px]">
                            <Check className="w-3.5 h-3.5 mr-1" /> Preserved
                          </span>
                        ) : (
                          <span className="inline-flex items-center text-rose-600 font-semibold text-[11px]">
                            <XCircle className="w-3.5 h-3.5 mr-1" /> Flipped
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <span className={`inline-flex px-2 py-0.5 rounded text-[10px] font-bold ${
                          test.status === 'Passed'
                            ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                            : 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                        }`}>
                          {test.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="p-4 rounded-xl bg-amber-50/60 dark:bg-amber-950/30 border border-amber-100 dark:border-amber-900/40 text-xs text-amber-900 dark:text-amber-300">
              <strong>Findings:</strong> {shortcutRes.interpretation}
            </div>
          </div>
        ) : shortcutRes?.status === 'failed' ? (
          renderFailedView(shortcutRes, 'shortcut', 'Shortcut Stress-Tests')
        ) : (
          renderPendingView('shortcut', 'Shortcut', 'Shortcut-learning audits pending. Evaluates model invariance against watermark, border, noise, and frame artifacts.')
        )}
      </section>

      {/* 5. METHODOLOGY & SCIENTIFIC FOUNDATION ACCORDION */}
      <section className="bg-white dark:bg-gray-900 p-6 rounded-2xl shadow-sm border border-gray-200 dark:border-gray-800 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-gray-900 dark:text-white flex items-center gap-2">
            <HelpCircle className="w-5 h-5 text-indigo-600" />
            Reliability Methodology & Algorithmic Definitions
          </h2>
          <span className="text-xs text-gray-500">Peer-Review Standard Explanations</span>
        </div>

        <div className="divide-y divide-gray-100 dark:divide-gray-800">
          {/* Faithfulness Accordion */}
          <div className="py-3">
            <button
              onClick={() => toggleSection('faithfulness')}
              className="flex justify-between items-center w-full text-left font-medium text-sm text-gray-900 dark:text-white"
            >
              <span>How is Faithfulness Calculated Mathematically?</span>
              {expandedSections.faithfulness ? <ChevronUp className="w-4 h-4 text-gray-500" /> : <ChevronDown className="w-4 h-4 text-gray-500" />}
            </button>
            {expandedSections.faithfulness && (
              <div className="mt-3 text-xs text-gray-600 dark:text-gray-400 space-y-2 leading-relaxed bg-gray-50 dark:bg-gray-800/50 p-4 rounded-xl">
                <p>
                  Faithfulness evaluates whether an explanation truly reflects the internal features driving the model. We employ progressive region perturbation:
                </p>
                <div className="space-y-1 my-2">
                  <div className="text-[11px] font-semibold text-indigo-700 dark:text-indigo-400">1. Progressive Deletion AUC &amp; Confidence Drop:</div>
                  <MathFormula
                    block
                    math={`\\operatorname{AUC}_{\\mathrm{deletion}} = \\int_0^1 f\\!\\left(X_{\\mathrm{masked}}(t)\\right)\\,dt, \\qquad \\Delta f = f(X) - f\\!\\left(X_{\\mathrm{masked}}(1)\\right)`}
                  />
                  <div className="text-[11px] font-semibold text-indigo-700 dark:text-indigo-400 mt-2">2. Progressive Insertion AUC:</div>
                  <MathFormula
                    block
                    math={`\\operatorname{AUC}_{\\mathrm{insertion}} = \\int_0^1 f\\!\\left(X_{\\mathrm{inserted}}(t)\\right)\\,dt`}
                  />
                </div>
                <p>
                  A faithful explanation causes a monotonic drop in target-class prediction confidence as top salient pixels are neutralized with a neutral gray baseline (<MathFormula math="I = 128" />), and a monotonic recovery as they are restored from baseline.
                </p>
              </div>
            )}
          </div>

          {/* Stability Accordion */}
          <div className="py-3">
            <button
              onClick={() => toggleSection('stability')}
              className="flex justify-between items-center w-full text-left font-medium text-sm text-gray-900 dark:text-white"
            >
              <span>How is Perturbation Stability Measured?</span>
              {expandedSections.stability ? <ChevronUp className="w-4 h-4 text-gray-500" /> : <ChevronDown className="w-4 h-4 text-gray-500" />}
            </button>
            {expandedSections.stability && (
              <div className="mt-3 text-xs text-gray-600 dark:text-gray-400 space-y-2 leading-relaxed bg-gray-50 dark:bg-gray-800/50 p-4 rounded-xl">
                <p>
                  Stability assesses whether local stochastic noise alters the visual explanation. Controlled zero-mean Gaussian noise is injected into the normalized scan:
                </p>
                <MathFormula
                  block
                  math={`X_{\\mathrm{perturbed}} = \\operatorname{clip}\\!\\left(X + \\epsilon,\\; 0,\\; 255\\right), \\qquad \\epsilon \\sim \\mathcal{N}\\!\\left(0,\\, \\sigma^2 I\\right) \\quad (\\sigma = 0.05)`}
                />
                <MathFormula
                  block
                  math={`\\text{Stability Score} = \\frac{1}{N} \\sum_{i=1}^N \\operatorname{SSIM}\\!\\left(M_{\\mathrm{orig}},\\, M_{\\mathrm{pert}}^{(i)}\\right) \\qquad (N = 5\\text{ trials})`}
                />
                <p>
                  We compute Structural Similarity (SSIM) and Pearson correlation (<MathFormula math="\rho" />) between the original and perturbed attribution maps across 5 stochastic trials.
                </p>
                <p className="italic text-gray-500">
                  Notice: Numerical perturbation stability does not imply generalization across different MRI scanner manufacturers or slice orientations.
                </p>
              </div>
            )}
          </div>

          {/* Consistency Accordion */}
          <div className="py-3">
            <button
              onClick={() => toggleSection('consistency')}
              className="flex justify-between items-center w-full text-left font-medium text-sm text-gray-900 dark:text-white"
            >
              <span>Why Do Explanation Methods Disagree?</span>
              {expandedSections.consistency ? <ChevronUp className="w-4 h-4 text-gray-500" /> : <ChevronDown className="w-4 h-4 text-gray-500" />}
            </button>
            {expandedSections.consistency && (
              <div className="mt-3 text-xs text-gray-600 dark:text-gray-400 space-y-2 leading-relaxed bg-gray-50 dark:bg-gray-800/50 p-4 rounded-xl">
                <p>
                  Explainable AI techniques formalize visual attribution through distinct gradient weighting schemes:
                </p>
                <ul className="list-disc pl-5 space-y-1">
                  <li><strong>Grad-CAM:</strong> Traces first-order back-propagated gradients at <code>block5_conv3</code> to identify primary macroscopic receptive regions.</li>
                  <li><strong>Grad-CAM++:</strong> Employs second- and third-order weighted gradients to quantify pixel-wise contribution, resolving multiple lesions and fine sub-structures.</li>
                </ul>
                <div className="my-2 space-y-1">
                  <div className="text-[11px] font-semibold text-indigo-700 dark:text-indigo-400">Inter-Method Pearson Correlation &amp; Salient IoU:</div>
                  <MathFormula
                    block
                    math={`\\rho\\!\\left(M_1, M_2\\right) = \\frac{\\operatorname{Cov}(M_1, M_2)}{\\sigma_{M_1} \\sigma_{M_2}}, \\qquad \\operatorname{IoU}_{\\mathrm{top20\\%}} = \\frac{|S_1 \\cap S_2|}{|S_1 \\cup S_2|}`}
                  />
                </div>
                <p>
                  Where <MathFormula math="S_i = \{p \mid M_i(p) \ge P_{80}(M_i)\}" /> represents the top-20% salient pixel mask. Convergence confirms that first-order and higher-order gradient formulations localize the same anatomical region.
                </p>
              </div>
            )}
          </div>

          {/* Shortcut Learning Accordion */}
          <div className="py-3">
            <button
              onClick={() => toggleSection('shortcut')}
              className="flex justify-between items-center w-full text-left font-medium text-sm text-gray-900 dark:text-white"
            >
              <span>What Are Shortcut-Learning Audits?</span>
              {expandedSections.shortcut ? <ChevronUp className="w-4 h-4 text-gray-500" /> : <ChevronDown className="w-4 h-4 text-gray-500" />}
            </button>
            {expandedSections.shortcut && (
              <div className="mt-3 text-xs text-gray-600 dark:text-gray-400 space-y-2 leading-relaxed bg-gray-50 dark:bg-gray-800/50 p-4 rounded-xl">
                <p>
                  Shortcut learning occurs when a deep neural network learns spurious correlations rather than true pathology. Five stress tests isolate potential non-pathological biases:
                </p>
                <MathFormula
                  block
                  math={`\\Delta f_{\\mathrm{stress}} = f\\!\\left(X_{\\mathrm{stress}}\\right) - f(X), \\qquad \\text{Criterion: } \\operatorname{argmax} f\\!\\left(X_{\\mathrm{stress}}\\right) = \\operatorname{argmax} f(X) \\;\\land\\; |\\Delta f| < \\tau`}
                />
                <ul className="list-disc pl-5 space-y-1 mt-2">
                  <li><strong>Border &amp; Corner Sensitivity:</strong> Outer 10% perimeter masked (<MathFormula math="\tau = 0.25" />).</li>
                  <li><strong>Background Cleansing:</strong> Low-intensity ambient scanner noise zeroed (<MathFormula math="\tau = 0.20" />).</li>
                  <li><strong>Padding Shift:</strong> 5% margin padding &amp; aspect downsampling (<MathFormula math="\tau = 0.20" />).</li>
                  <li><strong>Radiometric Scaling:</strong> Pulse-sequence contrast scaled by +25% (<MathFormula math="\tau = 0.25" />).</li>
                  <li><strong>Synthetic Annotation:</strong> Hospital scanner metadata watermark stamp (<MathFormula math="\tau = 0.15" />).</li>
                </ul>
                <p className="mt-2">
                  These 5 audits systematically isolate non-pathological features to verify whether the diagnostic outcome remains invariant.
                </p>
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
};

export default ReliabilityPage;
