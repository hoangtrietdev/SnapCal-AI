import { GoogleGenAI, Type } from "@google/genai";
import { AnalysisResult } from "../types";
import { simpleHash } from "../utils";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
const CACHE_KEY_PREFIX = 'snapcal_cache_';
const CACHE_EXPIRY_MS = 7 * 24 * 60 * 60 * 1000; // 1 week

export const analyzeFoodImage = async (base64Image: string): Promise<AnalysisResult> => {
  try {
    // Strip header if present (e.g., "data:image/jpeg;base64,")
    const cleanBase64 = base64Image.split(',')[1] || base64Image;
    
    // 1. Generate Hash
    const imageHash = simpleHash(cleanBase64);
    const cacheKey = `${CACHE_KEY_PREFIX}${imageHash}`;
    
    // 2. Check Cache
    const cachedItem = localStorage.getItem(cacheKey);
    if (cachedItem) {
      const { timestamp, data } = JSON.parse(cachedItem);
      if (Date.now() - timestamp < CACHE_EXPIRY_MS) {
        console.log("Returning cached analysis result");
        return data as AnalysisResult;
      } else {
        localStorage.removeItem(cacheKey); // Expired
      }
    }

    // 3. Call AI if not in cache
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: "image/jpeg",
              data: cleanBase64
            }
          },
          {
            text: "Analyze this image and identify the main food dish. Estimate the calories and macronutrients for the entire serving shown. Consistency is key. Use standard USDA portion sizes as a baseline. If the portion size is ambiguous, assume a standard average restaurant serving. Avoid giving ranges; provide a single, most likely integer estimate. Be realistic. If it is not food, return 0 for all values and 'Unknown' for name."
          }
        ]
      },
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            foodName: { type: Type.STRING },
            calories: { type: Type.NUMBER },
            protein: { type: Type.NUMBER, description: "grams of protein" },
            carbs: { type: Type.NUMBER, description: "grams of carbs" },
            fat: { type: Type.NUMBER, description: "grams of fat" },
            confidence: { type: Type.NUMBER, description: "Confidence score 0-1" }
          },
          required: ["foodName", "calories", "protein", "carbs", "fat", "confidence"]
        }
      }
    });

    if (response.text) {
      const result = JSON.parse(response.text) as AnalysisResult;
      
      // 4. Save to Cache
      localStorage.setItem(cacheKey, JSON.stringify({
        timestamp: Date.now(),
        data: result
      }));
      
      return result;
    }
    
    throw new Error("No data returned from AI");

  } catch (error) {
    console.error("Gemini Analysis Error:", error);
    // Fallback error
    return {
      foodName: "Could not analyze",
      calories: 0,
      protein: 0,
      carbs: 0,
      fat: 0,
      confidence: 0
    };
  }
};