import React, { useState } from 'react';
import { DailyLog, UserProfile, Goal } from '../types';
import { calculateStreak, getMonthlyStats, getWeeklyStats, isDaySuccessful, calculateBMR, calculateTDEE } from '../utils';
import { PieChart, Pie, Cell, ResponsiveContainer, BarChart, Bar, XAxis, Tooltip } from 'recharts';
import { Plus, CheckCircle, Flame, Utensils, Calendar, Trophy, BarChart2, AlertCircle, XCircle, TrendingDown, TrendingUp, Clock } from 'lucide-react';

interface Props {
  user: UserProfile;
  dailyLog: DailyLog;
  onAddMeal: () => void;
  onFinishDay: () => void;
}

const MIN_CALORIES = 800;

export const Dashboard: React.FC<Props> = ({ user, dailyLog, onAddMeal, onFinishDay }) => {
  const [reportTab, setReportTab] = useState<'day' | 'week' | 'month'>('day');
  const [notification, setNotification] = useState<string | null>(null);

  const eaten = dailyLog.totalCalories;
  const target = user.targetCalories;
  const progressRatio = Math.min(1, Math.max(0, eaten / target));
  
  const allLogs = JSON.parse(localStorage.getItem('snapcal_logs') || '{}');
  const streak = calculateStreak(allLogs, user);
  const weeklyStats = getWeeklyStats(allLogs);
  const monthlyStats = getMonthlyStats(allLogs);
  
  const isSuccess = isDaySuccessful(dailyLog, user);

  // Projection Logic
  const getProjection = () => {
    if (!user.targetWeight) return null;
    
    const bmr = calculateBMR(user.weight, user.height, user.age, user.gender);
    const tdee = calculateTDEE(bmr, user.activityLevel);
    
    // 1 kg fat = approx 7700 kcal
    const CALORIES_PER_KG = 7700;
    
    let dailyDiff = 0;
    let totalNeeded = 0;
    let icon = null;
    let text = "";
    let timeString = "";

    if (user.goal === Goal.LOSE) {
        // We want TDEE > Eaten
        dailyDiff = tdee - eaten; // Positive means deficit (good for weight loss)
        if (user.weight <= user.targetWeight) return { text: "You have reached your goal!", icon: <Trophy className="w-5 h-5 text-yellow-400" /> };
        totalNeeded = (user.weight - user.targetWeight) * CALORIES_PER_KG;
        
        if (dailyDiff <= 0) {
            return { text: "At today's surplus, you are moving away from your goal.", icon: <TrendingUp className="w-5 h-5 text-red-400" /> };
        }
        
        const days = totalNeeded / dailyDiff;
        const months = Math.ceil(days / 30);
        icon = <TrendingDown className="w-5 h-5 text-green-400" />;
        timeString = months > 1 ? `${months} months` : `${Math.ceil(days)} days`;
        text = `At today's rate (-${Math.round(dailyDiff)} kcal), you'll reach ${user.targetWeight}kg in approx ${timeString}.`;

    } else if (user.goal === Goal.GAIN) {
        // We want Eaten > TDEE
        dailyDiff = eaten - tdee; // Positive means surplus (good for gain)
        if (user.weight >= user.targetWeight) return { text: "You have reached your goal!", icon: <Trophy className="w-5 h-5 text-yellow-400" /> };
        totalNeeded = (user.targetWeight - user.weight) * CALORIES_PER_KG;

        if (dailyDiff <= 0) {
            return { text: "At today's deficit, you are moving away from your goal.", icon: <TrendingDown className="w-5 h-5 text-red-400" /> };
        }

        const days = totalNeeded / dailyDiff;
        const months = Math.ceil(days / 30);
        icon = <TrendingUp className="w-5 h-5 text-green-400" />;
        timeString = months > 1 ? `${months} months` : `${Math.ceil(days)} days`;
        text = `At today's rate (+${Math.round(dailyDiff)} kcal), you'll reach ${user.targetWeight}kg in approx ${timeString}.`;

    } else {
        return { text: "Maintenance mode. Keep stabilizing your weight!", icon: <CheckCircle className="w-5 h-5 text-blue-400" /> };
    }

    return { text, icon };
  };

  const handleFinishDayClick = () => {
    if (dailyLog.meals.length === 0) {
      showNotification("Please log at least one meal to finish the day.");
      return;
    }
    if (eaten < MIN_CALORIES) {
      showNotification(`You need at least ${MIN_CALORIES} calories to finish the day.`);
      return;
    }
    onFinishDay();
  };

  const showNotification = (msg: string) => {
    setNotification(msg);
    setTimeout(() => setNotification(null), 3000);
  };

  const renderReportContent = () => {
    if (reportTab === 'day') {
        const projection = getProjection();

        return (
            <div className="flex flex-col h-full animate-fade-in pb-2 overflow-y-auto no-scrollbar">
                {/* Stats Row */}
                <div className="flex items-center justify-between bg-slate-800 p-4 rounded-2xl border border-slate-700 mb-2 shrink-0">
                    <div>
                        <p className="text-slate-400 text-[10px] uppercase font-bold tracking-wider">Total Eaten</p>
                        <p className="text-2xl font-bold text-white">{eaten} <span className="text-sm font-normal text-slate-400">kcal</span></p>
                    </div>
                    <div className="text-right">
                        <p className="text-slate-400 text-[10px] uppercase font-bold tracking-wider">Goal</p>
                        <p className="text-2xl font-bold text-brand-400">{target} <span className="text-sm font-normal text-slate-400">kcal</span></p>
                    </div>
                </div>
                
                {/* Macros Row */}
                <div className="grid grid-cols-3 gap-2 mb-2 shrink-0">
                     <div className="bg-slate-800 p-2 rounded-2xl text-center border border-slate-700">
                        <span className="block text-[10px] text-slate-500 font-bold uppercase">Protein</span>
                        <span className="text-base font-bold text-brand-200">{Math.round(dailyLog.meals.reduce((a, b) => a + b.protein, 0))}g</span>
                    </div>
                    <div className="bg-slate-800 p-2 rounded-2xl text-center border border-slate-700">
                        <span className="block text-[10px] text-slate-500 font-bold uppercase">Carbs</span>
                        <span className="text-base font-bold text-brand-200">{Math.round(dailyLog.meals.reduce((a, b) => a + b.carbs, 0))}g</span>
                    </div>
                    <div className="bg-slate-800 p-2 rounded-2xl text-center border border-slate-700">
                        <span className="block text-[10px] text-slate-500 font-bold uppercase">Fat</span>
                        <span className="text-base font-bold text-brand-200">{Math.round(dailyLog.meals.reduce((a, b) => a + b.fat, 0))}g</span>
                    </div>
                </div>
                
                {/* Status Box */}
                <div className={`p-3 rounded-2xl text-center border flex flex-col justify-center items-center mb-2 shrink-0 ${isSuccess ? 'bg-green-900/20 text-green-400 border-green-800/50' : 'bg-red-900/20 text-red-400 border-red-800/50'}`}>
                    <div className="flex items-center gap-2 mb-1">
                        {isSuccess ? <CheckCircle className="w-5 h-5"/> : <XCircle className="w-5 h-5"/>}
                        <p className="font-bold text-lg">{isSuccess ? 'Goal Met!' : 'Goal Missed'}</p>
                    </div>
                    <p className="text-xs opacity-90">
                        {isSuccess 
                             ? "Great job keeping your streak alive!" 
                             : user.goal === Goal.LOSE 
                                ? "You exceeded your calorie limit. Streak broken."
                                : "You didn't eat enough. Streak broken."
                        }
                    </p>
                    <p className="text-[10px] opacity-60 mt-1 font-mono bg-black/20 px-2 py-1 rounded-full">
                        {eaten > target ? `+${eaten - target}` : `${eaten - target}`} kcal
                    </p>
                </div>

                {/* Projection Box */}
                {projection && (
                    <div className="p-3 bg-slate-800/50 border border-slate-700 rounded-2xl flex items-start gap-3 shrink-0">
                        <div className="bg-slate-900 p-2 rounded-xl text-slate-300 border border-slate-700">
                            {projection.icon || <Clock className="w-5 h-5"/>}
                        </div>
                        <div>
                            <p className="text-xs font-bold text-slate-300 uppercase mb-0.5">Projection</p>
                            <p className="text-sm text-slate-400 leading-tight">{projection.text}</p>
                        </div>
                    </div>
                )}
            </div>
        );
    }
    if (reportTab === 'week') {
        return (
            <div className="h-full w-full pt-2 animate-fade-in flex flex-col">
                <p className="text-center text-slate-400 text-xs mb-2">Last 7 Days</p>
                <div className="flex-1 min-h-0">
                    <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={weeklyStats} margin={{top: 5, right: 5, left: -20, bottom: 0}}>
                            <XAxis dataKey="day" stroke="#64748b" fontSize={10} tickLine={false} axisLine={false} />
                            <Tooltip 
                                cursor={{fill: '#1e293b'}}
                                contentStyle={{backgroundColor: '#0f172a', border: '1px solid #1e293b', borderRadius: '8px', fontSize: '12px'}}
                                labelStyle={{color: '#94a3b8'}}
                            />
                            <Bar dataKey="calories" fill="#3b82f6" radius={[4, 4, 0, 0]}>
                                {weeklyStats.map((entry, index) => (
                                    <Cell key={`cell-${index}`} fill={entry.calories > target + 100 ? '#ef4444' : (entry.calories < target - 100 && user.goal === Goal.GAIN ? '#ef4444' : '#3b82f6')} />
                                ))}
                            </Bar>
                        </BarChart>
                    </ResponsiveContainer>
                </div>
            </div>
        );
    }
    if (reportTab === 'month') {
        return (
            <div className="space-y-3 animate-fade-in py-2 h-full flex flex-col justify-center">
                 <div className="bg-slate-800/50 p-4 rounded-2xl border border-slate-700 flex items-center justify-between">
                    <div>
                        <p className="text-slate-400 text-[10px] font-bold uppercase">{monthlyStats.monthName}</p>
                        <p className="text-2xl font-bold text-white">{monthlyStats.daysTracked}</p>
                        <p className="text-slate-500 text-xs">Days Tracked</p>
                    </div>
                    <Calendar className="w-8 h-8 text-slate-700" />
                 </div>
                 <div className="bg-slate-800/50 p-4 rounded-2xl border border-slate-700 flex items-center justify-between">
                    <div>
                        <p className="text-slate-400 text-[10px] font-bold uppercase">Monthly Avg</p>
                        <p className="text-2xl font-bold text-brand-400">{monthlyStats.averageCalories}</p>
                        <p className="text-slate-500 text-xs">kcal / day</p>
                    </div>
                    <BarChart2 className="w-8 h-8 text-slate-700" />
                 </div>
            </div>
        );
    }
  };

  return (
    <div className="h-full flex flex-col relative bg-slate-950">
      
      {/* Notification Toast */}
      {notification && (
        <div className="absolute top-safe left-4 right-4 z-50 animate-fade-in-down pt-4">
          <div className="bg-red-500/10 border border-red-500/50 backdrop-blur-md text-red-200 px-4 py-3 rounded-2xl shadow-xl flex items-center gap-3">
            <AlertCircle className="w-5 h-5 text-red-500 shrink-0" />
            <span className="text-sm font-medium">{notification}</span>
          </div>
        </div>
      )}

      {/* Scrollable Content Area */}
      <div className="flex-1 overflow-y-auto no-scrollbar pb-safe flex flex-col">
        {/* Header - Dynamic Size */}
        <div className={`bg-slate-900 rounded-b-3xl shadow-lg shadow-black/20 sticky top-0 z-10 border-b border-slate-800 transition-all duration-300 ${dailyLog.isFinished ? 'p-4 pt-safe shrink-0' : 'p-6 pt-safe'}`}>
            <div className="flex justify-between items-center mb-4">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-brand-gradient flex items-center justify-center text-white font-bold text-lg shadow-lg shadow-brand-500/20">
                        {user.name.charAt(0)}
                    </div>
                    <div>
                        <h1 className="text-lg font-bold text-slate-100 leading-tight">Hello, {user.name}</h1>
                        <p className="text-slate-400 text-xs">{user.goal}</p>
                    </div>
                </div>
                <div className="flex items-center gap-2 bg-slate-800 px-3 py-1.5 rounded-full border border-slate-700">
                    <Flame className={`w-4 h-4 ${streak > 0 ? 'text-orange-500 fill-orange-500' : 'text-slate-500'}`} />
                    <span className={`text-sm font-bold ${streak > 0 ? 'text-orange-400' : 'text-slate-500'}`}>{streak}</span>
                </div>
            </div>

            {/* Header Content Switch */}
            {!dailyLog.isFinished ? (
                <div className="relative h-64 w-full flex items-center justify-center">
                    <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                            {/* Track Layer */}
                            <Pie
                                data={[{ value: 1 }]}
                                cx="50%"
                                cy="50%"
                                innerRadius={80}
                                outerRadius={100}
                                startAngle={90}
                                endAngle={-270}
                                dataKey="value"
                                fill="#1e293b"
                                stroke="none"
                                isAnimationActive={false}
                            />
                            {/* Progress Layer */}
                            {progressRatio > 0 && (
                                <Pie
                                    data={[{ value: 1 }]}
                                    cx="50%"
                                    cy="50%"
                                    innerRadius={80}
                                    outerRadius={100}
                                    startAngle={90}
                                    endAngle={90 - (360 * progressRatio)}
                                    dataKey="value"
                                    stroke="none"
                                    cornerRadius={10}
                                >
                                    <Cell fill="url(#colorGradient)" />
                                </Pie>
                            )}
                            <defs>
                                <linearGradient id="colorGradient" x1="0" y1="0" x2="1" y2="1">
                                    <stop offset="0%" stopColor="#3b82f6" />
                                    <stop offset="100%" stopColor="#2563eb" />
                                </linearGradient>
                            </defs>
                        </PieChart>
                    </ResponsiveContainer>
                    <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                        <span className="text-5xl font-bold text-slate-100 tracking-tighter">{eaten}</span>
                        <span className="text-xs text-slate-400 font-bold uppercase tracking-widest mt-1">kcal eaten</span>
                        <span className="text-sm text-brand-400 font-medium mt-2">Target: {target}</span>
                    </div>
                </div>
            ) : (
                <div className="flex items-center gap-4 bg-slate-800/50 p-3 rounded-2xl border border-slate-700/50">
                     <div className="w-12 h-12 rounded-full bg-brand-900/30 flex items-center justify-center border-2 border-brand-500/20 shrink-0">
                        <Trophy className="w-6 h-6 text-brand-400" />
                    </div>
                    <div>
                        <h2 className="text-lg font-bold text-white leading-tight">Day Complete!</h2>
                        <p className="text-slate-400 text-xs">Healthy habit tracked.</p>
                    </div>
                </div>
            )}
        </div>

        {/* Meal List or Report Content */}
        <div className={`p-6 pb-24 flex-1 flex flex-col min-h-0 ${dailyLog.isFinished ? 'pt-4' : ''}`}>
            {!dailyLog.isFinished ? (
                <>
                    <div className="flex justify-between items-center mb-4">
                        <h2 className="text-lg font-bold text-slate-200">Today's Meals</h2>
                        <button 
                            onClick={handleFinishDayClick} 
                            className="text-xs font-bold text-brand-300 bg-brand-900/40 px-4 py-2 rounded-full border border-brand-500/30 hover:bg-brand-900/60 transition-colors"
                        >
                            Finish Day Early
                        </button>
                    </div>

                    {dailyLog.meals.length === 0 ? (
                        <div className="text-center py-10 bg-slate-900 rounded-3xl border-2 border-dashed border-slate-800">
                            <Utensils className="w-10 h-10 text-slate-700 mx-auto mb-3"/>
                            <p className="text-slate-500">No meals logged yet.</p>
                            <p className="text-slate-600 text-sm">Snap a picture to get started!</p>
                        </div>
                    ) : (
                        <div className="space-y-4">
                            {dailyLog.meals.map((meal) => (
                                <div key={meal.id} className="bg-slate-900 p-3 rounded-2xl shadow-sm border border-slate-800 flex items-center gap-4">
                                    {meal.imageUrl ? (
                                        <img src={meal.imageUrl} alt={meal.name} className="w-16 h-16 rounded-xl object-cover bg-slate-800" />
                                    ) : (
                                        <div className="w-16 h-16 rounded-xl bg-slate-800 flex items-center justify-center">
                                            <Utensils className="text-slate-600"/>
                                        </div>
                                    )}
                                    <div className="flex-1">
                                        <h3 className="font-bold text-slate-200">{meal.name}</h3>
                                        <p className="text-xs text-slate-500">{new Date(meal.timestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</p>
                                    </div>
                                    <div className="text-right">
                                        <span className="block font-bold text-brand-400">{meal.calories}</span>
                                        <span className="text-xs text-slate-500">kcal</span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </>
            ) : (
                <div className="flex-1 flex flex-col min-h-0 animate-slide-up">
                    <div className="flex p-1 bg-slate-900 rounded-xl mb-3 border border-slate-800 shrink-0">
                        {(['day', 'week', 'month'] as const).map(tab => (
                            <button
                                key={tab}
                                onClick={() => setReportTab(tab)}
                                className={`flex-1 py-1.5 text-xs font-bold rounded-lg capitalize transition-all ${
                                    reportTab === tab 
                                    ? 'bg-slate-800 text-white shadow-sm' 
                                    : 'text-slate-500 hover:text-slate-300'
                                }`}
                            >
                                {tab}
                            </button>
                        ))}
                    </div>
                    
                    <div className="bg-slate-900 rounded-3xl p-4 border border-slate-800 shadow-xl flex-1 min-h-0 overflow-hidden">
                        {renderReportContent()}
                    </div>
                </div>
            )}
        </div>
      </div>

      {/* Floating Action Button - Absolute Positioned */}
      {!dailyLog.isFinished && (
          <div className="absolute bottom-6 right-6 z-20 pb-safe">
            <button 
                onClick={onAddMeal}
                className="w-16 h-16 bg-brand-gradient rounded-full shadow-lg shadow-brand-600/40 flex items-center justify-center text-white active:scale-95 transition-all hover:shadow-brand-600/60"
            >
                <Plus className="w-8 h-8" />
            </button>
          </div>
      )}
    </div>
  );
};