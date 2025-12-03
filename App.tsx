import React, { useState, useEffect } from 'react';
import { Hero } from './components/Hero';
import { UploadZone } from './components/UploadZone';
import { AnalysisView } from './components/AnalysisView';
import { ResultGallery } from './components/ResultGallery';
import { AppState, AnalysisStatus, AspectRatio, SkinTone } from './types';
import * as GeminiService from './services/geminiService';
import { AlertCircle, RotateCcw, Key, ExternalLink, CheckCircle2, XCircle, Activity } from 'lucide-react';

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
  const [envKeyLoaded, setEnvKeyLoaded] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState<'idle' | 'testing' | 'success' | 'failed'>('idle');

  // Check for API Key on mount
  useEffect(() => {
    const checkKey = async () => {
      // 1. Check AI Studio Environment Capability
      const aistudio = (window as any).aistudio;
      if (aistudio) {
        setIsAIStudioEnv(true);
        try {
          const selected = await aistudio.hasSelectedApiKey();
          setHasKey(selected);
        } catch (e) {
          console.error("Error checking AI Studio key:", e);
        }
      }

      // 2. Check process.env (Injected by Vite)
      try {
        if (process.env.API_KEY) {
          setHasKey(true);
          setEnvKeyLoaded(true);
        }
      } catch (e) {
        // process is undefined
      }
    };
    checkKey();
  }, []);

  const handleSelectKey = async (): Promise<boolean> => {
    const aistudio = (window as any).aistudio;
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
    // 1. Ensure we have a key or attempt to get one (if in AI Studio)
    let currentHasKey = hasKey;
    if (!currentHasKey && isAIStudioEnv) {
        currentHasKey = await handleSelectKey();
    }

    // 2. Re-verify availability of key via Env or Global
    let envKeyExists = false;
    try {
      envKeyExists = !!process.env.API_KEY;
    } catch (e) {}
    
    const aiStudioKeyExists = !!((window as any).aistudio?.apiKey);

    if (!currentHasKey && !envKeyExists && !aiStudioKeyExists) {
      setState(prev => ({
        ...prev,
        status: AnalysisStatus.ERROR,
        error: "Configuration Error: API Key missing. Please set the 'API_KEY' environment variable or connect a key."
      }));
      return;
    }
    
    // 3. Proceed with analysis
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
      // Parallel execution for speed
      const [image, hashtags] = await Promise.all([
        GeminiService.generateLifestyleImage(
          state.originalImage, 
          state.analysis, 
          state.selectedRatio,
          state.selectedSkinTone,
          feedback // Pass user feedback if present
        ),
        GeminiService.generateHashtags(state.analysis)
      ]);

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
                <span className="text-xs text-slate-400">Environment Key:</span>
                {envKeyLoaded ? (
                  <span className="text-xs font-bold text-green-400 flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3" /> Loaded
                  </span>
                ) : (
                  <span className="text-xs font-bold text-slate-500 flex items-center gap-1">
                    <XCircle className="w-3 h-3" /> None
                  </span>
                )}
                
                <div className="w-px h-3 bg-slate-700 mx-1"></div>
                
                <button 
                  onClick={runConnectionTest}
                  disabled={connectionStatus === 'testing' || (!envKeyLoaded && !hasKey)}
                  className={`text-xs font-medium px-2 py-0.5 rounded transition-colors flex items-center gap-1 ${
                    connectionStatus === 'success' ? 'bg-green-500/20 text-green-400' :
                    connectionStatus === 'failed' ? 'bg-red-500/20 text-red-400' :
                    'bg-slate-700 hover:bg-slate-600 text-slate-300'
                  }`}
                >
                  {connectionStatus === 'testing' ? (
                     <span className="animate-pulse">Testing...</span>
                  ) : connectionStatus === 'success' ? (
                     <>OK <CheckCircle2 className="w-3 h-3" /></>
                  ) : connectionStatus === 'failed' ? (
                     <>Fail <AlertCircle className="w-3 h-3" /></>
                  ) : (
                     <>Test API <Activity className="w-3 h-3" /></>
                  )}
                </button>
              </div>

              {!hasKey && (
                isAIStudioEnv ? (
                  <button 
                    onClick={handleSelectKey}
                    className="text-sm bg-yellow-600/20 text-yellow-500 px-3 py-1 rounded-full border border-yellow-600/50 hover:bg-yellow-600/30 transition-colors flex items-center gap-2"
                  >
                    <Key className="w-3 h-3" /> Connect (Preview)
                  </button>
                ) : (
                  <a 
                    href="https://aistudio.google.com/app/apikey"
                    target="_blank"
                    rel="noreferrer"
                    className="text-sm bg-brand-600/20 text-brand-300 px-3 py-1 rounded-full border border-brand-500/50 hover:bg-brand-600/30 transition-colors flex items-center gap-2"
                  >
                    <Key className="w-3 h-3" /> Get API Key
                  </a>
                )
              )}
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
             <div className="mb-8 p-4 bg-blue-900/20 border border-blue-800 rounded-lg flex flex-col sm:flex-row items-center gap-3 text-blue-200 justify-center text-center sm:text-left">
                <AlertCircle className="w-5 h-5 flex-shrink-0" />
                {isAIStudioEnv ? (
                   <>
                      <p>Please select a Google Cloud Project with Billing enabled to use the AI models.</p>
                      <button onClick={handleSelectKey} className="ml-2 font-bold underline hover:text-white whitespace-nowrap">Select Key</button>
                   </>
                ) : (
                   <div className="flex flex-col sm:flex-row items-center gap-2">
                      <p>No API Key detected.</p>
                      <a 
                        href="https://aistudio.google.com/app/apikey" 
                        target="_blank" 
                        rel="noreferrer"
                        className="font-bold underline hover:text-white flex items-center gap-1"
                      >
                        Get API Key <ExternalLink className="w-3 h-3" />
                      </a>
                      <span className="hidden sm:inline text-blue-400">•</span>
                      <span className="text-sm opacity-80">Set <code>API_KEY</code> in your environment variables.</span>
                   </div>
                )}
            </div>
        )}

        {!state.originalImage ? (
          <div className="space-y-12 animate-in fade-in zoom-in duration-500">
            <Hero />
            <UploadZone 
              onImageSelected={handleImageSelect} 
              disabled={state.status === AnalysisStatus.ANALYZING} 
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