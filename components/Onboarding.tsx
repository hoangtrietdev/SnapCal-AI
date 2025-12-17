import React, { useState } from 'react';
import { ActivityLevel, Gender, Goal, UserProfile } from '../types';
import { calculateBMR, calculateTargetCalories, calculateTDEE } from '../utils';
import { ChevronRight, Ruler, Weight, User, Activity, Target } from 'lucide-react';

interface Props {
  onComplete: (profile: UserProfile) => void;
}

export const Onboarding: React.FC<Props> = ({ onComplete }) => {
  const [step, setStep] = useState(1);
  const [formData, setFormData] = useState<Partial<UserProfile>>({
    gender: Gender.MALE,
    activityLevel: ActivityLevel.SEDENTARY,
    goal: Goal.LOSE,
  });

  const handleNext = () => {
    if (step === 4) {
      // Calculate final stats
      const { weight, height, age, gender, activityLevel, goal, name, targetWeight } = formData as UserProfile;
      const bmr = calculateBMR(weight, height, age, gender);
      const tdee = calculateTDEE(bmr, activityLevel);
      const targetCalories = calculateTargetCalories(tdee, goal);

      onComplete({
        name,
        age,
        gender,
        height,
        weight,
        targetWeight,
        activityLevel,
        goal,
        targetCalories,
        hasOnboarded: true
      } as UserProfile);
    } else {
      setStep(s => s + 1);
    }
  };

  const isStepValid = () => {
    if (step === 1) return formData.name && formData.age && formData.gender;
    if (step === 2) return formData.height && formData.weight && formData.targetWeight;
    if (step === 3) return formData.activityLevel;
    return true;
  };

  return (
    <div className="h-full bg-slate-950 flex flex-col items-center justify-center p-6 text-slate-100 overflow-y-auto no-scrollbar">
      <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-3xl shadow-xl shadow-black/50 p-8 my-auto">
        <div className="mb-8">
            <h1 className="text-2xl font-bold text-brand-400 mb-2">Let's get to know you</h1>
            <div className="h-2 w-full bg-slate-800 rounded-full overflow-hidden">
                <div 
                    className="h-full bg-brand-gradient transition-all duration-500 ease-out"
                    style={{ width: `${(step / 4) * 100}%` }}
                />
            </div>
        </div>

        <div className="min-h-[300px]">
        {step === 1 && (
          <div className="space-y-4 animate-fade-in">
            <h2 className="text-xl font-semibold flex items-center gap-2 text-white"><User className="w-5 h-5 text-brand-500"/> Basics</h2>
            <div>
              <label className="block text-sm font-medium mb-1 text-slate-300">Name</label>
              <input 
                type="text" 
                className="w-full p-3 bg-slate-800 border border-slate-700 rounded-xl text-white placeholder-slate-500 focus:ring-2 focus:ring-brand-500 focus:border-transparent outline-none"
                placeholder="Your name"
                value={formData.name || ''}
                onChange={e => setFormData({...formData, name: e.target.value})}
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1 text-slate-300">Age</label>
              <input 
                type="number" 
                className="w-full p-3 bg-slate-800 border border-slate-700 rounded-xl text-white placeholder-slate-500 focus:ring-2 focus:ring-brand-500 focus:border-transparent outline-none"
                placeholder="25"
                value={formData.age || ''}
                onChange={e => setFormData({...formData, age: Number(e.target.value)})}
              />
            </div>
            <div>
                <label className="block text-sm font-medium mb-1 text-slate-300">Gender</label>
                <div className="grid grid-cols-2 gap-2">
                    {[Gender.MALE, Gender.FEMALE].map(g => (
                        <button
                            key={g}
                            onClick={() => setFormData({...formData, gender: g})}
                            className={`p-3 rounded-xl border-2 transition-all ${formData.gender === g ? 'border-brand-500 bg-brand-900/20 text-brand-400 font-bold' : 'border-slate-700 text-slate-400 hover:bg-slate-800'}`}
                        >
                            {g}
                        </button>
                    ))}
                </div>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-4 animate-fade-in">
             <h2 className="text-xl font-semibold flex items-center gap-2 text-white"><Ruler className="w-5 h-5 text-brand-500"/> Body Stats</h2>
            <div>
              <label className="block text-sm font-medium mb-1 text-slate-300">Height (cm)</label>
              <input 
                type="number" 
                className="w-full p-3 bg-slate-800 border border-slate-700 rounded-xl text-white placeholder-slate-500 focus:ring-2 focus:ring-brand-500 focus:border-transparent outline-none"
                placeholder="175"
                value={formData.height || ''}
                onChange={e => setFormData({...formData, height: Number(e.target.value)})}
              />
            </div>
            <div className="flex gap-4">
                <div className="flex-1">
                    <label className="block text-sm font-medium mb-1 text-slate-300">Current Weight (kg)</label>
                    <input 
                        type="number" 
                        className="w-full p-3 bg-slate-800 border border-slate-700 rounded-xl text-white placeholder-slate-500 focus:ring-2 focus:ring-brand-500 focus:border-transparent outline-none"
                        placeholder="70"
                        value={formData.weight || ''}
                        onChange={e => setFormData({...formData, weight: Number(e.target.value)})}
                    />
                </div>
                <div className="flex-1">
                    <label className="block text-sm font-medium mb-1 text-brand-400">Target Weight (kg)</label>
                    <input 
                        type="number" 
                        className="w-full p-3 bg-slate-800 border-2 border-brand-500/30 rounded-xl text-white placeholder-slate-500 focus:ring-2 focus:ring-brand-500 focus:border-transparent outline-none"
                        placeholder="65"
                        value={formData.targetWeight || ''}
                        onChange={e => setFormData({...formData, targetWeight: Number(e.target.value)})}
                    />
                </div>
            </div>
            {formData.weight && formData.targetWeight && (
                <div className="text-xs text-center text-slate-500">
                    Difference: <span className="text-white font-bold">{Math.abs(formData.weight - formData.targetWeight).toFixed(1)} kg</span>
                    {formData.weight > formData.targetWeight ? ' to lose' : formData.weight < formData.targetWeight ? ' to gain' : ' to maintain'}
                </div>
            )}
          </div>
        )}

        {step === 3 && (
          <div className="space-y-4 animate-fade-in">
             <h2 className="text-xl font-semibold flex items-center gap-2 text-white"><Activity className="w-5 h-5 text-brand-500"/> Activity Level</h2>
            <div className="space-y-2">
                {Object.values(ActivityLevel).map((level) => (
                    <button
                        key={level}
                        onClick={() => setFormData({...formData, activityLevel: level})}
                        className={`w-full text-left p-3 rounded-xl border-2 transition-all ${formData.activityLevel === level ? 'border-brand-500 bg-brand-900/20 text-brand-400' : 'border-slate-700 text-slate-400 hover:bg-slate-800'}`}
                    >
                        {level}
                    </button>
                ))}
            </div>
          </div>
        )}

        {step === 4 && (
          <div className="space-y-4 animate-fade-in">
             <h2 className="text-xl font-semibold flex items-center gap-2 text-white"><Target className="w-5 h-5 text-brand-500"/> Your Goal</h2>
             <div className="space-y-2">
                {Object.values(Goal).map((g) => (
                    <button
                        key={g}
                        onClick={() => setFormData({...formData, goal: g})}
                        className={`w-full text-left p-4 rounded-xl border-2 transition-all ${formData.goal === g ? 'border-brand-500 bg-brand-900/20 text-brand-400 font-bold' : 'border-slate-700 text-slate-400 hover:bg-slate-800'}`}
                    >
                        {g}
                    </button>
                ))}
            </div>
            
            <div className="mt-4 p-4 bg-slate-800/50 border border-slate-700 text-slate-300 rounded-xl text-sm">
                Based on your stats, we will calculate a custom daily calorie plan to help you <span className="text-brand-400 font-semibold">{formData.goal?.toLowerCase()}</span>.
            </div>
          </div>
        )}
        </div>

        <button
            onClick={handleNext}
            disabled={!isStepValid()}
            className={`w-full mt-6 p-4 rounded-xl flex items-center justify-center gap-2 font-bold text-lg transition-all
            ${isStepValid() ? 'bg-brand-gradient text-white shadow-lg shadow-brand-900/50 hover:opacity-90' : 'bg-slate-800 text-slate-600 cursor-not-allowed'}`}
        >
            {step === 4 ? 'Calculate Plan' : 'Next Step'} <ChevronRight />
        </button>

      </div>
    </div>
  );
};