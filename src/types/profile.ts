export type Gender = 'male' | 'female';
export type Goal = 'fat_loss' | 'maintain' | 'muscle_gain';
export type ActivityLevel = 'sedentary' | 'light' | 'moderate' | 'active';
export type ExperienceLevel = 'beginner' | 'intermediate' | 'advanced';
export type BodyFatPercent = 8 | 12 | 15 | 20 | 25 | 30 | 35 | 40 | null;

export interface UserProfile {
  name: string;
  avatarId: string;
  gender: Gender;
  age: number;
  heightCm: number;
  weightKg: number;
  goal: Goal;
  activityLevel: ActivityLevel;
  experienceLevel: ExperienceLevel;
  bodyFatPercent: BodyFatPercent;
  acceptedDisclaimer: boolean;
  updatedAt: string;
}

export interface WeightEntry {
  date: string; // YYYY-MM-DD
  weightKg: number;
}
