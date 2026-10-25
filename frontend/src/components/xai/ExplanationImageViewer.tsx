import React, { useState, useRef } from 'react';
import { 
  ZoomIn, 
  ZoomOut, 
  Maximize2, 
  Minimize2, 
  RotateCcw, 
  Download, 
  RefreshCw, 
  AlertTriangle, 
  Info,
  Clock
} from 'lucide-react';
import type { XAIResult } from '../../types';
import { analysisService } from '../../services/analysisService';

interface ExplanationImageViewerProps {
  originalImageUrl?: string;
  xaiResults: XAIResult[];
  predictedClass?: string;
  targetClassName?: string;
  onRetry?: (method: string) => void;
  isGenerating?: boolean;
}

const ExplanationImageViewer: React.FC<ExplanationImageViewerProps> = ({
  originalImageUrl,
  xaiResults,
  predictedClass,
  targetClassName,
  onRetry,
  isGenerating = false
}) => {
  const [activeTab, setActiveTab] = useState<'gradcam' | 'gradcam_plusplus'>('gradcam');
  const [viewMode, setViewMode] = useState<'overlay' | 'raw' | 'split' | 'original'>('overlay');
  const [opacity, setOpacity] = useState<number>(0.55);
  const [zoomLevel, setZoomLevel] = useState<number>(1);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);

  const containerRef = useRef<HTMLDivElement>(null);

  const methods: Array<'gradcam' | 'gradcam_plusplus'> = [
    'gradcam',
    'gradcam_plusplus'
  ];

  const methodMetadata: Record<string, { title: string; subtitle: string; tag: string }> = {
    gradcam: {
      title: 'Grad-CAM',
      subtitle: 'Gradient-weighted Class Activation Mapping (Primary)',
      tag: 'Coarse Localization'
    },
    gradcam_plusplus: {
      title: 'Grad-CAM++',
      subtitle: 'Generalized Higher-Order Gradient Weighting (Secondary)',
      tag: 'High-Order Weighting'
    }
  };

  const activeResult = xaiResults.find(r => r.method_name === activeTab);
  const resolvedOriginal = analysisService.resolveImageUrl(originalImageUrl);
  const resolvedOverlay = analysisService.resolveImageUrl(activeResult?.overlay_url);
  const resolvedHeatmap = analysisService.resolveImageUrl(activeResult?.colored_heatmap_url || activeResult?.heatmap_url);
  const resolvedVisualization = analysisService.resolveImageUrl(activeResult?.visualization_url);

  const handleZoomIn = () => setZoomLevel(prev => Math.min(prev + 0.25, 3.0));
  const handleZoomOut = () => setZoomLevel(prev => Math.max(prev - 0.25, 0.75));
  const handleResetZoom = () => setZoomLevel(1);

  const toggleFullscreen = () => {
    if (!containerRef.current) return;
    if (!document.fullscreenElement) {
      containerRef.current.requestFullscreen().then(() => setIsFullscreen(true)).catch(() => {});
    } else {
      document.exitFullscreen().then(() => setIsFullscreen(false)).catch(() => {});
    }
  };

  const handleDownload = (imageUrl: string, filename: string) => {
    const a = document.createElement('a');
    a.href = imageUrl;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const getMethodOverlayTitle = () => {
    return activeTab === 'gradcam' ? 'Grad-CAM Overlay' : 'Grad-CAM++ Overlay';
  };

  const getMethodRawHeatmapTitle = () => {
    return activeTab === 'gradcam' ? 'Grad-CAM Raw Heatmap' : 'Grad-CAM++ Raw Heatmap';
  };

  return (
    <div 
      ref={containerRef}
      className={`bg-white dark:bg-gray-900 rounded-2xl shadow-sm border border-gray-200 dark:border-gray-800 overflow-hidden ${
        isFullscreen ? 'p-6 fixed inset-0 z-50 overflow-y-auto' : ''
      }`}
    >
      {/* Method Tabs */}
      <div className="border-b border-gray-200 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-900/50 px-4 pt-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex space-x-1 sm:space-x-2 overflow-x-auto pb-3">
          {methods.map(m => {
            const res = xaiResults.find(r => r.method_name === m);
            const isReady = res?.status === 'completed';
            const isFailed = res?.status === 'failed';
            const isSelected = activeTab === m;

            return (
              <button
                key={m}
                onClick={() => {
                  setActiveTab(m);
                  setZoomLevel(1);
                }}
                className={`flex items-center space-x-2 px-4 py-2.5 rounded-xl font-medium text-sm transition-all duration-150 ${
                  isSelected
                    ? 'bg-white dark:bg-gray-800 text-indigo-600 dark:text-indigo-400 shadow-sm border border-gray-200 dark:border-gray-700'
                    : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white hover:bg-gray-100/60 dark:hover:bg-gray-800/40'
                }`}
              >
                <span>{methodMetadata[m].title}</span>
                {isReady && (
                  <span className="w-2 h-2 rounded-full bg-emerald-500 ring-2 ring-emerald-500/20" title="Completed" />
                )}
                {isFailed && (
                  <span className="w-2 h-2 rounded-full bg-rose-500 ring-2 ring-rose-500/20" title="Failed" />
                )}
                {!res && !isFailed && !isReady && (
                  <span className="w-2 h-2 rounded-full bg-gray-400" title="Pending" />
                )}
              </button>
            );
          })}
        </div>

        {/* Target class and runtime badge */}
        <div className="flex items-center space-x-3 pb-3 text-xs">
          <span className="inline-flex items-center px-2.5 py-1 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 font-medium border border-indigo-100 dark:border-indigo-900">
            Target Class: <strong className="ml-1 capitalize">{targetClassName || predictedClass || 'Predicted'}</strong>
          </span>
          {activeResult?.processing_time_seconds && (
            <span className="hidden sm:inline-flex items-center px-2 py-1 rounded-lg bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400">
              <Clock className="w-3.5 h-3.5 mr-1" />
              {activeResult.processing_time_seconds.toFixed(2)}s
            </span>
          )}
        </div>
      </div>

      {/* Viewer Controls Toolbar */}
      <div className="px-6 py-3 border-b border-gray-100 dark:border-gray-800 flex flex-wrap items-center justify-between gap-4 bg-white dark:bg-gray-900">
        {/* Left: View Mode Controls for Grad-CAM / Grad-CAM++ */}
        {(activeTab === 'gradcam' || activeTab === 'gradcam_plusplus') ? (
          <div className="flex items-center flex-wrap gap-2">
            <span className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider mr-1">Display:</span>
            <div className="inline-flex rounded-lg border border-gray-200 dark:border-gray-700 p-0.5 bg-gray-50 dark:bg-gray-800 text-xs">
              <button
                onClick={() => setViewMode('overlay')}
                className={`px-3 py-1.5 rounded-md font-medium transition ${
                  viewMode === 'overlay'
                    ? 'bg-white dark:bg-gray-700 text-indigo-600 dark:text-white shadow-sm'
                    : 'text-gray-600 dark:text-gray-400 hover:text-gray-900'
                }`}
                title="View Colored Overlay on MRI"
              >
                Overlay
              </button>
              <button
                onClick={() => setViewMode('raw')}
                className={`px-3 py-1.5 rounded-md font-medium transition ${
                  viewMode === 'raw'
                    ? 'bg-white dark:bg-gray-700 text-indigo-600 dark:text-white shadow-sm'
                    : 'text-gray-600 dark:text-gray-400 hover:text-gray-900'
                }`}
                title="View Raw Colored Heatmap without MRI background"
              >
                Raw Heatmap
              </button>
              <button
                onClick={() => setViewMode('split')}
                className={`px-3 py-1.5 rounded-md font-medium transition ${
                  viewMode === 'split'
                    ? 'bg-white dark:bg-gray-700 text-indigo-600 dark:text-white shadow-sm'
                    : 'text-gray-600 dark:text-gray-400 hover:text-gray-900'
                }`}
                title="Side-by-side comparison of Original MRI and Overlay"
              >
                Side-by-Side
              </button>
              <button
                onClick={() => setViewMode('original')}
                className={`px-3 py-1.5 rounded-md font-medium transition ${
                  viewMode === 'original'
                    ? 'bg-white dark:bg-gray-700 text-indigo-600 dark:text-white shadow-sm'
                    : 'text-gray-600 dark:text-gray-400 hover:text-gray-900'
                }`}
                title="View pure un-annotated Original MRI"
              >
                Original MRI
              </button>
            </div>

            {viewMode === 'overlay' && (
              <div className="flex items-center space-x-2 ml-2 pl-3 border-l border-gray-200 dark:border-gray-700">
                <span className="text-xs text-gray-500 dark:text-gray-400">Opacity:</span>
                <input
                  type="range"
                  min="0.1"
                  max="1.0"
                  step="0.05"
                  value={opacity}
                  onChange={(e) => setOpacity(parseFloat(e.target.value))}
                  className="w-24 accent-indigo-600 h-1.5 bg-gray-200 dark:bg-gray-700 rounded-lg cursor-pointer"
                />
                <span className="text-xs font-mono text-gray-600 dark:text-gray-400 w-8">{Math.round(opacity * 100)}%</span>
              </div>
            )}
          </div>
        ) : (
          <div className="flex items-center space-x-2 text-xs text-gray-500">
            <span className="px-2.5 py-1 rounded bg-gray-100 dark:bg-gray-800 font-mono text-gray-700 dark:text-gray-300">
              {methodMetadata[activeTab].tag}
            </span>
          </div>
        )}

        {/* Right: Zoom & Action Controls */}
        <div className="flex items-center space-x-2">
          <div className="flex items-center space-x-1 border border-gray-200 dark:border-gray-700 rounded-lg p-0.5 bg-gray-50 dark:bg-gray-800">
            <button
              onClick={handleZoomOut}
              className="p-1.5 rounded hover:bg-gray-200 dark:hover:bg-gray-700 text-gray-600 dark:text-gray-300"
              title="Zoom Out"
            >
              <ZoomOut className="w-4 h-4" />
            </button>
            <span className="text-xs font-mono px-1.5 text-gray-600 dark:text-gray-400">{Math.round(zoomLevel * 100)}%</span>
            <button
              onClick={handleZoomIn}
              className="p-1.5 rounded hover:bg-gray-200 dark:hover:bg-gray-700 text-gray-600 dark:text-gray-300"
              title="Zoom In"
            >
              <ZoomIn className="w-4 h-4" />
            </button>
            <button
              onClick={handleResetZoom}
              className="p-1.5 rounded hover:bg-gray-200 dark:hover:bg-gray-700 text-gray-600 dark:text-gray-300 border-l border-gray-200 dark:border-gray-700"
              title="Reset Zoom"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>

          <button
            onClick={toggleFullscreen}
            className="p-2 border border-gray-200 dark:border-gray-700 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-600 dark:text-gray-300"
            title={isFullscreen ? "Exit Fullscreen" : "Fullscreen"}
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>

          {/* Download buttons */}
          <div className="flex items-center space-x-1">
            {resolvedOverlay && (
              <button
                onClick={() => handleDownload(resolvedOverlay, `neuroxai_${activeTab}_overlay.png`)}
                className="inline-flex items-center space-x-1 px-2.5 py-1.5 text-xs font-medium rounded-lg bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-950/60 dark:hover:bg-indigo-900/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 transition"
                title="Download Blended Overlay"
              >
                <Download className="w-3 h-3 mr-1" />
                <span>Overlay</span>
              </button>
            )}
            {resolvedHeatmap && (
              <button
                onClick={() => handleDownload(resolvedHeatmap, `neuroxai_${activeTab}_raw_heatmap.png`)}
                className="inline-flex items-center space-x-1 px-2.5 py-1.5 text-xs font-medium rounded-lg bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/60 dark:hover:bg-emerald-900/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 transition"
                title="Download Raw Colored Heatmap"
              >
                <Download className="w-3 h-3 mr-1" />
                <span>Heatmap</span>
              </button>
            )}
            {resolvedVisualization && (
              <button
                onClick={() => handleDownload(resolvedVisualization, `neuroxai_${activeTab}_visualization.png`)}
                className="inline-flex items-center space-x-1 px-2.5 py-1.5 text-xs font-medium rounded-lg bg-purple-50 hover:bg-purple-100 dark:bg-purple-950/60 dark:hover:bg-purple-900/60 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-800 transition"
                title="Download Multi-panel Explanation Visualization"
              >
                <Download className="w-3 h-3 mr-1" />
                <span>Export</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Main Canvas Area */}
      <div className="p-6 bg-gray-950 min-h-[480px] flex items-center justify-center relative overflow-hidden select-none">
        {isGenerating ? (
          <div className="text-center py-16 text-white space-y-4">
            <div className="w-12 h-12 border-3 border-indigo-500 border-t-transparent rounded-full animate-spin mx-auto" />
            <p className="text-sm font-medium text-gray-300">Computing neural attribution matrices...</p>
            <p className="text-xs text-gray-500 max-w-sm mx-auto">
              Extracting gradients and calculating high-order weighting directly from the VGG16 model.
            </p>
          </div>
        ) : !activeResult ? (
          <div className="text-center py-16 text-gray-400 space-y-3">
            <Info className="w-10 h-10 text-gray-500 mx-auto stroke-1" />
            <p className="text-sm">This explanation method has not been computed yet.</p>
            {onRetry && (
              <button
                onClick={() => onRetry(activeTab)}
                className="inline-flex items-center space-x-1.5 px-4 py-2 text-xs font-medium bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg shadow-sm"
              >
                <RefreshCw className="w-3.5 h-3.5 mr-1" />
                Generate {methodMetadata[activeTab].title}
              </button>
            )}
          </div>
        ) : activeResult.status === 'failed' ? (
          <div className="text-center py-16 max-w-md mx-auto space-y-4">
            <div className="w-12 h-12 rounded-full bg-rose-950/80 border border-rose-800 text-rose-400 flex items-center justify-center mx-auto">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <div>
              <h4 className="text-base font-semibold text-rose-300">Explanation Computation Failed</h4>
              <p className="text-xs text-rose-400/90 mt-1 font-mono bg-rose-950/40 p-2.5 rounded-lg border border-rose-900/40 text-left overflow-x-auto">
                {activeResult.error_message || 'Numerical gradient evaluation failed.'}
              </p>
            </div>
            {onRetry && (
              <button
                onClick={() => onRetry(activeTab)}
                className="inline-flex items-center space-x-2 px-4 py-2 text-xs font-medium bg-rose-600 hover:bg-rose-700 text-white rounded-lg transition"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Retry Computation</span>
              </button>
            )}
          </div>
        ) : (
          /* Render Active Visualization */
          <div 
            className="w-full flex flex-col items-center justify-center transition-transform duration-150"
            style={{ transform: `scale(${zoomLevel})` }}
          >
            {/* GRAD-CAM & GRAD-CAM++ VIEWER */}
            {(activeTab === 'gradcam' || activeTab === 'gradcam_plusplus') && (
              <>
                {/* 1. OVERLAY MODE */}
                {viewMode === 'overlay' && (
                  <div className="flex flex-col items-center space-y-3">
                    <span className="text-xs font-semibold text-indigo-400 uppercase tracking-wider px-3 py-1 rounded-full bg-indigo-950/60 border border-indigo-900/60">
                      {getMethodOverlayTitle()} (Alpha: {Math.round(opacity * 100)}%)
                    </span>
                    <div className="relative max-w-md w-full aspect-square rounded-xl overflow-hidden border border-gray-800 shadow-2xl bg-black flex items-center justify-center">
                      {resolvedOriginal && (
                        <img
                          src={resolvedOriginal}
                          alt="Original MRI"
                          className="absolute inset-0 w-full h-full object-contain"
                        />
                      )}
                      {resolvedHeatmap ? (
                        <img
                          src={resolvedHeatmap}
                          alt={getMethodRawHeatmapTitle()}
                          className="absolute inset-0 w-full h-full object-contain transition-opacity duration-150"
                          style={{ opacity }}
                        />
                      ) : resolvedOverlay ? (
                        <img
                          src={resolvedOverlay}
                          alt={getMethodOverlayTitle()}
                          className="absolute inset-0 w-full h-full object-contain"
                        />
                      ) : (
                        <span className="text-gray-500 text-xs">Overlay artifact unavailable</span>
                      )}
                    </div>
                  </div>
                )}

                {/* 2. RAW HEATMAP MODE */}
                {viewMode === 'raw' && (
                  <div className="flex flex-col items-center space-y-3">
                    <span className="text-xs font-semibold text-emerald-400 uppercase tracking-wider px-3 py-1 rounded-full bg-emerald-950/60 border border-emerald-900/60">
                      {getMethodRawHeatmapTitle()}
                    </span>
                    <div className="max-w-md w-full aspect-square rounded-xl overflow-hidden border border-gray-800 bg-black flex items-center justify-center shadow-2xl">
                      {resolvedHeatmap ? (
                        <img 
                          src={resolvedHeatmap} 
                          alt={getMethodRawHeatmapTitle()} 
                          className="w-full h-full object-contain" 
                        />
                      ) : (
                        <span className="text-gray-500 text-xs">Raw colored heatmap unavailable</span>
                      )}
                    </div>
                  </div>
                )}

                {/* 3. ORIGINAL MRI MODE */}
                {viewMode === 'original' && (
                  <div className="flex flex-col items-center space-y-3">
                    <span className="text-xs font-semibold text-gray-300 uppercase tracking-wider px-3 py-1 rounded-full bg-gray-800/60 border border-gray-700/60">
                      Original MRI
                    </span>
                    <div className="max-w-md w-full aspect-square rounded-xl overflow-hidden border border-gray-800 bg-black flex items-center justify-center shadow-2xl">
                      {resolvedOriginal ? (
                        <img 
                          src={resolvedOriginal} 
                          alt="Original MRI" 
                          className="w-full h-full object-contain" 
                        />
                      ) : (
                        <span className="text-gray-500 text-xs">Original MRI unavailable</span>
                      )}
                    </div>
                  </div>
                )}

                {/* 4. SIDE-BY-SIDE SPLIT MODE */}
                {viewMode === 'split' && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 w-full max-w-4xl">
                    <div className="space-y-2">
                      <span className="text-xs font-semibold text-gray-300 block text-center uppercase tracking-wider">
                        Original MRI
                      </span>
                      <div className="aspect-square rounded-xl overflow-hidden border border-gray-800 bg-black flex items-center justify-center shadow-lg">
                        {resolvedOriginal ? (
                          <img src={resolvedOriginal} alt="Original MRI" className="w-full h-full object-contain" />
                        ) : (
                          <span className="text-gray-600 text-xs">Original image unavailable</span>
                        )}
                      </div>
                    </div>
                    <div className="space-y-2">
                      <span className="text-xs font-semibold text-indigo-400 block text-center uppercase tracking-wider">
                        {getMethodOverlayTitle()}
                      </span>
                      <div className="aspect-square rounded-xl overflow-hidden border border-gray-800 bg-black flex items-center justify-center shadow-lg">
                        {resolvedOverlay ? (
                          <img src={resolvedOverlay} alt={getMethodOverlayTitle()} className="w-full h-full object-contain" />
                        ) : resolvedHeatmap ? (
                          <div className="relative w-full h-full">
                            {resolvedOriginal && <img src={resolvedOriginal} alt="Original MRI base" className="absolute inset-0 w-full h-full object-contain" />}
                            <img src={resolvedHeatmap} alt="Heatmap" className="absolute inset-0 w-full h-full object-contain opacity-70" />
                          </div>
                        ) : (
                          <span className="text-gray-600 text-xs">Overlay unavailable</span>
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        )}
      </div>

      {/* Scientific Colormap Scale Legend */}
      {(activeTab === 'gradcam' || activeTab === 'gradcam_plusplus') && (
        <div className="px-6 py-3 bg-gray-900 border-t border-gray-800 text-xs">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-2 max-w-3xl mx-auto">
            <span className="text-gray-400 font-medium">Attribution Scale:</span>
            <div className="flex-1 w-full sm:max-w-md mx-2">
              <div 
                className="h-3.5 rounded-full border border-gray-700 shadow-inner"
                style={{
                  background: 'linear-gradient(to right, #000080 0%, #0000ff 15%, #00ffff 40%, #00ff00 60%, #ffff00 80%, #ff0000 100%)'
                }}
              />
              <div className="flex justify-between text-[10px] text-gray-400 pt-1 font-mono">
                <span>0.0 (Min / Low)</span>
                <span>0.5 (Intermediate)</span>
                <span>1.0 (Peak / Max)</span>
              </div>
            </div>
            <div className="text-[11px] text-gray-400">
              Colormap: <strong className="text-indigo-400">Jet Palette</strong>
            </div>
          </div>
        </div>
      )}

      {/* Detailed Technical Parameters Info Bar */}
      {activeResult?.parameters && (
        <div className="px-6 py-2.5 bg-gray-50 dark:bg-gray-950/80 border-t border-gray-100 dark:border-gray-800 text-[11px] text-gray-500 dark:text-gray-400 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            {activeResult.parameters.target_layer && (
              <span>Target Layer: <code className="text-indigo-600 dark:text-indigo-400 font-mono">{activeResult.parameters.target_layer}</code></span>
            )}
            {activeResult.parameters.heatmap_dimensions && (
              <span>Grid: <strong className="font-mono text-gray-700 dark:text-gray-300">{activeResult.parameters.heatmap_dimensions[0]}×{activeResult.parameters.heatmap_dimensions[1]}</strong></span>
            )}
            {activeResult.parameters.input_dimensions && (
              <span>Spatial Alignment: <strong className="font-mono text-gray-700 dark:text-gray-300">{activeResult.parameters.input_dimensions[0]}×{activeResult.parameters.input_dimensions[1]} px</strong></span>
            )}
            {activeResult.parameters.normalization && (
              <span>Norm: <span className="text-gray-700 dark:text-gray-300">{activeResult.parameters.normalization}</span></span>
            )}
            {activeResult.parameters.validation_status && (
              <span className="inline-flex items-center text-emerald-600 dark:text-emerald-400 font-medium">
                Status: {activeResult.parameters.validation_status}
              </span>
            )}
          </div>
          {activeResult.parameters.warnings && (
            <span className="text-amber-500 font-medium">
              Warning: {activeResult.parameters.warnings}
            </span>
          )}
        </div>
      )}

      {/* Scientific Disclaimer Footer */}
      <div className="px-6 py-4 bg-amber-50/50 dark:bg-amber-950/20 border-t border-amber-100 dark:border-amber-900/30 flex items-start space-x-3 text-xs text-amber-800 dark:text-amber-300">
        <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 flex-shrink-0 mt-0.5" />
        <p>
          <strong>Scientific Interpretation Notice:</strong> Saliency heatmaps and feature attributions represent neural feature correlation gradients within the VGG16 model. They do <em>not</em> constitute anatomically verified tumor segmentation boundaries and should not be used as clinical margins.
        </p>
      </div>
    </div>
  );
};

export default ExplanationImageViewer;
