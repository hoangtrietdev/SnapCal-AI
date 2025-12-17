export enum Gender {
  MALE = 'Male',
  FEMALE = 'Female'
}

export enum Goal {
  LOSE = 'Lose Weight',
  MAINTAIN = 'Maintain',
  GAIN = 'Gain Weight'
}

export enum ActivityLevel {
  SEDENTARY = 'Sedentary (Office job)',
  LIGHT = 'Light Exercise (1-2 days/week)',
  MODERATE = 'Moderate Exercise (3-5 days/week)',
  ACTIVE = 'Active (Daily exercise)',
  VERY_ACTIVE = 'Very Active (Physical job + training)'
}

export interface UserProfile {
  name: string;
  age: number;
  gender: Gender;
  height: number; // cm
  weight: number; // kg
  targetWeight: number; // kg
  activityLevel: ActivityLevel;
  goal: Goal;
  targetCalories: number;
  hasOnboarded: boolean;
}

export interface Meal {
  id: string;
  timestamp: number;
  name: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  imageUrl?: string;
}

export interface DailyLog {
  date: string; // YYYY-MM-DD
  meals: Meal[];
  isFinished: boolean;
  totalCalories: number;
}

export interface AnalysisResult {
  foodName: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  confidence: number;
}