import React, { useEffect, useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { analysisService } from '../services/analysisService';
import type { AnalysisSummary } from '../types';
import { 
  Trash2, Calendar, AlertCircle, Loader2, Download, Eye, 
  TrendingUp, Search, Filter, Brain, CheckCircle2 
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { formatISTDate, formatISTTime } from '../utils/dateUtils';

const HistoryPage: React.FC = () => {
  const [analyses, setAnalyses] = useState<AnalysisSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [totalCount, setTotalCount] = useState(0);
  const [completedCount, setCompletedCount] = useState(0);

  // Search and filter state
  const [searchQuery, setSearchQuery] = useState('');
  const [classFilter, setClassFilter] = useState('all');

  // Delete modal state
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    loadHistory();
  }, []);

  const loadHistory = async () => {
    try {
      setLoading(true);
      const data = await analysisService.getHistory();
      setAnalyses(data.analyses);
      setTotalCount(data.total_count);
      setCompletedCount(data.completed_count);
      setError(null);
    } catch (err: any) {
      setError('Failed to load past analysis records.');
    } finally {
      setLoading(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTargetId) return;
    try {
      setIsDeleting(true);
      await analysisService.deleteAnalysis(deleteTargetId);
      setDeleteTargetId(null);
      await loadHistory();
    } catch (err: any) {
      alert('Failed to delete analysis: ' + (err.response?.data?.detail || err.message));
    } finally {
      setIsDeleting(false);
    }
  };

  const handleDownloadReport = (analysisId: string) => {
    const url = analysisService.getReportDownloadUrl(analysisId);
    window.open(url, '_blank');
  };

  const filteredAnalyses = useMemo(() => {
    return analyses.filter((item) => {
      const matchesSearch = 
        item.original_filename.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (item.predicted_class && item.predicted_class.toLowerCase().includes(searchQuery.toLowerCase()));

      const matchesClass = 
        classFilter === 'all' || 
        (item.predicted_class && item.predicted_class.toLowerCase() === classFilter.toLowerCase());

      return matchesSearch && matchesClass;
    });
  }, [analyses, searchQuery, classFilter]);

  const tumorCount = useMemo(() => {
    return analyses.filter(a => a.predicted_class && a.predicted_class !== 'notumor').length;
  }, [analyses]);

  if (loading) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center space-y-3">
        <Loader2 className="w-10 h-10 text-blue-600 animate-spin" />
        <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Loading Archive...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-12">
        <div className="p-6 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 flex items-center space-x-4">
          <AlertCircle className="w-8 h-8 text-rose-600 dark:text-rose-400 shrink-0" />
          <div className="space-y-1">
            <h3 className="text-sm font-bold text-rose-900 dark:text-rose-100">{error}</h3>
            <button onClick={loadHistory} className="btn-secondary text-xs py-1.5 px-3">
              Retry Connection
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Header */}
      <div className="space-y-2">
        <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-blue-50 dark:bg-blue-950/60 border border-blue-200/80 dark:border-blue-800/80 text-blue-700 dark:text-blue-300 text-xs font-semibold">
          <Calendar className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
          <span>PostgreSQL Analytical Archive</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight">
          Analysis Records History
        </h1>
        <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400 max-w-3xl">
          Review, filter, inspect visual explanations, download scientific PDF reports, and manage all persistent brain MRI evaluations.
        </p>
      </div>

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
        <div className="p-5 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-sm flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Total Scans Stored</span>
            <p className="text-3xl font-black text-slate-900 dark:text-white">{totalCount}</p>
          </div>
          <div className="w-12 h-12 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center">
            <Brain className="w-6 h-6" />
          </div>
        </div>

        <div className="p-5 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-sm flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Inference Completed</span>
            <p className="text-3xl font-black text-emerald-600 dark:text-emerald-400">{completedCount}</p>
          </div>
          <div className="w-12 h-12 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
            <CheckCircle2 className="w-6 h-6" />
          </div>
        </div>

        <div className="p-5 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-sm flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Tumor Detections</span>
            <p className="text-3xl font-black text-indigo-600 dark:text-indigo-400">{tumorCount}</p>
          </div>
          <div className="w-12 h-12 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
            <TrendingUp className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* Search and Filters Toolbar */}
      <div className="p-4 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col sm:flex-row gap-3 items-center justify-between">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by filename or ID..."
            className="w-full pl-9 pr-4 py-2 rounded-xl text-xs font-medium bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <div className="flex items-center space-x-2 w-full sm:w-auto">
          <Filter className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          <select
            value={classFilter}
            onChange={(e) => setClassFilter(e.target.value)}
            className="px-3 py-2 rounded-xl text-xs font-medium bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 w-full sm:w-auto"
          >
            <option value="all">All Diagnoses</option>
            <option value="glioma">Glioma</option>
            <option value="meningioma">Meningioma</option>
            <option value="pituitary">Pituitary</option>
            <option value="notumor">No Tumor</option>
          </select>
        </div>
      </div>

      {/* Empty State */}
      {filteredAnalyses.length === 0 && (
        <div className="p-12 rounded-3xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 text-center space-y-4">
          <div className="w-16 h-16 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-400 mx-auto flex items-center justify-center">
            <Calendar className="w-8 h-8" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">No Analysis Records Match</h3>
            <p className="text-xs text-slate-500 mt-1">
              {searchQuery || classFilter !== 'all' ? 'Try adjusting your search criteria.' : 'Upload your first brain MRI scan to start building history.'}
            </p>
          </div>
          <Link to="/analyze" className="btn-primary text-xs">
            <span>Analyse Brain MRI</span>
          </Link>
        </div>
      )}

      {/* History Records Table */}
      {filteredAnalyses.length > 0 && (
        <div className="rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-900/60 border-b border-slate-200 dark:border-slate-800 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  <th className="py-3.5 px-5">Cranial MRI Scan</th>
                  <th className="py-3.5 px-5">Timestamp</th>
                  <th className="py-3.5 px-5">VGG16 Prediction</th>
                  <th className="py-3.5 px-5">Confidence</th>
                  <th className="py-3.5 px-5">Status</th>
                  <th className="py-3.5 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 text-xs">
                {filteredAnalyses.map((analysis) => {
                  const isHealthy = analysis.predicted_class === 'notumor';
                  return (
                    <tr
                      key={analysis.id}
                      className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <td className="py-3.5 px-5">
                        <div className="font-bold text-slate-900 dark:text-white truncate max-w-xs" title={analysis.original_filename}>
                          {analysis.original_filename}
                        </div>
                        <div className="text-[10px] font-mono text-slate-400">
                          ID: {analysis.id.slice(0, 8)}
                        </div>
                      </td>

                      <td className="py-3.5 px-5 text-slate-600 dark:text-slate-400 whitespace-nowrap">
                        {formatISTDate(analysis.created_at)}{' '}
                        <span className="text-[10px] text-slate-400 font-mono">({formatISTTime(analysis.created_at)})</span>
                      </td>

                      <td className="py-3.5 px-5">
                        <span className={`inline-flex px-2 py-0.5 rounded-md font-semibold capitalize text-[11px] ${
                          isHealthy 
                            ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800' 
                            : 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800'
                        }`}>
                          {analysis.predicted_class?.replace('notumor', 'No Tumor') || 'Unknown'}
                        </span>
                      </td>

                      <td className="py-3.5 px-5 font-mono text-slate-900 dark:text-white font-semibold">
                        {analysis.confidence ? `${(analysis.confidence * 100).toFixed(1)}%` : '—'}
                      </td>

                      <td className="py-3.5 px-5">
                        <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                          analysis.status === 'completed'
                            ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300'
                            : analysis.status === 'failed'
                            ? 'bg-rose-100 text-rose-800 dark:bg-rose-950/80 dark:text-rose-300'
                            : 'bg-amber-100 text-amber-800 dark:bg-amber-950/80 dark:text-amber-300'
                        }`}>
                          {analysis.status}
                        </span>
                      </td>

                      <td className="py-3.5 px-5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center space-x-1.5">
                          <Link
                            to={`/analysis/${analysis.id}/xai`}
                            className="inline-flex items-center space-x-1 px-2.5 py-1 text-xs font-semibold rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-100 dark:bg-blue-950/50 dark:text-blue-300 dark:hover:bg-blue-900/50 transition-colors"
                            title="Open Explainability Viewer"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>XAI</span>
                          </Link>

                          <Link
                            to={`/analysis/${analysis.id}/reliability`}
                            className="inline-flex items-center space-x-1 px-2.5 py-1 text-xs font-semibold rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:bg-emerald-950/50 dark:text-emerald-300 dark:hover:bg-emerald-900/50 transition-colors"
                            title="Open Reliability & Audits"
                          >
                            <TrendingUp className="w-3.5 h-3.5" />
                            <span>Reliability</span>
                          </Link>

                          <button
                            onClick={() => handleDownloadReport(analysis.id)}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950/40 transition-colors"
                            title="Download PDF Report"
                          >
                            <Download className="w-3.5 h-3.5" />
                          </button>

                          <button
                            onClick={() => setDeleteTargetId(analysis.id)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
                            title="Delete Record"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      <AnimatePresence>
        {deleteTargetId && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-sm rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 p-6 space-y-4 shadow-xl"
            >
              <div className="flex items-center space-x-3 text-rose-600">
                <Trash2 className="w-6 h-6" />
                <h3 className="text-base font-bold text-slate-900 dark:text-white">Delete Analysis?</h3>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                This will permanently remove the MRI scan, generated XAI heatmaps, reliability scores, and PDF report from PostgreSQL and local storage.
              </p>
              <div className="flex justify-end space-x-2 pt-2">
                <button
                  onClick={() => setDeleteTargetId(null)}
                  disabled={isDeleting}
                  className="btn-secondary text-xs py-2 px-3.5"
                >
                  Cancel
                </button>
                <button
                  onClick={confirmDelete}
                  disabled={isDeleting}
                  className="px-4 py-2 rounded-lg text-xs font-semibold bg-rose-600 hover:bg-rose-700 text-white shadow-xs transition disabled:opacity-50 inline-flex items-center space-x-1.5"
                >
                  {isDeleting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : null}
                  <span>{isDeleting ? 'Deleting...' : 'Confirm Delete'}</span>
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default HistoryPage;
