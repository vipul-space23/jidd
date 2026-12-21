export type DayKey = 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat' | 'sun';

export type MuscleGroup =
  | 'chest'
  | 'back'
  | 'shoulders'
  | 'biceps'
  | 'triceps'
  | 'legs'
  | 'core';

export interface Exercise {
  id: string;
  name: string;
  group: MuscleGroup;
  equipment: 'barbell' | 'dumbbell' | 'cable' | 'machine' | 'bodyweight';
  target?: string;
  steps?: string[];
  /** Ratio of user bodyweight for suggested starting weight */
  ratios: {
    beginner: number;
    intermediate: number;
    advanced: number;
  };
}

/** A warm-up move. Kept apart from Exercise because it is never planned or logged. */
export interface WarmupMove {
  id: string;
  name: string;
  equipment: Exercise['equipment'];
  target: string;
  /** How much to do, for example "30 sec". */
  dose: string;
  steps: string[];
}

export interface DayPlan {
  groups: MuscleGroup[];
  exerciseIds: string[];
}

export type WeeklyWorkoutPlan = Record<DayKey, DayPlan>;

export interface WorkoutSetLog {
  reps: string;
  weight: string;
}

export interface ExerciseLog {
  exerciseId: string;
  sets: WorkoutSetLog[];
}

export type WorkoutLogsByDate = Record<string, ExerciseLog[]>;
