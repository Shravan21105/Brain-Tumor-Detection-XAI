import React, { useState, useEffect } from 'react';
import { 
  Sparkles, 
  BookOpen, 
  AlertTriangle, 
  CheckCircle2, 
  ExternalLink, 
  Search, 
  Info, 
  RefreshCw, 
  X, 
  FileText,
  Activity,
  Scale,
  Crosshair
} from 'lucide-react';
import type { Analysis, ScientificExplanation, AnatomicalContextData } from '../../types';
import { analysisService } from '../../services/analysisService';

interface ScientificExplanationEngineProps {
  analysis: Analysis;
  selectedTargetClassIdx: number;
  onRefreshAll?: () => void;
}

const CLASS_NAMES = ['pituitary', 'glioma', 'meningioma', 'notumor'];
const CLASS_LABELS: Record<string, string> = {
  pituitary: 'Pituitary Tumor',
  glioma: 'Glioma',
  meningioma: 'Meningioma',
  notumor: 'No Tumor'
};

const CLASS_COLORS: Record<string, { bg: string; text: string; bar: string; border: string }> = {
  glioma: { 
    bg: 'bg-rose-50 dark:bg-rose-950/40', 
    text: 'text-rose-700 dark:text-rose-300', 
    bar: 'bg-rose-500', 
    border: 'border-rose-200 dark:border-rose-800' 
  },
  meningioma: { 
    bg: 'bg-violet-50 dark:bg-violet-950/40', 
    text: 'text-violet-700 dark:text-violet-300', 
    bar: 'bg-violet-500', 
    border: 'border-violet-200 dark:border-violet-800' 
  },
  pituitary: { 
    bg: 'bg-amber-50 dark:bg-amber-950/40', 
    text: 'text-amber-700 dark:text-amber-300', 
    bar: 'bg-amber-500', 
    border: 'border-amber-200 dark:border-amber-800' 
  },
  notumor: { 
    bg: 'bg-emerald-50 dark:bg-emerald-950/40', 
    text: 'text-emerald-700 dark:text-emerald-300', 
    bar: 'bg-emerald-500', 
    border: 'border-emerald-200 dark:border-emerald-800' 
  }
};

