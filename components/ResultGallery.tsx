import React, { useState } from 'react';
import { GeneratedResult } from '../types';
import { Download, Copy, Hash, Instagram, RefreshCw, Wand2 } from 'lucide-react';

interface ResultGalleryProps {
  result: GeneratedResult;
  onRegenerate: (feedback: string) => void;
  isRegenerating: boolean;
}

export const ResultGallery: React.FC<ResultGalleryProps> = ({ result, onRegenerate, isRegenerating }) => {
  const [feedback, setFeedback] = useState("");
  const [showFeedback, setShowFeedback] = useState(false);

  const handleDownload = () => {
    const link = document.createElement('a');
    link.href = result.imageUrl;
    link.download = `instacloth-${Date.now()}.jpg`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleCopyHashtags = () => {
    navigator.clipboard.writeText(result.hashtags.join(' '));
  };

  const handleRegenerateClick = () => {
    onRegenerate(feedback);
    setShowFeedback(false);
    setFeedback("");
  };

  return (
    <div className="w-full max-w-6xl mx-auto mt-8 animate-fade-in flex flex-col lg:flex-row gap-8">
      
      {/* Left Column: Image */}
      <div className="flex-1 min-w-0">
        <div className="bg-slate-800/50 backdrop-blur border border-slate-700 rounded-3xl p-2 shadow-2xl">
          <div className="relative rounded-2xl overflow-hidden bg-black/50 aspect-auto min-h-[400px] flex items-center justify-center group">
            <img 
              src={result.imageUrl} 
              alt="Generated Lifestyle" 
              className={`w-full h-auto object-contain max-h-[80vh] transition-all duration-500 ${isRegenerating ? 'opacity-40 blur-sm scale-95' : 'opacity-100 scale-100'}`}
            />
            
            {isRegenerating && (
              <div className="absolute inset-0 flex items-center justify-center z-10">
                <div className="bg-slate-900/90 backdrop-blur rounded-2xl px-8 py-6 flex flex-col items-center shadow-2xl border border-slate-700">
                  <RefreshCw className="w-8 h-8 text-brand-400 animate-spin mb-3" />
                  <span className="text-white font-medium text-lg">Curating new style...</span>
                </div>
              </div>
            )}

            <div className="absolute top-4 right-4 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
               <button
                onClick={handleDownload}
                className="bg-white/90 hover:bg-white text-slate-900 px-4 py-2 rounded-full font-bold shadow-lg flex items-center gap-2 transform hover:scale-105 transition-all"
              >
                <Download className="w-4 h-4" /> Download
              </button>
            </div>
          </div>
        </div>

        {/* Regeneration Toolbar */}
        <div className="mt-4 bg-slate-800/30 border border-slate-700/50 rounded-xl p-4 flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
          {!showFeedback ? (
            <>
              <div className="text-sm text-slate-400">
                Want to try a different look?
              </div>
              <div className="flex gap-2 w-full sm:w-auto">
                <button 
                  onClick={() => setShowFeedback(true)}
                  disabled={isRegenerating}
                  className="flex-1 sm:flex-none px-4 py-2 bg-slate-700 hover:bg-slate-600 text-slate-200 rounded-lg text-sm font-medium transition-colors flex items-center justify-center gap-2"
                >
                  <Wand2 className="w-4 h-4" /> Refine
                </button>
                <button 
                  onClick={() => onRegenerate("")}
                  disabled={isRegenerating}
                  className="flex-1 sm:flex-none px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white rounded-lg text-sm font-medium transition-colors flex items-center justify-center gap-2"
                >
                  <RefreshCw className={`w-4 h-4 ${isRegenerating ? 'animate-spin' : ''}`} />
                  Randomize
                </button>
              </div>
            </>
          ) : (
            <div className="w-full space-y-3 animate-in fade-in slide-in-from-top-2">
              <textarea
                value={feedback}
                onChange={(e) => setFeedback(e.target.value)}
                placeholder="Describe changes (e.g., 'Use warm sunset lighting', 'Make it a beach setting')..."
                className="w-full bg-slate-900/50 border border-slate-600 rounded-lg p-3 text-sm text-white placeholder:text-slate-500 focus:ring-2 focus:ring-brand-500 focus:border-transparent outline-none h-20 resize-none"
                autoFocus
              />
              <div className="flex justify-end gap-2">
                <button 
                  onClick={() => setShowFeedback(false)}
                  className="px-4 py-2 text-slate-400 hover:text-white text-sm"
                >
                  Cancel
                </button>
                <button 
                  onClick={handleRegenerateClick}
                  disabled={isRegenerating || !feedback.trim()}
                  className="px-6 py-2 bg-brand-600 hover:bg-brand-500 text-white rounded-lg text-sm font-medium transition-colors flex items-center gap-2"
                >
                  <Wand2 className="w-4 h-4" /> Generate New Version
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Right Column: Hashtags */}
      <div className="w-full lg:w-80 flex-shrink-0 space-y-4">
        <div className="bg-slate-800/50 backdrop-blur border border-slate-700 rounded-2xl p-6 h-full">
          <div className="flex justify-between items-center mb-4">
            <h3 className="font-bold text-white flex items-center gap-2">
              <Hash className="text-brand-400 w-4 h-4" /> Viral Tags
            </h3>
            <button
              onClick={handleCopyHashtags}
              className="p-2 hover:bg-slate-700 rounded-lg text-slate-400 hover:text-white transition-colors"
              title="Copy All"
            >
              <Copy className="w-4 h-4" />
            </button>
          </div>
          
          <div className="flex flex-wrap gap-2 content-start">
            {result.hashtags.map((tag, idx) => (
              <span 
                key={idx}
                className="bg-slate-900/50 text-slate-300 px-2.5 py-1 rounded-md text-xs border border-slate-700/50 hover:border-brand-500/50 hover:text-brand-300 transition-colors cursor-default select-all"
              >
                {tag}
              </span>
            ))}
          </div>
        </div>
      </div>

    </div>
  );
};