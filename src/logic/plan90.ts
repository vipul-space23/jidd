export interface Plan90State {
  startDate: string; // YYYY-MM-DD
  completedDates: string[]; // YYYY-MM-DD[]
  started?: boolean;
}

/** Today's date on the user's own clock, so the day changes at local midnight. */
export function getTodayIso(): string {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${now.getFullYear()}-${month}-${day}`;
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
    started: false,
  };
}

export function getPhaseInfo(dayIndex: number): {
  week: number;
  phase: 1 | 2 | 3;
} {
  const week = Math.min(13, Math.floor(dayIndex / 7) + 1);
  if (dayIndex < 30) return { week, phase: 1 };
  if (dayIndex < 60) return { week, phase: 2 };
  return { week, phase: 3 };
}

/** 1 on the start date, 2 the day after, and so on. */
export function getJourneyDay(startDate: string, today: string): number {
  const ms = Date.parse(`${today}T00:00:00Z`) - Date.parse(`${startDate}T00:00:00Z`);
  return Math.max(1, Math.round(ms / 86_400_000) + 1);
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
