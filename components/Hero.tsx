import React from 'react';
import { Camera, Sparkles } from 'lucide-react';

export const Hero: React.FC = () => {
  return (
    <div className="text-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="flex justify-center items-center gap-3 mb-4">
        <div className="p-3 bg-brand-600 rounded-2xl shadow-lg shadow-brand-900/50">
          <Camera className="w-8 h-8 text-white" />
        </div>
        <h1 className="text-4xl font-extrabold tracking-tight text-white sm:text-5xl md:text-6xl">
          Insta<span className="text-brand-500">Cloth</span> AI
        </h1>
      </div>
      <p className="mt-4 max-w-2xl mx-auto text-xl text-slate-400">
        Turn your flat lay product shots into viral, <span className="text-brand-400 font-semibold">Instagram-ready</span> model photography instantly.
      </p>
      <div className="mt-4 flex justify-center gap-2 text-sm text-slate-500">
        <span className="flex items-center gap-1"><Sparkles className="w-4 h-4" /> AI Identification</span>
        <span className="flex items-center gap-1">•</span>
        <span className="flex items-center gap-1">Natural Imperfections</span>
        <span className="flex items-center gap-1">•</span>
        <span className="flex items-center gap-1">Viral Hashtags</span>
      </div>
    </div>
  );
};