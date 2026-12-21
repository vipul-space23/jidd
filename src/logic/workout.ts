import exercisesRaw from '@/data/exercises.json';
import warmupsRaw from '@/data/warmups.json';
import type { ExperienceLevel } from '@/types/profile';
import type { DayKey, Exercise, MuscleGroup, WarmupMove, WeeklyWorkoutPlan } from '@/types/workout';

export const EXERCISES = exercisesRaw as Exercise[];

/** In the order to do them: light cardio, then joints, then full-body moves. */
export const WARMUPS = warmupsRaw as WarmupMove[];

export const DAYS: { key: DayKey; label: string }[] = [
  { key: 'mon', label: 'Mon' },
  { key: 'tue', label: 'Tue' },
  { key: 'wed', label: 'Wed' },
  { key: 'thu', label: 'Thu' },
  { key: 'fri', label: 'Fri' },
  { key: 'sat', label: 'Sat' },
  { key: 'sun', label: 'Sun' },
];

export const MUSCLE_GROUPS: { key: MuscleGroup; label: string }[] = [
  { key: 'chest', label: 'Chest' },
  { key: 'back', label: 'Back' },
  { key: 'shoulders', label: 'Shoulders' },
  { key: 'biceps', label: 'Biceps' },
  { key: 'triceps', label: 'Triceps' },
  { key: 'legs', label: 'Legs' },
  { key: 'core', label: 'Core' },
];

export function getSetsReps(level: ExperienceLevel): { sets: number; reps: string } {
  if (level === 'beginner') return { sets: 3, reps: '10-12' };
  if (level === 'intermediate') return { sets: 4, reps: '8-12' };
  return { sets: 4, reps: '6-10' };
}

export function roundToNearest2_5(kg: number): number {
  return Math.round(kg / 2.5) * 2.5;
}

export function getStartingWeightLabel(
  exercise: Exercise,
  bodyweightKg: number,
  level: ExperienceLevel
): string {
  const ratio = exercise.ratios[level];
  if (ratio <= 0) return 'Bodyweight';
  const raw = bodyweightKg * ratio;
  const rounded = Math.max(2.5, roundToNearest2_5(raw));
  return `${rounded} kg`;
}

export function getExerciseImageSearchUrl(exerciseName: string): string {
  const q = encodeURIComponent(`${exerciseName} exercise form`);
  return `https://www.google.com/search?tbm=isch&q=${q}`;
}

export function createDefaultWeeklyPlan(): WeeklyWorkoutPlan {
  const pick = (groups: MuscleGroup[]) =>
    EXERCISES.filter((e) => groups.includes(e.group))
      .slice(0, 6)
      .map((e) => e.id);

  return {
    mon: { groups: ['chest', 'triceps'], exerciseIds: pick(['chest', 'triceps']) },
    tue: { groups: ['back', 'biceps'], exerciseIds: pick(['back', 'biceps']) },
    wed: { groups: ['legs'], exerciseIds: pick(['legs']) },
    thu: { groups: ['shoulders', 'core'], exerciseIds: pick(['shoulders', 'core']) },
    fri: { groups: ['chest', 'triceps'], exerciseIds: pick(['chest', 'triceps']) },
    sat: { groups: ['back', 'biceps'], exerciseIds: pick(['back', 'biceps']) },
    sun: { groups: [], exerciseIds: [] },
  };
}

export function getTodayDayKey(): DayKey {
  const map: DayKey[] = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
  return map[new Date().getDay()];
}
