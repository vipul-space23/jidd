import { getItem, setItem, STORAGE_KEYS } from '@/lib/storage';

export interface ReminderSettings {
  breakfast: boolean;
  lunch: boolean;
  dinner: boolean;
  workout: boolean;
  water: boolean;
  weighIn: boolean;
}

export const DEFAULT_REMINDERS: ReminderSettings = {
  breakfast: true,
  lunch: true,
  dinner: true,
  workout: true,
  water: false,
  weighIn: true,
};

export const REMINDER_META: {
  key: keyof ReminderSettings;
  title: string;
  subtitle: string;
  hour: number;
  minute: number;
}[] = [
  {
    key: 'breakfast',
    title: 'Breakfast',
    subtitle: '8:30 AM — Time for a protein-rich breakfast',
    hour: 8,
    minute: 30,
  },
  {
    key: 'lunch',
    title: 'Lunch',
    subtitle: '1:00 PM — 2 chapati, dal, 100g paneer / protein',
    hour: 13,
    minute: 0,
  },
  {
    key: 'dinner',
    title: 'Dinner',
    subtitle: '8:00 PM — Light dinner & sabzi',
    hour: 20,
    minute: 0,
  },
  {
    key: 'workout',
    title: 'Workout',
    subtitle: '6:00 PM — Time to train. Stay consistent!',
    hour: 18,
    minute: 0,
  },
  {
    key: 'water',
    title: 'Water',
    subtitle: '11:00 AM — Drink a glass of water',
    hour: 11,
    minute: 0,
  },
  {
    key: 'weighIn',
    title: 'Weekly Weigh-In',
    subtitle: 'Sunday 8:00 AM — Log your morning weight',
    hour: 8,
    minute: 0,
  },
];

export async function loadReminders(): Promise<ReminderSettings> {
  const saved = await getItem<ReminderSettings>(STORAGE_KEYS.REMINDERS);
  return { ...DEFAULT_REMINDERS, ...(saved ?? {}) };
}

export async function saveReminders(settings: ReminderSettings): Promise<void> {
  await setItem(STORAGE_KEYS.REMINDERS, settings);
}
