import { GoogleGenAI, Type } from "@google/genai";
import { ClothAnalysis, AspectRatio, SkinTone } from "../types";

// Helper function to initialize the AI client only when needed
const getAiClient = () => {
  let apiKey: string | undefined;

  // 1. Check for standard process.env (Injected by Vite define in vite.config.ts)
  try {
    // @ts-ignore
    apiKey = process.env.API_KEY;
  } catch (e) {
    // Ignore if process is undefined
  }

  // 2. Fallback: Check for Local Storage (Manual Override)
  if (!apiKey || apiKey.length === 0) {
    if (typeof window !== 'undefined') {
      const localKey = localStorage.getItem('INSTACLOTH_API_KEY');
      if (localKey) apiKey = localKey;
    }
  }

  // 3. Fallback: Check for AI Studio (IDX/Cloud Shell) specific global
  if (!apiKey || apiKey.length === 0) {
    // @ts-ignore
    if (typeof window !== 'undefined' && window.aistudio && window.aistudio.apiKey) {
        // @ts-ignore
        apiKey = window.aistudio.apiKey;
    }
  }

  if (apiKey && apiKey.length > 0) {
    return new GoogleGenAI({ apiKey });
  }

  throw new Error("API Key is missing. Please enter your API Key in the settings or check your .env file.");
};

/**
 * Validates the connection to Gemini API.
 * Useful for debugging if the key is working.
 */
export const validateConnection = async (): Promise<boolean> => {
  try {
    const ai = getAiClient();
    // Simple lightweight call to check auth
    await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: { parts: [{ text: "ping" }] },
      config: { maxOutputTokens: 1 }
    });
    return true;
  } catch (error) {
    console.error("Connection Validation Failed:", error);
    return false;
  }
};

/**
 * Robust retry wrapper for API calls to handle 429 Rate Limits
 */
async function retryOperation<T>(operation: () => Promise<T>, retries = 3, delay = 2000): Promise<T> {
  try {
    return await operation();
  } catch (error: any) {
    const isRateLimit = 
      error.status === 429 || 
      error.code === 429 || 
      (error.message && (error.message.includes('429') || error.message.includes('quota') || error.message.includes('RESOURCE_EXHAUSTED')));

    if (retries > 0 && isRateLimit) {
      console.warn(`Rate limit hit. Retrying in ${delay}ms... (${retries} retries left)`);
      await new Promise(resolve => setTimeout(resolve, delay));
      return retryOperation(operation, retries - 1, delay * 2); // Exponential backoff
    }
    
    // Enrich error message for user
    if (isRateLimit) {
       throw new Error("Server is busy (Rate Limit Exceeded). Please try again in a moment.");
    }
    throw error;
  }
}

/**
 * Analyzes the uploaded image to identify cloth type and age group.
 * Now also researches trending styles.
 */
export const analyzeClothImage = async (base64Image: string): Promise<ClothAnalysis> => {
  return retryOperation(async () => {
    try {
      const ai = getAiClient();
      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: {
          parts: [
            {
              inlineData: {
                mimeType: 'image/jpeg',
                data: base64Image
              }
            },
            {
              text: `Analyze this clothing image acting as a professional fashion merchandiser. 
              Return a JSON object with:
              1. 'clothType': Specific name of the garment.
              2. 'ageGroup': The most likely intended age group.
              3. 'visualDescription': A concise, technical visual summary (texture, fabric, cut).
              4. 'trendingStyle': Research the current best-selling photography styles for this specific item in the industry. Describe the ideal setting, lighting, and mood that top sellers use for this product type.`
            }
          ]
        },
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              clothType: { type: Type.STRING },
              ageGroup: { type: Type.STRING },
              visualDescription: { type: Type.STRING },
              trendingStyle: { type: Type.STRING }
            },
            required: ["clothType", "ageGroup", "visualDescription", "trendingStyle"]
          }
        }
      });

      const text = response.text;
      if (!text) throw new Error("No analysis returned");
      return JSON.parse(text) as ClothAnalysis;

    } catch (error) {
      console.error("Analysis Error:", error);
      throw error;
    }
  });
};

