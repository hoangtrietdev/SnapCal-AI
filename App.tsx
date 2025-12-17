import React, { useState, useEffect } from 'react';
import { Onboarding } from './components/Onboarding';
import { Dashboard } from './components/Dashboard';
import { MealEntry } from './components/MealEntry';
import { UserProfile, DailyLog, Meal } from './types';
import { getTodayString } from './utils';

const App: React.FC = () => {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [logs, setLogs] = useState<Record<string, DailyLog>>({});
  const [view, setView] = useState<'dashboard' | 'camera'>('dashboard');
  const [isLoading, setIsLoading] = useState(true);

  // Load data on mount
  useEffect(() => {
    const savedUser = localStorage.getItem('snapcal_user');
    const savedLogs = localStorage.getItem('snapcal_logs');
    
    if (savedUser) setUser(JSON.parse(savedUser));
    if (savedLogs) setLogs(JSON.parse(savedLogs));
    
    setIsLoading(false);
  }, []);

  // Save logs whenever they change
  useEffect(() => {
    if (!isLoading) {
      localStorage.setItem('snapcal_logs', JSON.stringify(logs));
    }
  }, [logs, isLoading]);

  // Save user whenever it changes
  useEffect(() => {
    if (user && !isLoading) {
      localStorage.setItem('snapcal_user', JSON.stringify(user));
    }
  }, [user, isLoading]);

  const handleOnboardingComplete = (profile: UserProfile) => {
    setUser(profile);
  };

  const getTodayLog = (): DailyLog => {
    const today = getTodayString();
    if (!logs[today]) {
        // Create new log if not exists
        return {
            date: today,
            meals: [],
            totalCalories: 0,
            isFinished: false
        };
    }
    return logs[today];
  };

  const addMeal = (mealData: Omit<Meal, 'id' | 'timestamp'>) => {
    const today = getTodayString();
    const newMeal: Meal = {
        ...mealData,
        id: crypto.randomUUID(),
        timestamp: Date.now()
    };

    setLogs(prev => {
        const currentLog = prev[today] || { date: today, meals: [], totalCalories: 0, isFinished: false };
        return {
            ...prev,
            [today]: {
                ...currentLog,
                meals: [newMeal, ...currentLog.meals], // Newest first
                totalCalories: currentLog.totalCalories + newMeal.calories
            }
        };
    });
    setView('dashboard');
  };

  const finishDay = () => {
    const today = getTodayString();
    setLogs(prev => ({
        ...prev,
        [today]: {
            ...prev[today],
            isFinished: true
        }
    }));
  };

  if (isLoading) return <div className="h-full flex items-center justify-center bg-slate-950"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-brand-500"></div></div>;

  // App Frame Container
  return (
    <div className="mx-auto bg-slate-950 h-[100dvh] w-full max-w-md relative shadow-2xl shadow-black overflow-hidden text-slate-100 flex flex-col md:border-x md:border-slate-800">
      {!user || !user.hasOnboarded ? (
        <Onboarding onComplete={handleOnboardingComplete} />
      ) : (
        <>
          {view === 'dashboard' && (
            <Dashboard 
                user={user} 
                dailyLog={getTodayLog()} 
                onAddMeal={() => setView('camera')}
                onFinishDay={finishDay}
            />
          )}

          {view === 'camera' && (
            <MealEntry 
                onSave={addMeal}
                onCancel={() => setView('dashboard')}
            />
          )}
        </>
      )}
    </div>
  );
};

export default App;