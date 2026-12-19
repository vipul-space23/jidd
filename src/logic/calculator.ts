import type { ActivityLevel, Gender, Goal, UserProfile } from '../types/profile';

export const ACTIVITY_FACTORS: Record<ActivityLevel, number> = {
  sedentary: 1.2,
  light: 1.375,
  moderate: 1.55,
  active: 1.725,
};

export const GOAL_MULTIPLIERS: Record<Goal, number> = {
  fat_loss: 0.82, // -18% (within -15% to -20%)
  maintain: 1.0,
  muscle_gain: 1.1, // +10%
};

export const SAFETY_FLOOR_KCAL: Record<Gender, number> = {
  male: 1500,
  female: 1200,
};

export interface NutritionTargets {
  leanMassKg: number;
  bmr: number;
  tdee: number;
  targetCalories: number;
  proteinG: number;
  fatG: number;
  carbsG: number;
  safetyFloorApplied: boolean;
  formulaUsed: 'katch_mcardle' | 'mifflin_st_jeor';
}

/**
 * Computes lean body mass in kg.
 * If body fat % is skipped, uses standard reference estimates (20% male, 28% female)
 * so protein targets can still be anchored to estimated lean mass.
 */
export function calculateLeanMassKg(
  weightKg: number,
  bodyFatPercent: number | null,
  gender: Gender
): number {
  const bf = bodyFatPercent !== null ? bodyFatPercent : gender === 'male' ? 20 : 28;
  const clampedBf = Math.max(4, Math.min(60, bf));
  return Number((weightKg * (1 - clampedBf / 100)).toFixed(1));
}

/**
 * Calculates daily BMR using Katch-McArdle when body fat is provided,
 * or Mifflin-St Jeor when body fat is skipped.
 */
export function calculateBmr(profile: Pick<
  UserProfile,
  'gender' | 'age' | 'heightCm' | 'weightKg' | 'bodyFatPercent'
>): { bmr: number; formulaUsed: 'katch_mcardle' | 'mifflin_st_jeor' } {
  if (profile.bodyFatPercent !== null) {
    const leanMass = calculateLeanMassKg(
      profile.weightKg,
      profile.bodyFatPercent,
      profile.gender
    );
    const bmr = 370 + 21.6 * leanMass;
    return { bmr: Math.round(bmr), formulaUsed: 'katch_mcardle' };
  }

  const base =
    10 * profile.weightKg + 6.25 * profile.heightCm - 5 * profile.age;
  const bmr = profile.gender === 'male' ? base + 5 : base - 161;
  return { bmr: Math.round(bmr), formulaUsed: 'mifflin_st_jeor' };
}

/**
 * Computes full daily calorie and macro targets for a user profile.
 */
export function calculateTargets(profile: Pick<
  UserProfile,
  'gender' | 'age' | 'heightCm' | 'weightKg' | 'goal' | 'activityLevel' | 'bodyFatPercent'
>): NutritionTargets {
  const leanMassKg = calculateLeanMassKg(
    profile.weightKg,
    profile.bodyFatPercent,
    profile.gender
  );
  const { bmr, formulaUsed } = calculateBmr(profile);
  const tdee = Math.round(bmr * ACTIVITY_FACTORS[profile.activityLevel]);
  const rawCalories = Math.round(tdee * GOAL_MULTIPLIERS[profile.goal]);

  const floor = SAFETY_FLOOR_KCAL[profile.gender];
  const safetyFloorApplied = rawCalories < floor;
  const targetCalories = Math.max(floor, rawCalories);

  // Protein: 2.0 g/kg lean mass (midpoint of 1.8 - 2.2 g/kg)
  const proteinG = Math.round(leanMassKg * 2.0);
  // Fat: 25% of target calories (9 kcal/g)
  const fatG = Math.round((targetCalories * 0.25) / 9);
  // Carbs: remaining calories (4 kcal/g)
  const remainingKcal = targetCalories - proteinG * 4 - fatG * 9;
  const carbsG = Math.max(0, Math.round(remainingKcal / 4));

  return {
    leanMassKg,
    bmr,
    tdee,
    targetCalories,
    proteinG,
    fatG,
    carbsG,
    safetyFloorApplied,
    formulaUsed,
  };
}

/**
 * Recommends a daily step goal based on the user's fitness goal and activity level.
 */
export function getRecommendedSteps(
  goal: Goal,
  activityLevel: ActivityLevel
): { steps: number; approxKm: number; note: string } {
  let steps = 8000;
  let note = 'Great daily baseline to stay healthy and lean.';

  if (goal === 'fat_loss') {
    steps = activityLevel === 'sedentary' ? 10000 : 12000;
    note = 'Boosts daily calorie burn without exhausting your recovery.';
  } else if (goal === 'muscle_gain') {
    steps = activityLevel === 'sedentary' ? 7000 : 6500;
    note = 'Keeps digestion and heart health strong while saving energy for lifts.';
  } else {
    steps = activityLevel === 'sedentary' ? 8000 : 9000;
    note = 'Ideal for maintaining your weight and energy levels.';
  }

  // Average stride length ~0.76m
  const approxKm = Number(((steps * 0.76) / 1000).toFixed(1));
  return { steps, approxKm, note };
}
