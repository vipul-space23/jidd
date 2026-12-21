import type { LoggedFoodEntry } from '../types/food';

export const WATER_TARGET_GLASSES = 8;

type MainMeal = 'breakfast' | 'lunch' | 'dinner';

export type CoachStep =
  | { kind: 'plan_meals' }
  | { kind: 'log_meal'; meal: MainMeal }
  | { kind: 'workout' }
  | { kind: 'water' }
  | { kind: 'on_track' }
  | { kind: 'all_done' };

export interface CoachInput {
  /** Local hour, 0-23. */
  hour: number;
  entries: LoggedFoodEntry[];
  glasses: number;
  /** False on rest days. */
  workoutPlanned: boolean;
  workoutDone: boolean;
}

/** Each main meal is only suggested during its own hours, so a skipped meal never blocks the day. */
const MEAL_WINDOWS: { meal: MainMeal; from: number; to: number }[] = [
  { meal: 'breakfast', from: 8, to: 11 },
  { meal: 'lunch', from: 13, to: 16 },
  { meal: 'dinner', from: 19, to: 24 },
];

const WORKOUT_FROM_HOUR = 12;
const WATER_START_HOUR = 8;
const WATER_END_HOUR = 22;

/** Glasses that should be finished by this hour when drinking evenly from 8 AM to 10 PM. */
export function expectedGlasses(hour: number): number {
  const share = (hour - WATER_START_HOUR) / (WATER_END_HOUR - WATER_START_HOUR);
  return Math.floor(Math.min(1, Math.max(0, share)) * WATER_TARGET_GLASSES);
}

/** Picks the single most useful thing to do right now. */
export function getNextStep(input: CoachInput): CoachStep {
  const { hour, entries, glasses, workoutPlanned, workoutDone } = input;
  if (entries.length === 0) return { kind: 'plan_meals' };

  const isEaten = (meal: MainMeal) => entries.some((e) => e.meal === meal && e.eaten === true);
  const due = MEAL_WINDOWS.find((w) => hour >= w.from && hour < w.to);
  if (due && !isEaten(due.meal)) return { kind: 'log_meal', meal: due.meal };

  const workoutPending = workoutPlanned && !workoutDone;
  if (workoutPending && hour >= WORKOUT_FROM_HOUR) return { kind: 'workout' };

  if (glasses < expectedGlasses(hour)) return { kind: 'water' };

  const allDone =
    !workoutPending &&
    glasses >= WATER_TARGET_GLASSES &&
    MEAL_WINDOWS.every((w) => isEaten(w.meal));
  return { kind: allDone ? 'all_done' : 'on_track' };
}
