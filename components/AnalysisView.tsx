import React from 'react';
import { ClothAnalysis, AspectRatio, SkinTone } from '../types';
import { Sparkles, Ratio, Palette, Check } from 'lucide-react';

interface AnalysisViewProps {
  analysis: ClothAnalysis;
  selectedRatio: AspectRatio;
  selectedSkinTone: SkinTone;
  onRatioChange: (ratio: AspectRatio) => void;
  onSkinToneChange: (tone: SkinTone) => void;
  onGenerate: () => void;
  isGenerating: boolean;
}

const RATIO_OPTIONS: AspectRatio[] = ["1:1", "3:4", "4:3", "9:16", "16:9"];

const SKIN_TONE_OPTIONS: { value: SkinTone; color: string }[] = [
  { value: "Fair", color: "#F9E4D6" },
  { value: "Medium", color: "#EAC096" },
  { value: "Olive", color: "#C69666" },
  { value: "Tan", color: "#A97651" },
  { value: "Dark", color: "#7B4D2A" },
  { value: "Deep", color: "#49291D" },
];

export const AnalysisView: React.FC<AnalysisViewProps> = ({ 
  analysis, 
  selectedRatio, 
  selectedSkinTone,
  onRatioChange, 
  onSkinToneChange,
  onGenerate,
  isGenerating 
}) => {
  return (
    <div className="w-full max-w-3xl mx-auto mt-8 animate-fade-in">
      
      <div className="bg-slate-800/50 backdrop-blur border border-slate-700 rounded-3xl overflow-hidden shadow-2xl">
        
        {/* Header Section: Analysis Results */}
        <div className="bg-slate-900/60 p-8 text-center border-b border-slate-700">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-brand-900/30 border border-brand-500/30 text-brand-300 text-xs font-medium mb-4">
            <Sparkles className="w-3 h-3" /> AI Analysis Complete
          </div>
          <h2 className="text-3xl font-bold text-white mb-2 tracking-tight">{analysis.clothType}</h2>
          <div className="flex justify-center items-center gap-3 text-slate-400">
            <span className="bg-slate-800 px-3 py-1 rounded-lg text-sm font-medium text-slate-300">{analysis.ageGroup}</span>
            <span className="text-slate-600">•</span>
            <span className="text-sm italic opacity-80 max-w-md truncate">{analysis.visualDescription}</span>
          </div>
        </div>

        {/* Controls Section */}
        <div className="p-8 space-y-8">
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {/* Aspect Ratio Selector */}
            <div className="space-y-3">
              <label className="text-sm font-medium text-slate-400 flex items-center gap-2">
                <Ratio className="w-4 h-4" /> Aspect Ratio
              </label>
              <div className="grid grid-cols-5 gap-2">
                {RATIO_OPTIONS.map((r) => (
                  <button
                    key={r}
                    onClick={() => onRatioChange(r)}
                    disabled={isGenerating}
                    className={`aspect-square rounded-lg text-xs font-medium transition-all flex items-center justify-center ${
                      selectedRatio === r 
                        ? 'bg-slate-100 text-slate-900 shadow-lg scale-105' 
                        : 'bg-slate-800 text-slate-400 hover:bg-slate-700 hover:text-slate-200'
                    }`}
                  >
                    {r}
                  </button>
                ))}
              </div>
            </div>

            {/* Skin Tone Selector */}
            <div className="space-y-3">
              <label className="text-sm font-medium text-slate-400 flex items-center gap-2">
                <Palette className="w-4 h-4" /> Model Preference
              </label>
              <div className="flex items-center justify-between bg-slate-800/50 p-2 rounded-xl border border-slate-700/50">
                {SKIN_TONE_OPTIONS.map((tone) => (
                  <button
                    key={tone.value}
                    onClick={() => onSkinToneChange(tone.value)}
                    disabled={isGenerating}
                    className={`relative w-8 h-8 rounded-full transition-all duration-300 ${
                      selectedSkinTone === tone.value
                        ? 'ring-2 ring-white ring-offset-2 ring-offset-slate-900 scale-110'
                        : 'hover:scale-105 opacity-70 hover:opacity-100'
                    }`}
                    style={{ backgroundColor: tone.color }}
                    title={tone.value}
                  >
                    {selectedSkinTone === tone.value && (
                      <span className="sr-only">Selected</span>
                    )}
                  </button>
                ))}
              </div>
              <div className="text-right text-xs text-slate-500">
                Tone: <span className="text-slate-300">{selectedSkinTone}</span>
              </div>
            </div>
          </div>

          {/* Generate Button */}
          <button
            onClick={onGenerate}
            disabled={isGenerating}
            className={`w-full py-4 rounded-xl font-bold text-lg flex items-center justify-center gap-2 transition-all transform hover:scale-[1.01] active:scale-[0.99] shadow-xl ${
              isGenerating 
                ? 'bg-slate-700 text-slate-400 cursor-wait' 
                : 'bg-gradient-to-r from-brand-600 to-indigo-600 text-white shadow-brand-900/40 hover:shadow-brand-900/60'
            }`}
          >
            {isGenerating ? (
              <>
                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                Processing Market Data...
              </>
            ) : (
              <>
                <Sparkles className="w-5 h-5" /> Generate Photoshoot
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};