import React, { useCallback } from 'react';
import { UploadCloud } from 'lucide-react';

interface UploadZoneProps {
  onImageSelected: (base64: string) => void;
  disabled: boolean;
}

export const UploadZone: React.FC<UploadZoneProps> = ({ onImageSelected, disabled }) => {
  
  const handleFileChange = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        alert("File size too large. Please upload an image under 5MB.");
        return;
      }
      
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64String = reader.result as string;
        // Remove data URL prefix for API usage later if needed, but usually we keep it for preview
        // For Gemini API we need strictly the base64 data part often, but the helper usually handles stripping or we do it in service
        const base64Data = base64String.split(',')[1];
        onImageSelected(base64Data);
      };
      reader.readAsDataURL(file);
    }
  }, [onImageSelected]);

  return (
    <div className={`relative w-full max-w-xl mx-auto border-2 border-dashed rounded-2xl p-12 transition-all duration-300 ${disabled ? 'border-slate-700 opacity-50 cursor-not-allowed' : 'border-slate-600 hover:border-brand-500 hover:bg-slate-800/50'}`}>
      <input
        type="file"
        accept="image/jpeg, image/png, image/webp"
        onChange={handleFileChange}
        disabled={disabled}
        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10 disabled:cursor-not-allowed"
      />
      <div className="text-center">
        <div className="mx-auto h-12 w-12 text-slate-400">
          <UploadCloud className="w-full h-full" />
        </div>
        <h3 className="mt-2 text-lg font-medium text-slate-200">Upload Product Image</h3>
        <p className="mt-1 text-sm text-slate-400">PNG, JPG up to 5MB</p>
      </div>
    </div>
  );
};