import React, { useState, useEffect } from 'react';
import { Hero } from './components/Hero';
import { UploadZone } from './components/UploadZone';
import { AnalysisView } from './components/AnalysisView';
import { ResultGallery } from './components/ResultGallery';
import { AppState, AnalysisStatus, AspectRatio, SkinTone } from './types';
import * as GeminiService from './services/geminiService';
import { AlertCircle, RotateCcw, Key, ExternalLink, CheckCircle2, XCircle, Activity, ArrowRight } from 'lucide-react';

export default function App() {
  const [state, setState] = useState<AppState>({
    originalImage: null,
    status: AnalysisStatus.IDLE,
    analysis: null,
    result: null,
    selectedRatio: "1:1",
    selectedSkinTone: "Medium",
    error: null
  });

  const [hasKey, setHasKey] = useState(false);
  const [isAIStudioEnv, setIsAIStudioEnv] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState<'idle' | 'testing' | 'success' | 'failed'>('idle');
  const [manualKey, setManualKey] = useState("");

  // Check for API Key on mount
  useEffect(() => {
    const checkKey = async () => {
      let keyFound = false;

      // 1. Check process.env (Injected by Vite)
      try {
        // @ts-ignore
        const envKey = process.env.API_KEY;
        if (typeof envKey === 'string' && envKey.length > 5) { // Basic length check
          keyFound = true;
        }
      } catch (e) {
        // process undefined
      }

      // 2. Check Local Storage (Manual Override)
      const localKey = localStorage.getItem('INSTACLOTH_API_KEY');
      if (localKey && localKey.length > 5) {
        keyFound = true;
      }

      // 3. Check AI Studio
      // @ts-ignore
      const aistudio = window.aistudio;
      if (aistudio) {
        setIsAIStudioEnv(true);
        try {
          const selected = await aistudio.hasSelectedApiKey();
          if (selected) keyFound = true;
        } catch (e) {
          console.error("Error checking AI Studio key:", e);
        }
      }

      setHasKey(keyFound);
    };
    checkKey();
  }, []);

  const handleManualKeySubmit = () => {
    if (manualKey.length > 10) {
      localStorage.setItem('INSTACLOTH_API_KEY', manualKey);
      setHasKey(true);
      setManualKey("");
      // Force reload to pick up key in service if needed, or just let state update
    }
  };

  const handleSelectKey = async (): Promise<boolean> => {
    // @ts-ignore
    const aistudio = window.aistudio;
    if (aistudio) {
      try {
        await aistudio.openSelectKey();
        setHasKey(true);
        return true;
      } catch (e) {
        console.error("Key selection failed:", e);
        return false;
      }
    }
    return false;
  };

  const runConnectionTest = async () => {
    setConnectionStatus('testing');
    const result = await GeminiService.validateConnection();
    setConnectionStatus(result ? 'success' : 'failed');
    if (result) {
        setTimeout(() => setConnectionStatus('idle'), 3000);
    }
  };

  const handleImageSelect = async (base64: string) => {
    // 1. Ensure we have a key (double check)
    let currentHasKey = hasKey;
    
    if (!currentHasKey && isAIStudioEnv) {
        currentHasKey = await handleSelectKey();
    }

    if (!currentHasKey) {
      // Check local storage one last time
      if (localStorage.getItem('INSTACLOTH_API_KEY')) currentHasKey = true;
    }

    if (!currentHasKey) {
      setState(prev => ({
        ...prev,
        status: AnalysisStatus.ERROR,
        error: "Configuration Error: API Key missing. Please enter your API Key above."
      }));
      return;
    }
    
    // 2. Proceed with analysis
    setState(prev => ({ 
      ...prev, 
      originalImage: base64, 
      status: AnalysisStatus.ANALYZING, 
      error: null, 
      result: null 
    }));

    try {
      const analysis = await GeminiService.analyzeClothImage(base64);
      setState(prev => ({
        ...prev,
        status: AnalysisStatus.IDLE, // Ready for next step
        analysis
      }));
    } catch (err: any) {
      setState(prev => ({
        ...prev,
        status: AnalysisStatus.ERROR,
        error: err.message || "Failed to analyze image"
      }));
    }
  };

  const handleGenerate = async (feedback?: string) => {
    if (!state.originalImage || !state.analysis) return;

    // Keep the current result visible if we are just regenerating, but set status
    setState(prev => ({ 
      ...prev, 
      status: AnalysisStatus.GENERATING, 
      error: null 
    }));

    try {
      // SEQUENTIAL EXECUTION to prevent Rate Limit (429) errors on Free Tier
      // 1. Generate Image (Heavy task)
      const image = await GeminiService.generateLifestyleImage(
        state.originalImage, 
        state.analysis, 
        state.selectedRatio,
        state.selectedSkinTone,
        feedback
      );

      // 2. Generate Hashtags (Light task)
      // Small artificial delay to ensure we don't hit the RPM limit instantly
      await new Promise(r => setTimeout(r, 1000));
      
      const hashtags = await GeminiService.generateHashtags(state.analysis);

      setState(prev => ({
        ...prev,
        status: AnalysisStatus.COMPLETE,
        result: {
          imageUrl: image,
          hashtags: hashtags
        }
      }));
    } catch (err: any) {
      setState(prev => ({
        ...prev,
        status: AnalysisStatus.ERROR,
        error: err.message || "Generation failed"
      }));
    }
  };

  const handleReset = () => {
    setState({
      originalImage: null,
      status: AnalysisStatus.IDLE,
      analysis: null,
      result: null,
      selectedRatio: "1:1",
      selectedSkinTone: "Medium",
      error: null
    });
  };

  return (
    <div className="min-h-screen bg-slate-900 text-slate-50 selection:bg-brand-500/30">
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-[20%] -left-[10%] w-[50%] h-[50%] bg-brand-900/20 rounded-full blur-[120px]" />
        <div className="absolute top-[20%] -right-[10%] w-[40%] h-[40%] bg-indigo-900/20 rounded-full blur-[100px]" />
      </div>

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-20">
        <nav className="flex flex-col sm:flex-row justify-between items-center py-6 border-b border-slate-800 mb-8 gap-4">
            <div className="text-xl font-bold tracking-tight text-white flex items-center gap-2">
                InstaCloth.ai
            </div>
            
            <div className="flex flex-wrap items-center gap-3">
              {/* Connection Status Doctor */}
              <div className="flex items-center gap-2 bg-slate-800/50 rounded-full px-3 py-1 border border-slate-700">
                <span className="text-xs text-slate-400">API Status:</span>
                {hasKey ? (
                  <span className="text-xs font-bold text-green-400 flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3" /> Ready
                  </span>
                ) : (
                  <span className="text-xs font-bold text-slate-500 flex items-center gap-1">
                    <XCircle className="w-3 h-3" /> Missing
                  </span>
                )}
                
                <div className="w-px h-3 bg-slate-700 mx-1"></div>
                
                <button 
                  onClick={runConnectionTest}
                  disabled={connectionStatus === 'testing' || !hasKey}
                  className={`text-xs font-medium px-2 py-0.5 rounded transition-colors flex items-center gap-1 ${
                    connectionStatus === 'success' ? 'bg-green-500/20 text-green-400' :
                    connectionStatus === 'failed' ? 'bg-red-500/20 text-red-400' :
                    'bg-slate-700 hover:bg-slate-600 text-slate-300'
                  }`}
                >
                  {connectionStatus === 'testing' ? (
                     <span className="animate-pulse">Testing...</span>
                  ) : connectionStatus === 'success' ? (
                     <>Verified <CheckCircle2 className="w-3 h-3" /></>
                  ) : connectionStatus === 'failed' ? (
                     <>Fail <AlertCircle className="w-3 h-3" /></>
                  ) : (
                     <>Test Key <Activity className="w-3 h-3" /></>
                  )}
                </button>
              </div>

              {state.originalImage && (
                <button 
                  onClick={handleReset}
                  className="text-sm text-slate-400 hover:text-white flex items-center gap-2 transition-colors ml-2"
                >
                  <RotateCcw className="w-4 h-4" /> Start Over
                </button>
              )}
            </div>
        </nav>

        {!hasKey && !state.originalImage && (
             <div className="mb-8 p-6 bg-slate-800/80 border border-slate-700 rounded-2xl shadow-xl flex flex-col items-center gap-4 text-center max-w-2xl mx-auto">
                <div className="p-3 bg-slate-700 rounded-full">
                  <Key className="w-6 h-6 text-slate-300" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-white">API Key Required</h3>
                  <p className="text-slate-400 text-sm mt-1">
                    The application needs a valid Gemini API key to function. 
                    {isAIStudioEnv ? " Select a project below." : " Enter your key manually if environment detection failed."}
                  </p>
                </div>
                
                {isAIStudioEnv ? (
                   <button 
                      onClick={handleSelectKey} 
                      className="px-6 py-2 bg-brand-600 hover:bg-brand-500 text-white font-medium rounded-lg transition-colors"
                   >
                      Select Google Cloud Project
                   </button>
                ) : (
                   <div className="w-full max-w-md flex flex-col gap-2">
                      <div className="flex gap-2">
                        <input 
                          type="password" 
                          value={manualKey}
                          onChange={(e) => setManualKey(e.target.value)}
                          placeholder="Paste your API Key here (AIza...)"
                          className="flex-1 bg-slate-900 border border-slate-600 rounded-lg px-4 py-2 text-sm text-white focus:ring-2 focus:ring-brand-500 outline-none"
                        />
                        <button 
                          onClick={handleManualKeySubmit}
                          disabled={manualKey.length < 10}
                          className="bg-brand-600 disabled:bg-slate-700 disabled:text-slate-500 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors flex items-center gap-2"
                        >
                          Save <ArrowRight className="w-4 h-4" />
                        </button>
                      </div>
                      <p className="text-xs text-slate-500">
                        Don't have one? <a href="https://aistudio.google.com/app/apikey" target="_blank" rel="noreferrer" className="text-brand-400 hover:underline">Get a key from AI Studio</a>
                      </p>
                   </div>
                )}
            </div>
        )}

        {!state.originalImage ? (
          <div className={`space-y-12 animate-in fade-in zoom-in duration-500 ${!hasKey ? 'opacity-50 pointer-events-none blur-sm' : ''}`}>
            <Hero />
            <UploadZone 
              onImageSelected={handleImageSelect} 
              disabled={state.status === AnalysisStatus.ANALYZING || !hasKey} 
            />
             {state.error && !state.analysis && (
               <div className="max-w-xl mx-auto mt-8 p-4 bg-red-900/20 border border-red-800 rounded-lg flex items-center gap-3 text-red-200">
                 <AlertCircle className="w-5 h-5 flex-shrink-0" />
                 <p className="text-sm">{state.error}</p>
                 <button onClick={() => setState(prev => ({...prev, error: null}))} className="ml-auto text-sm underline hover:text-white">Dismiss</button>
               </div>
             )}
          </div>
        ) : (
          <div className="flex flex-col items-center animate-in slide-in-from-bottom-4 duration-500">
             {/* Original Image Preview (Small) */}
             <div className="w-32 h-32 rounded-lg overflow-hidden border-2 border-slate-700 shadow-lg mb-6 relative group">
                <img 
                  src={`data:image/jpeg;base64,${state.originalImage}`} 
                  alt="Original" 
                  className="w-full h-full object-cover" 
                />
                <div className="absolute inset-0 bg-black/50 flex items-center justify-center text-xs text-white opacity-0 group-hover:opacity-100 transition-opacity">
                  Original
                </div>
             </div>

             {state.status === AnalysisStatus.ANALYZING && (
               <div className="text-center py-12">
                 <div className="inline-block animate-spin rounded-full h-8 w-8 border-4 border-brand-500 border-t-transparent mb-4"></div>
                 <h2 className="text-xl font-semibold text-white">Analyzing & Researching Market Trends...</h2>
                 <p className="text-slate-400">Identifying style, age group, and viral photography styles.</p>
               </div>
             )}

             {state.analysis && state.status !== AnalysisStatus.ANALYZING && !state.result && (
               <AnalysisView 
                 analysis={state.analysis}
                 selectedRatio={state.selectedRatio}
                 selectedSkinTone={state.selectedSkinTone}
                 onRatioChange={(r) => setState(prev => ({ ...prev, selectedRatio: r }))}
                 onSkinToneChange={(t) => setState(prev => ({ ...prev, selectedSkinTone: t }))}
                 onGenerate={() => handleGenerate()}
                 isGenerating={state.status === AnalysisStatus.GENERATING}
               />
             )}

             {state.result && (
               <ResultGallery 
                  result={state.result} 
                  onRegenerate={(feedback) => handleGenerate(feedback)}
                  isRegenerating={state.status === AnalysisStatus.GENERATING}
               />
             )}

             {state.error && (
               <div className="mt-8 p-4 bg-red-900/20 border border-red-800 rounded-lg flex items-center gap-3 text-red-200">
                 <AlertCircle className="w-5 h-5" />
                 <p>{state.error}</p>
                 <button onClick={() => setState(prev => ({...prev, error: null, status: prev.analysis ? AnalysisStatus.IDLE : AnalysisStatus.IDLE}))} className="ml-auto text-sm underline hover:text-white">Retry</button>
               </div>
             )}
          </div>
        )}
      </div>
    </div>
  );
}