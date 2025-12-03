
export enum AnalysisStatus {
  IDLE = 'IDLE',
  ANALYZING = 'ANALYZING',
  GENERATING = 'GENERATING',
  COMPLETE = 'COMPLETE',
  ERROR = 'ERROR'
}

export type AspectRatio = "1:1" | "3:4" | "4:3" | "9:16" | "16:9";

export type SkinTone = "Fair" | "Medium" | "Olive" | "Tan" | "Dark" | "Deep";

export interface ClothAnalysis {
  clothType: string;
  ageGroup: string;
  visualDescription: string;
  trendingStyle: string; // New field for market research
}

export interface GeneratedResult {
  imageUrl: string; // Base64 or Blob URL
  hashtags: string[];
}

export interface AppState {
  originalImage: string | null; // Base64
  status: AnalysisStatus;
  analysis: ClothAnalysis | null;
  result: GeneratedResult | null;
  selectedRatio: AspectRatio;
  selectedSkinTone: SkinTone;
  error: string | null;
}