/**
 * Generates a viral-style Instagram model photo.
 * Enhanced for skin tone equity and user feedback.
 */
export const generateLifestyleImage = async (
  base64Original: string,
  analysis: ClothAnalysis,
  ratio: AspectRatio,
  skinTone: SkinTone,
  userFeedback?: string
): Promise<string> => {
  return retryOperation(async () => {
    try {
      const ai = getAiClient();
      
      // Specialized lighting instructions to ensure equity across skin tones
      const skinToneLightingMap: Record<SkinTone, string> = {
        "Fair": "Soft, diffused daylight to maintain skin texture without washout.",
        "Medium": "Warm, golden hour lighting to enhance skin warmth.",
        "Olive": "Natural lighting that balances warm and cool undertones.",
        "Tan": "Rich, sun-kissed lighting to accentuate the glow.",
        "Dark": "High-dynamic range lighting, ensuring skin looks rich and luminous, not shadowed. Use rim lighting to separate subject from background.",
        "Deep": "Exquisite, well-lit composition. Ensure the skin reflects light beautifully with specular highlights. Avoid crushing blacks. Jewel-tone lighting accents."
      };

      const lightingInstruction = skinToneLightingMap[skinTone];

      const prompt = `
        Create a professional, viral-worthy fashion photograph.
        
        SUBJECT: A realistic ${analysis.ageGroup} model with ${skinTone} skin tone.
        CLOTHING: The model is wearing the following item: ${analysis.clothType}. 
        VISUAL DETAILS: ${analysis.visualDescription}. The clothing must look exactly like the reference.
        
        SETTING & MOOD (Based on Industry Trends): ${analysis.trendingStyle}.
        
        LIGHTING: ${lightingInstruction}
        
        STYLE: Authentic, high-end Instagram aesthetic. Shallow depth of field (bokeh). Film grain. Imperfect, natural pose.
        
        ${userFeedback ? `IMPORTANT USER REFINEMENT: The user wants changes. ${userFeedback}. Prioritize this request over standard trends.` : ''}
      `;

      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash-image',
        contents: {
          parts: [
            {
              inlineData: {
                mimeType: 'image/jpeg',
                data: base64Original
              }
            },
            {
              text: prompt
            }
          ]
        },
        config: {
          imageConfig: {
            aspectRatio: ratio
          }
        }
      });

      // Extract image from parts
      const parts = response.candidates?.[0]?.content?.parts;
      if (parts) {
        for (const part of parts) {
          if (part.inlineData && part.inlineData.data) {
            return `data:image/jpeg;base64,${part.inlineData.data}`;
          }
        }
      }
      
      throw new Error("No image generated.");
    } catch (error) {
      console.error("Generation Error:", error);
      throw error;
    }
  }, 3, 2500); // 3 retries, starting with 2.5s delay for image gen as it is heavier
};

/**
 * Generates relevant hashtags based on the analysis.
 */
export const generateHashtags = async (analysis: ClothAnalysis): Promise<string[]> => {
  return retryOperation(async () => {
    try {
      const ai = getAiClient();
      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: `Generate 25 viral, high-reach, and niche Instagram hashtags for a post selling a ${analysis.clothType} for ${analysis.ageGroup}.
        Include tags about fashion, style, the specific item, and general lifestyle.
        Return ONLY the hashtags separated by spaces.`,
      });

      const text = response.text;
      if (!text) return ["#fashion", "#style", "#instafashion"];
      
      return text.split(/[\s\n]+/).filter(tag => tag.startsWith('#'));
    } catch (error) {
      console.error("Hashtag Error:", error);
      return ["#fashion", "#ootd", "#style"];
    }
  });
};
