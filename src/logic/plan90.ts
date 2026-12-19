export interface Plan90State {
  startDate: string; // YYYY-MM-DD
  completedDates: string[]; // YYYY-MM-DD[]
}

export function getTodayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

export function addDays(isoDate: string, days: number): string {
  // Stay in UTC: local midnight is still "yesterday" in UTC for zones like India.
  const d = new Date(`${isoDate}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export function createInitialPlan90(): Plan90State {
  return {
    startDate: getTodayIso(),
    completedDates: [],
  };
}

export function getPhaseInfo(dayIndex: number): {
  week: number;
  phase: 1 | 2 | 3;
} {
  const week = Math.min(12, Math.floor(dayIndex / 7) + 1);
  if (dayIndex < 28) return { week, phase: 1 };
  if (dayIndex < 56) return { week, phase: 2 };
  return { week, phase: 3 };
}

export function calculateStreak(completedDates: string[]): number {
  const set = new Set(completedDates);
  const today = getTodayIso();
  let cursor = set.has(today) ? today : addDays(today, -1);
  let streak = 0;

  while (set.has(cursor)) {
    streak += 1;
    cursor = addDays(cursor, -1);
  }
  return streak;
}
