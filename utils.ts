import { ActivityLevel, Gender, Goal, UserProfile, DailyLog } from "./types";

export const calculateBMR = (weight: number, height: number, age: number, gender: Gender): number => {
  // Mifflin-St Jeor Equation
  if (gender === Gender.MALE) {
    return (10 * weight) + (6.25 * height) - (5 * age) + 5;
  } else {
    return (10 * weight) + (6.25 * height) - (5 * age) - 161;
  }
};

export const calculateTDEE = (bmr: number, activity: ActivityLevel): number => {
  const multipliers: Record<ActivityLevel, number> = {
    [ActivityLevel.SEDENTARY]: 1.2,
    [ActivityLevel.LIGHT]: 1.375,
    [ActivityLevel.MODERATE]: 1.55,
    [ActivityLevel.ACTIVE]: 1.725,
    [ActivityLevel.VERY_ACTIVE]: 1.9,
  };
  return Math.round(bmr * multipliers[activity]);
};

export const calculateTargetCalories = (tdee: number, goal: Goal): number => {
  switch (goal) {
    case Goal.LOSE:
      return Math.max(1200, tdee - 500); // Deficit of 500, floor at 1200
    case Goal.GAIN:
      return tdee + 500; // Surplus of 500
    case Goal.MAINTAIN:
    default:
      return tdee;
  }
};

export const getTodayString = (): string => {
  return new Date().toISOString().split('T')[0];
};

export const resizeImage = (base64Str: string, maxWidth = 800): Promise<string> => {
  return new Promise((resolve) => {
    const img = new Image();
    img.src = base64Str;
    img.onload = () => {
      const canvas = document.createElement('canvas');
      const ratio = maxWidth / img.width;
      if (img.width <= maxWidth) {
        resolve(base64Str);
        return;
      }
      canvas.width = maxWidth;
      canvas.height = img.height * ratio;
      const ctx = canvas.getContext('2d');
      ctx?.drawImage(img, 0, 0, canvas.width, canvas.height);
      resolve(canvas.toDataURL('image/jpeg', 0.8));
    };
  });
};

// --- New Utilities for Caching and Gamification ---

// Simple string hash for caching key
export const simpleHash = (str: string): string => {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = (hash << 5) - hash + char;
    hash = hash & hash; // Convert to 32bit integer
  }
  return Math.abs(hash).toString(16);
};

export const isDaySuccessful = (log: DailyLog | undefined, user: UserProfile): boolean => {
  if (!log || !log.isFinished) return false;
  
  const tolerance = 100; // 100 kcal buffer
  const diff = log.totalCalories - user.targetCalories;

  if (user.goal === Goal.LOSE) {
    // Success if we are NOT significantly over target
    // total <= target + tolerance
    return diff <= tolerance; 
  } else if (user.goal === Goal.GAIN) {
    // Success if we are NOT significantly under target
    // total >= target - tolerance
    return diff >= -tolerance;
  } else {
    // Maintain: must be close (+/- 200)
    return Math.abs(diff) <= 200;
  }
};

export const calculateStreak = (logs: Record<string, DailyLog>, user: UserProfile): number => {
  const today = getTodayString();
  let streak = 0;
  
  // If today is finished AND successful, count it
  if (isDaySuccessful(logs[today], user)) {
    streak++;
  } else if (logs[today]?.isFinished) {
      // If today is finished but FAILED, streak is broken immediately
      return 0;
  }

  // Check past days
  const date = new Date();
  // Start checking from yesterday
  date.setDate(date.getDate() - 1);
  
  while (true) {
    const dateStr = date.toISOString().split('T')[0];
    const log = logs[dateStr];
    
    // Check if day exists
    if (!log) {
        // If log missing, streak broken
        break;
    }

    if (isDaySuccessful(log, user)) {
      streak++;
      date.setDate(date.getDate() - 1); // Go back one more day
    } else {
      break; // Streak broken
    }
  }
  
  return streak;
};

export const getWeeklyStats = (logs: Record<string, DailyLog>) => {
  const stats = [];
  const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const dateStr = d.toISOString().split('T')[0];
    const log = logs[dateStr];
    
    stats.push({
      day: days[d.getDay()],
      date: dateStr,
      calories: log ? log.totalCalories : 0,
      isFinished: log ? log.isFinished : false
    });
  }
  return stats;
};

export const getMonthlyStats = (logs: Record<string, DailyLog>) => {
  const today = new Date();
  const currentMonth = today.getMonth();
  const currentYear = today.getFullYear();
  
  let daysTracked = 0;
  let totalCalories = 0;
  
  Object.values(logs).forEach(log => {
    const logDate = new Date(log.date);
    if (logDate.getMonth() === currentMonth && logDate.getFullYear() === currentYear && log.isFinished) {
      daysTracked++;
      totalCalories += log.totalCalories;
    }
  });
  
  return {
    monthName: today.toLocaleString('default', { month: 'long' }),
    daysTracked,
    averageCalories: daysTracked > 0 ? Math.round(totalCalories / daysTracked) : 0
  };
};