export const ScientificExplanationEngine: React.FC<ScientificExplanationEngineProps> = ({
  analysis,
  selectedTargetClassIdx,
  onRefreshAll
}) => {
  const [explanation, setExplanation] = useState<ScientificExplanation | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  // Search & Filter for Medical References (Section C)
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [filteredContext, setFilteredContext] = useState<AnatomicalContextData | null>(null);

  // Evidence Table Search & Filter
  const [tableFilter, setTableFilter] = useState<string>('all');
  const [tableSearch, setTableSearch] = useState<string>('');

  useEffect(() => {
    loadExplanation();
  }, [analysis.id, selectedTargetClassIdx]);

  const loadExplanation = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await analysisService.getScientificExplanation(analysis.id, selectedTargetClassIdx);
      setExplanation(data);
      setFilteredContext(data.anatomical_context);
    } catch (err: any) {
      setError(err.response?.data?.detail || err.message || 'Failed to load scientific explanation.');
    } finally {
      setLoading(false);
    }
  };

  const handleRefresh = async () => {
    try {
      setRefreshing(true);
      setError(null);
      const data = await analysisService.refreshScientificExplanation(analysis.id, selectedTargetClassIdx);
      setExplanation(data);
      setFilteredContext(data.anatomical_context);
      if (onRefreshAll) onRefreshAll();
    } catch (err: any) {
      setError(err.response?.data?.detail || err.message || 'Failed to refresh scientific explanation.');
    } finally {
      setRefreshing(false);
    }
  };

  const handleReferenceSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!explanation) return;
    try {
      const className = explanation.predicted_class || analysis.predicted_class || 'meningioma';
      const data = await analysisService.getMedicalReferences(className, searchQuery);
      setFilteredContext(data);
    } catch (err) {
      console.error('Failed to filter references:', err);
    }
  };

  const handleClearReferenceSearch = () => {
    setSearchQuery('');
    if (explanation) {
      setFilteredContext(explanation.anatomical_context);
    }
  };

  if (loading && !explanation) {
    return (
      <div className="bg-white dark:bg-gray-900 border border-indigo-100 dark:border-indigo-950/60 rounded-3xl p-12 text-center space-y-4 shadow-sm">
        <div className="w-12 h-12 border-3 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto" />
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Synthesizing Scientific Explanation Engine</h3>
        <p className="text-sm text-gray-500 dark:text-gray-400 max-w-lg mx-auto">
          Extracting spatial feature gradients, measuring concentration indices, verifying medical literature citations, and constructing evidence table...
        </p>
      </div>
    );
  }

  if (error && !explanation) {
    return (
      <div className="bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 rounded-3xl p-8 text-center space-y-4">
        <AlertTriangle className="w-10 h-10 text-rose-600 mx-auto" />
        <h3 className="text-lg font-semibold text-rose-900 dark:text-rose-200">Scientific Engine Unavailable</h3>
        <p className="text-sm text-rose-700 dark:text-rose-300 max-w-md mx-auto">{error}</p>
        <button
          onClick={loadExplanation}
          className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white text-sm font-medium rounded-xl shadow-sm transition"
        >
          Retry Scientific Synthesis
        </button>
      </div>
    );
  }

  if (!explanation) return null;

  const targetClassKey = (explanation.predicted_class || 'meningioma').toLowerCase().replace(' ', '');
  const classStyles = CLASS_COLORS[targetClassKey] || CLASS_COLORS.meningioma;
  const targetClassLabel = CLASS_LABELS[targetClassKey] || explanation.predicted_class;

  // Filter evidence table rows
  const filteredTableRows = explanation.evidence_table.filter(row => {
    const matchesSearch = 
      row.observation.toLowerCase().includes(tableSearch.toLowerCase()) ||
      row.evidence_source.toLowerCase().includes(tableSearch.toLowerCase()) ||
      row.actual_result.toLowerCase().includes(tableSearch.toLowerCase()) ||
      row.interpretation.toLowerCase().includes(tableSearch.toLowerCase());

    if (!matchesSearch) return false;
    if (tableFilter === 'all') return true;
    if (tableFilter === 'xai') return row.observation.toLowerCase().includes('cam');
    if (tableFilter === 'audits') return row.observation.toLowerCase().includes('faithfulness') || row.observation.toLowerCase().includes('stability') || row.observation.toLowerCase().includes('shortcut');
    if (tableFilter === 'anatomy') return row.observation.toLowerCase().includes('anatomical') || row.observation.toLowerCase().includes('medical');
    return true;
  });

  return (
    <div className="space-y-8 animate-fadeIn">
      {/* Title & Engine Control Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-blue-700 via-indigo-700 to-purple-800 p-8 text-white shadow-xl">
        <div className="absolute top-0 right-0 -mt-12 -mr-12 w-96 h-96 bg-white/10 rounded-full blur-3xl pointer-events-none" />
        <div className="relative z-10 flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6">
          <div className="space-y-2 max-w-3xl">
            <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-white/15 backdrop-blur-md text-xs font-semibold uppercase tracking-wider text-blue-100">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Scientific Explanation & Anatomy Engine</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Anatomy-Aware Evidence & Literature Synthesis
            </h2>
            <p className="text-sm text-blue-100/90 leading-relaxed">
              Transparently answers what VGG16 predicted, where model evidence concentrated, what peer-reviewed neuro-oncology literature describes, and whether spatial concordance can be verified.
            </p>
          </div>
          <div className="flex items-center space-x-3">
            <button
              onClick={handleRefresh}
              disabled={refreshing}
              className="inline-flex items-center space-x-2 px-4 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 backdrop-blur-md border border-white/20 text-white text-sm font-semibold shadow-sm transition active:scale-95 disabled:opacity-50"
              title="Re-quantify spatial heatmaps and refresh evidence table"
            >
              <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
              <span>{refreshing ? 'Synthesizing...' : 'Re-Quantify Evidence'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* SECTION A: Prediction Summary */}
      <section className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-3xl p-6 sm:p-8 shadow-sm space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-gray-100 dark:border-gray-800">
          <div className="space-y-1">
            <span className="text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
              Section A &bull; Model Classification
            </span>
            <h3 className="text-xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
              <Scale className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
              Prediction Summary & Softmax Distribution
            </h3>
          </div>
          <div className="flex items-center space-x-3">
            <span className="text-xs text-gray-500 dark:text-gray-400">Model:</span>
            <span className="px-3 py-1 rounded-full bg-gray-100 dark:bg-gray-800 text-xs font-semibold text-gray-700 dark:text-gray-300">
              {explanation.model_name} (v{explanation.model_version || '1.0.0'})
            </span>
          </div>
        </div>

        {/* Prediction Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Top Prediction Card */}
          <div className={`p-6 rounded-2xl border ${classStyles.border} ${classStyles.bg} flex flex-col justify-between space-y-4`}>
            <div>
              <div className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                Top Model Prediction
              </div>
              <div className="text-2xl font-extrabold text-gray-900 dark:text-white mt-1">
                {targetClassLabel}
              </div>
            </div>
            <div className="space-y-1">
              <div className="flex justify-between items-baseline">
                <span className="text-xs text-gray-600 dark:text-gray-400 font-medium">Model Probability:</span>
                <span className="text-xl font-black text-indigo-600 dark:text-indigo-400">
                  {(explanation.predicted_probability * 100).toFixed(2)}%
                </span>
              </div>
              <div className="w-full bg-gray-200 dark:bg-gray-700 h-2 rounded-full overflow-hidden">
                <div 
                  className={`h-full ${classStyles.bar} transition-all duration-500`}
                  style={{ width: `${Math.min(100, explanation.predicted_probability * 100)}%` }}
                />
              </div>
            </div>
          </div>

          {/* Probability Margin Card */}
          <div className="p-6 rounded-2xl border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-900/60 flex flex-col justify-between space-y-4">
            <div>
              <div className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                Top-Two Class Margin
              </div>
              <div className="text-2xl font-extrabold text-gray-900 dark:text-white mt-1">
                {(explanation.top_margin * 100).toFixed(2)}%
              </div>
            </div>
            <p className="text-xs text-gray-600 dark:text-gray-400">
              {explanation.top_margin > 0.30 
                ? 'High classification margin indicates strong separation between the top two candidate classes.' 
                : 'Narrow probability margin indicates potential borderline ambiguity between top categories.'}
            </p>
          </div>

          {/* Audit Timestamp & ID */}
          <div className="p-6 rounded-2xl border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-900/60 flex flex-col justify-between space-y-4">
            <div>
              <div className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                Analysis Provenance
              </div>
              <div className="text-xs font-mono text-gray-800 dark:text-gray-200 truncate mt-1">
                ID: {analysis.id}
              </div>
              <div className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                Image: {analysis.original_filename}
              </div>
            </div>
            <div className="flex items-center space-x-2 text-xs text-emerald-600 dark:text-emerald-400 font-medium">
              <CheckCircle2 className="w-4 h-4" />
              <span>Full Precision Quantified</span>
            </div>
          </div>
        </div>

        {/* 4-Class Probability Bars */}
        <div className="space-y-3 pt-2">
          <div className="text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-400">
            Probability Distribution Across Trained Classes
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {CLASS_NAMES.map((cName) => {
              const prob = explanation.class_probabilities[cName] ?? 0;
              const isSelected = cName === targetClassKey;
              const cStyle = CLASS_COLORS[cName] || CLASS_COLORS.meningioma;
              return (
                <div 
                  key={cName}
                  className={`p-4 rounded-xl border transition-all ${
                    isSelected 
                      ? `${cStyle.border} ${cStyle.bg} ring-2 ring-indigo-500/20 shadow-sm` 
                      : 'border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900'
                  }`}
                >
                  <div className="flex justify-between items-center text-xs font-semibold mb-1">
                    <span className="text-gray-800 dark:text-gray-200">{CLASS_LABELS[cName]}</span>
                    <span className={isSelected ? 'text-indigo-600 dark:text-indigo-400 font-bold' : 'text-gray-500'}>
                      {(prob * 100).toFixed(2)}%
                    </span>
                  </div>
                  <div className="w-full bg-gray-100 dark:bg-gray-800 h-1.5 rounded-full overflow-hidden">
                    <div 
                      className={`h-full ${cStyle.bar}`}
                      style={{ width: `${Math.min(100, prob * 100)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Softmax Calibration Disclaimer Note */}
        <div className="flex items-start space-x-3 p-4 rounded-2xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900 text-xs text-amber-900 dark:text-amber-200">
          <Info className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
          <div>
            <span className="font-bold">Medical Informatics Notice on Softmax Probabilities:</span>
            <span className="ml-1 text-amber-800 dark:text-amber-300">
              The assigned percentages represent mathematical softmax normalization over a closed four-class set. They do not constitute clinically calibrated Bayesian diagnostic probabilities of disease, nor do they rule out pathologies outside the training distribution.
            </span>
          </div>
        </div>
      </section>

      {/* SECTION B: What the Model Focused On */}
      <section className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-3xl p-6 sm:p-8 shadow-sm space-y-6">
        <div className="space-y-1 pb-6 border-b border-gray-100 dark:border-gray-800">
          <span className="text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
            Section B &bull; Spatial Attribution Analysis
          </span>
          <h3 className="text-xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
            <Crosshair className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
            What Influenced This Prediction?
          </h3>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Authentic spatial quantification derived from genuine gradient and surrogate attribution maps.
          </p>
        </div>

        {/* Spatial Metrics Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Prominent Quadrant */}
          <div className="p-5 rounded-2xl border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-900/60 space-y-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
              Primary Activation Region
            </span>
            <div className="text-sm font-bold text-gray-900 dark:text-white leading-snug">
              {explanation.xai_observations.gradcam?.prominent_quadrant || 'Region Quantified'}
            </div>
            <div className="text-xs font-mono text-indigo-600 dark:text-indigo-400">
              Centroid: [{explanation.xai_observations.gradcam?.centroid_coordinates?.join(', ') || 'N/A'}]
            </div>
          </div>

          {/* Concentration Pattern */}
          <div className="p-5 rounded-2xl border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-900/60 space-y-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
              Focus Compactness
            </span>
            <div className="text-sm font-bold text-gray-900 dark:text-white capitalize">
              {explanation.xai_observations.gradcam?.concentration_type?.replace('_', ' ') || 'Quantified'}
            </div>
            <div className="text-xs text-gray-600 dark:text-gray-400">
              {((explanation.xai_observations.gradcam?.energy_concentration_ratio ?? 0) * 100).toFixed(1)}% energy in top 20% area
            </div>
          </div>

          {/* Border / Edge Attention */}
          <div className="p-5 rounded-2xl border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-900/60 space-y-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
              Scan Perimeter Reliance
            </span>
            <div className="text-sm font-bold text-gray-900 dark:text-white">
              {((explanation.xai_observations.gradcam?.background_attention_ratio ?? 0) * 100).toFixed(1)}% Outer Border
            </div>
            <div className="text-xs text-gray-600 dark:text-gray-400">
              {(explanation.xai_observations.gradcam?.background_attention_ratio ?? 0) < 0.20
                ? 'Minimal edge artifact reliance'
                : 'Elevated border sensitivity detected'}
            </div>
          </div>

          {/* Cross-Method Consistency */}
          <div className="p-5 rounded-2xl border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-900/60 space-y-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
              Grad-CAM vs Grad-CAM++
            </span>
            <div className="text-sm font-bold text-gray-900 dark:text-white">
              Spatial Concordance
            </div>
            <div className="text-xs text-gray-600 dark:text-gray-400 line-clamp-2">
              {explanation.xai_observations.inter_method_agreement}
            </div>
          </div>
        </div>

        {/* Method Science Explanations */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
          <div className="p-4 rounded-xl bg-blue-50/50 dark:bg-blue-950/20 border border-blue-100 dark:border-blue-900/40 text-xs space-y-1">
            <div className="font-bold text-blue-900 dark:text-blue-200">Grad-CAM (Primary Visualization)</div>
            <p className="text-blue-800 dark:text-blue-300">
              Computes 1st-order gradients of class logits flowing into block5_conv3 feature maps to weight discriminative visual regions across the cranial anatomy.
            </p>
          </div>
          <div className="p-4 rounded-xl bg-purple-50/50 dark:bg-purple-950/20 border border-purple-100 dark:border-purple-900/40 text-xs space-y-1">
            <div className="font-bold text-purple-900 dark:text-purple-200">Grad-CAM++ (Secondary Refinement)</div>
            <p className="text-purple-800 dark:text-purple-300">
              Employs second- and third-order positive partial derivative weighting (Chattopadhay et al.) to resolve multi-focal features and sub-structure boundaries with pixel-level precision.
            </p>
          </div>
        </div>

        {/* Terminology Warning */}
        <div className="text-xs text-gray-500 dark:text-gray-400 italic bg-gray-50 dark:bg-gray-800/40 p-3 rounded-xl border border-gray-200 dark:border-gray-800">
          <span className="font-semibold text-gray-700 dark:text-gray-300">Scientific Distinction:</span> Highlighted spatial regions reflect high model feature attribution (&ldquo;model-evidence regions&rdquo;) and must not be conflated with independently verified anatomical lesion boundaries.
        </div>
      </section>

      {/* SECTION C: Anatomical Context & Medical Literature */}
      <section className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-3xl p-6 sm:p-8 shadow-sm space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-gray-100 dark:border-gray-800">
          <div className="space-y-1">
            <span className="text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
              Section C &bull; Clinical Reference Catalogue
            </span>
            <h3 className="text-xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
              Anatomical Context & Verified Medical Literature
            </h3>
            <p className="text-sm text-gray-500 dark:text-gray-400">
              Curated neuro-oncology background facts from NCI, NINDS, and peer-reviewed neuroradiology consortia.
            </p>
          </div>

          {/* Research References Search Bar */}
          <form onSubmit={handleReferenceSearch} className="flex items-center space-x-2">
            <div className="relative">
              <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search literature references..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9 pr-3 py-1.5 text-xs rounded-xl border border-gray-300 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-indigo-500 w-56 sm:w-64"
              />
            </div>
            {searchQuery && (
              <button
                type="button"
                onClick={handleClearReferenceSearch}
                className="p-1.5 rounded-lg text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800"
                title="Clear search"
              >
                <X className="w-4 h-4" />
              </button>
            )}
            <button
              type="submit"
              className="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-medium shadow-sm transition"
            >
              Filter
            </button>
          </form>
        </div>

        {/* Anatomical Profile Overview */}
        {filteredContext && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="p-5 rounded-2xl bg-indigo-50/60 dark:bg-indigo-950/30 border border-indigo-100 dark:border-indigo-900/40 space-y-2">
              <div className="text-xs font-bold uppercase tracking-wider text-indigo-700 dark:text-indigo-300">
                Biological Origin
              </div>
              <p className="text-xs text-indigo-950 dark:text-indigo-200 leading-relaxed font-medium">
                {filteredContext.organ_tissue_origin}
              </p>
            </div>

            <div className="p-5 rounded-2xl bg-violet-50/60 dark:bg-violet-950/30 border border-violet-100 dark:border-violet-900/40 space-y-2">
              <div className="text-xs font-bold uppercase tracking-wider text-violet-700 dark:text-violet-300">
                Axial Relationship
              </div>
              <p className="text-xs text-violet-950 dark:text-violet-200 leading-relaxed font-medium">
                {filteredContext.axial_relationship}
              </p>
            </div>

            <div className="p-5 rounded-2xl bg-blue-50/60 dark:bg-blue-950/30 border border-blue-100 dark:border-blue-900/40 space-y-2">
              <div className="text-xs font-bold uppercase tracking-wider text-blue-700 dark:text-blue-300">
                Typical Anatomical Distribution
              </div>
              <p className="text-xs text-blue-950 dark:text-blue-200 leading-relaxed font-medium">
                {filteredContext.typical_distribution}
              </p>
            </div>
          </div>
        )}

        {/* Radiological Considerations Card */}
        {filteredContext && (
          <div className="p-5 rounded-2xl bg-gray-50 dark:bg-gray-800/40 border border-gray-200 dark:border-gray-800 space-y-2">
            <div className="text-xs font-bold uppercase tracking-wider text-gray-700 dark:text-gray-300">
              Radiological Diagnostic Considerations
            </div>
            <p className="text-xs text-gray-600 dark:text-gray-400 leading-relaxed">
              {filteredContext.radiological_considerations}
            </p>
          </div>
        )}

        {/* Verified References Cards */}
        <div className="space-y-3">
          <div className="text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-400 flex items-center justify-between">
            <span>Verified Source Citations ({filteredContext?.verified_references?.length ?? 0})</span>
            <span className="text-[11px] font-normal text-gray-500">Live verified external links</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {filteredContext?.verified_references?.map((ref, idx) => (
              <div 
                key={idx}
                className="p-5 rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 flex flex-col justify-between space-y-3 hover:border-indigo-300 dark:hover:border-indigo-700 transition"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-indigo-50 dark:bg-indigo-950/80 text-indigo-700 dark:text-indigo-300">
                      {ref.organization}
                    </span>
                    <span className="text-[10px] text-gray-400">Rev: {ref.publication_or_review_date}</span>
                  </div>
                  <h4 className="text-xs font-bold text-gray-900 dark:text-white leading-snug">
                    {ref.title}
                  </h4>
                  <p className="text-[11px] text-gray-600 dark:text-gray-400 italic leading-relaxed">
                    &ldquo;{ref.key_claim}&rdquo;
                  </p>
                </div>
                <a
                  href={ref.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center space-x-1 text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:text-indigo-800 dark:hover:text-indigo-300 pt-2 border-t border-gray-100 dark:border-gray-800"
                >
                  <span>Read Primary Source ({ref.source_name})</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            ))}
          </div>
        </div>

        {/* Patient Distinction Note */}
        <div className="p-4 rounded-2xl bg-indigo-50/50 dark:bg-indigo-950/20 border border-indigo-100 dark:border-indigo-900/40 text-xs text-indigo-900 dark:text-indigo-200">
          <span className="font-bold">Epistemic Clarity:</span> The medical facts above are established general scientific knowledge and must NOT be presented as discoveries made by the VGG16 model or verified radiological findings for this specific patient.
        </div>
      </section>

      {/* SECTION D: Human-Readable Case Explanation */}
      <section className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-3xl p-6 sm:p-8 shadow-sm space-y-6">
        <div className="space-y-1 pb-6 border-b border-gray-100 dark:border-gray-800">
          <span className="text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
            Section D &bull; Synthesis Narrative
          </span>
          <h3 className="text-xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
            <FileText className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
            Explanation in Simple Language
          </h3>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Multi-dimensional narrative translating model evidence, medical literature, and reliability into accessible scientific language.
          </p>
        </div>

        <div className="space-y-4">
          {/* 1. What the model predicted */}
          <div className="p-5 rounded-2xl bg-gray-50 dark:bg-gray-800/40 border border-gray-200 dark:border-gray-800 space-y-1.5">
            <div className="flex items-center space-x-2 text-xs font-bold text-indigo-700 dark:text-indigo-300">
              <span className="w-5 h-5 rounded-full bg-indigo-100 dark:bg-indigo-900/60 flex items-center justify-center text-[11px]">1</span>
              <span>What the Model Predicted</span>
            </div>
            <p className="text-xs text-gray-700 dark:text-gray-300 leading-relaxed pl-7">
              {explanation.human_explanation.prediction}
            </p>
          </div>

          {/* 2. What the heatmaps show */}
          <div className="p-5 rounded-2xl bg-gray-50 dark:bg-gray-800/40 border border-gray-200 dark:border-gray-800 space-y-1.5">
            <div className="flex items-center space-x-2 text-xs font-bold text-indigo-700 dark:text-indigo-300">
              <span className="w-5 h-5 rounded-full bg-indigo-100 dark:bg-indigo-900/60 flex items-center justify-center text-[11px]">2</span>
              <span>What the Heatmaps Show</span>
            </div>
            <p className="text-xs text-gray-700 dark:text-gray-300 leading-relaxed pl-7">
              {explanation.human_explanation.model_evidence}
            </p>
          </div>

          {/* 3. What medical literature says */}
          <div className="p-5 rounded-2xl bg-gray-50 dark:bg-gray-800/40 border border-gray-200 dark:border-gray-800 space-y-1.5">
            <div className="flex items-center space-x-2 text-xs font-bold text-indigo-700 dark:text-indigo-300">
              <span className="w-5 h-5 rounded-full bg-indigo-100 dark:bg-indigo-900/60 flex items-center justify-center text-[11px]">3</span>
              <span>What Medical Literature Says</span>
            </div>
            <p className="text-xs text-gray-700 dark:text-gray-300 leading-relaxed pl-7">
              {explanation.human_explanation.medical_context}
            </p>
          </div>

          {/* 4. How the two compare */}
          <div className="p-5 rounded-2xl bg-gray-50 dark:bg-gray-800/40 border border-gray-200 dark:border-gray-800 space-y-1.5">
            <div className="flex items-center space-x-2 text-xs font-bold text-indigo-700 dark:text-indigo-300">
              <span className="w-5 h-5 rounded-full bg-indigo-100 dark:bg-indigo-900/60 flex items-center justify-center text-[11px]">4</span>
              <span>How the Two Compare</span>
            </div>
            <p className="text-xs text-gray-700 dark:text-gray-300 leading-relaxed pl-7">
              {explanation.human_explanation.comparison}
            </p>
          </div>

          {/* 5. How much confidence to place in the explanation */}
          <div className="p-5 rounded-2xl bg-gray-50 dark:bg-gray-800/40 border border-gray-200 dark:border-gray-800 space-y-1.5">
            <div className="flex items-center space-x-2 text-xs font-bold text-indigo-700 dark:text-indigo-300">
              <span className="w-5 h-5 rounded-full bg-indigo-100 dark:bg-indigo-900/60 flex items-center justify-center text-[11px]">5</span>
              <span>How Much Confidence to Place in the Explanation</span>
            </div>
            <p className="text-xs text-gray-700 dark:text-gray-300 leading-relaxed pl-7">
              {explanation.human_explanation.reliability}
            </p>
          </div>

          {/* 6. Important limitations */}
          <div className="p-5 rounded-2xl bg-rose-50/40 dark:bg-rose-950/20 border border-rose-100 dark:border-rose-900/40 space-y-1.5">
            <div className="flex items-center space-x-2 text-xs font-bold text-rose-700 dark:text-rose-300">
              <span className="w-5 h-5 rounded-full bg-rose-100 dark:bg-rose-900/60 flex items-center justify-center text-[11px]">6</span>
              <span>Important Limitations & Research Scope</span>
            </div>
            <p className="text-xs text-rose-900 dark:text-rose-200 leading-relaxed pl-7">
              {explanation.human_explanation.limitations}
            </p>
          </div>
        </div>
      </section>

      {/* SECTION E: Explanation Evidence Table */}
      <section className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-3xl p-6 sm:p-8 shadow-sm space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-gray-100 dark:border-gray-800">
          <div className="space-y-1">
            <span className="text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
              Section E &bull; Audit & Evidence Matrix
            </span>
            <h3 className="text-xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
              <Activity className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
              Scientific Evidence Matrix
            </h3>
            <p className="text-sm text-gray-500 dark:text-gray-400">
              Granular traceability linking every observation directly to its evidence source, actual calculation, and scientific caveat.
            </p>
          </div>

          {/* Filters & Table Search */}
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center bg-gray-100 dark:bg-gray-800 p-1 rounded-xl text-xs">
              {['all', 'xai', 'audits', 'anatomy'].map(f => (
                <button
                  key={f}
                  onClick={() => setTableFilter(f)}
                  className={`px-3 py-1 rounded-lg font-semibold capitalize transition ${
                    tableFilter === f 
                      ? 'bg-white dark:bg-gray-700 text-indigo-600 dark:text-indigo-300 shadow-xs' 
                      : 'text-gray-600 dark:text-gray-400 hover:text-gray-900'
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-gray-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search table..."
                value={tableSearch}
                onChange={e => setTableSearch(e.target.value)}
                className="pl-8 pr-2.5 py-1 text-xs rounded-lg border border-gray-300 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 w-36"
              />
            </div>
          </div>
        </div>

        {/* Responsive Table */}
        <div className="overflow-x-auto rounded-2xl border border-gray-200 dark:border-gray-800">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-gray-50 dark:bg-gray-800/70 border-b border-gray-200 dark:border-gray-800 text-gray-700 dark:text-gray-300">
                <th className="py-3 px-4 font-bold uppercase tracking-wider text-[11px]">Observation</th>
                <th className="py-3 px-4 font-bold uppercase tracking-wider text-[11px]">Evidence Source</th>
                <th className="py-3 px-4 font-bold uppercase tracking-wider text-[11px]">Actual Result</th>
                <th className="py-3 px-4 font-bold uppercase tracking-wider text-[11px]">Interpretation</th>
                <th className="py-3 px-4 font-bold uppercase tracking-wider text-[11px]">Limitations</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
              {filteredTableRows.map((row, idx) => (
                <tr key={idx} className="hover:bg-gray-50/50 dark:hover:bg-gray-800/40 transition">
                  <td className="py-3 px-4 font-semibold text-gray-900 dark:text-white whitespace-nowrap">
                    {row.observation}
                  </td>
                  <td className="py-3 px-4 text-gray-500 dark:text-gray-400">
                    {row.evidence_source}
                  </td>
                  <td className="py-3 px-4 font-mono font-medium text-indigo-600 dark:text-indigo-400">
                    {row.actual_result}
                  </td>
                  <td className="py-3 px-4 text-gray-700 dark:text-gray-300 max-w-xs">
                    {row.interpretation}
                  </td>
                  <td className="py-3 px-4 text-gray-500 dark:text-gray-400 text-[11px] max-w-xs">
                    {row.limitations}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};

export default ScientificExplanationEngine;
