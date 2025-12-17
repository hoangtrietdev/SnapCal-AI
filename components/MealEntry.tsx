import React, { useState, useRef } from 'react';
import { Camera, X, Check, Loader2, RotateCcw } from 'lucide-react';
import { analyzeFoodImage } from '../services/geminiService';
import { AnalysisResult, Meal } from '../types';
import { resizeImage } from '../utils';

interface Props {
  onSave: (meal: Omit<Meal, 'id' | 'timestamp'>) => void;
  onCancel: () => void;
}

export const MealEntry: React.FC<Props> = ({ onSave, onCancel }) => {
  const [image, setImage] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysis, setAnalysis] = useState<AnalysisResult | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      const reader = new FileReader();
      reader.onloadend = async () => {
        const base64 = reader.result as string;
        // Optimize image before setting state and analyzing
        const resized = await resizeImage(base64);
        setImage(resized);
        analyzeImage(resized);
      };
      reader.readAsDataURL(file);
    }
  };

  const analyzeImage = async (img: string) => {
    setIsAnalyzing(true);
    try {
      const result = await analyzeFoodImage(img);
      setAnalysis(result);
    } catch (err) {
      console.error(err);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleSave = () => {
    if (analysis && image) {
      onSave({
        name: analysis.foodName,
        calories: analysis.calories,
        protein: analysis.protein,
        carbs: analysis.carbs,
        fat: analysis.fat,
        imageUrl: image
      });
    }
  };

  if (!image) {
    return (
      <div className="absolute inset-0 bg-slate-950 z-50 flex flex-col">
        <div className="flex-1 flex flex-col items-center justify-center p-6 text-center">
            <div className="w-24 h-24 rounded-full bg-slate-900 border border-slate-800 flex items-center justify-center mb-6 animate-pulse">
                <Camera className="w-10 h-10 text-brand-500" />
            </div>
            <h2 className="text-2xl font-bold text-white mb-2">Snap your meal</h2>
            <p className="text-slate-400 mb-8 max-w-xs">Take a clear photo of your food. AI will analyze the calories for you.</p>
            
            <button 
                onClick={() => fileInputRef.current?.click()}
                className="w-full max-w-sm bg-brand-gradient text-white p-4 rounded-2xl font-bold text-lg mb-4 hover:opacity-90 transition-opacity shadow-lg shadow-brand-900/30"
            >
                Take Photo
            </button>
            <button 
                onClick={onCancel}
                className="text-slate-400 font-medium p-4 hover:text-white transition-colors"
            >
                Cancel
            </button>
            <input 
                type="file" 
                ref={fileInputRef} 
                className="hidden" 
                accept="image/*" 
                capture="environment" // Forces camera on mobile
                onChange={handleFileChange}
            />
        </div>
      </div>
    );
  }

  return (
    <div className="absolute inset-0 bg-slate-950 z-50 flex flex-col overflow-y-auto no-scrollbar">
      {/* Image Preview Area */}
      <div className="relative w-full h-72 bg-slate-900 shrink-0">
         <img src={image} alt="Meal" className="w-full h-full object-cover opacity-80" />
         <button 
            onClick={() => setImage(null)}
            className="absolute top-4 left-4 w-10 h-10 bg-black/60 rounded-full flex items-center justify-center text-white backdrop-blur-md border border-white/10"
         >
            <RotateCcw className="w-5 h-5"/>
         </button>
      </div>

      <div className="flex-1 p-6 -mt-6 bg-slate-950 rounded-t-3xl relative border-t border-slate-900">
        {isAnalyzing ? (
            <div className="flex flex-col items-center justify-center py-12">
                <Loader2 className="w-12 h-12 text-brand-500 animate-spin mb-4" />
                <p className="text-lg font-semibold text-slate-200">Analyzing your food...</p>
                <p className="text-slate-500 text-sm">Identifying ingredients & portion size</p>
            </div>
        ) : analysis ? (
            <div className="space-y-6 animate-fade-in pb-12">
                <div>
                    <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Dish Name</label>
                    <input 
                        value={analysis.foodName}
                        onChange={(e) => setAnalysis({...analysis, foodName: e.target.value})}
                        className="w-full text-2xl font-bold text-white border-b-2 border-slate-800 py-2 focus:border-brand-500 outline-none bg-transparent"
                    />
                </div>

                <div className="grid grid-cols-2 gap-4">
                    <div className="bg-brand-900/20 p-4 rounded-2xl border border-brand-900/50">
                        <label className="text-xs font-bold text-brand-400 uppercase">Calories</label>
                        <div className="flex items-baseline gap-1">
                            <input 
                                type="number"
                                value={analysis.calories}
                                onChange={(e) => setAnalysis({...analysis, calories: Number(e.target.value)})}
                                className="text-3xl font-bold text-brand-400 bg-transparent w-full outline-none"
                            />
                            <span className="text-sm font-medium text-brand-600">kcal</span>
                        </div>
                    </div>
                     <div className="grid grid-cols-1 gap-2">
                         <div className="flex justify-between items-center p-2 bg-slate-900 rounded-xl border border-slate-800">
                            <span className="text-xs font-bold text-slate-400">Protein</span>
                            <span className="font-bold text-slate-200">{analysis.protein}g</span>
                         </div>
                         <div className="flex justify-between items-center p-2 bg-slate-900 rounded-xl border border-slate-800">
                            <span className="text-xs font-bold text-slate-400">Carbs</span>
                            <span className="font-bold text-slate-200">{analysis.carbs}g</span>
                         </div>
                         <div className="flex justify-between items-center p-2 bg-slate-900 rounded-xl border border-slate-800">
                            <span className="text-xs font-bold text-slate-400">Fat</span>
                            <span className="font-bold text-slate-200">{analysis.fat}g</span>
                         </div>
                     </div>
                </div>

                <div className="pt-4 flex gap-4">
                    <button 
                        onClick={() => setImage(null)}
                        className="flex-1 py-4 rounded-xl font-bold text-slate-400 bg-slate-900 hover:bg-slate-800 border border-slate-800"
                    >
                        Retake
                    </button>
                    <button 
                        onClick={handleSave}
                        className="flex-[2] py-4 rounded-xl font-bold text-white bg-brand-gradient shadow-lg shadow-brand-900/50 hover:opacity-90 flex items-center justify-center gap-2"
                    >
                        <Check className="w-5 h-5" /> Add Meal
                    </button>
                </div>
            </div>
        ) : (
            <div className="text-center text-red-400 mt-8">
                <p>Failed to analyze image.</p>
                <button 
                    onClick={() => setImage(null)}
                    className="mt-4 text-slate-400 underline"
                >
                    Try Again
                </button>
            </div>
        )}
      </div>
    </div>
  );
};