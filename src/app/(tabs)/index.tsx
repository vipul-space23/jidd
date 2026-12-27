import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { AppState, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { UserAvatar } from '@/components/AvatarPicker';
import { CardioCard } from '@/components/CardioCard';
import { DrinkWaterCard } from '@/components/DrinkWaterCard';
import { GlassCard } from '@/components/GlassCard';
import { MacroBar } from '@/components/MacroBar';
import { SuggestionBox } from '@/components/SuggestionBox';
import { AnimatedBar, CountUp, PressableScale, Reveal } from '@/components/motion';
import { en } from '@/i18n/en';
import { getItem, setItem, STORAGE_KEYS } from '@/lib/storage';
import { calculateTargets } from '@/logic/calculator';
import { getNextStep } from '@/logic/coach';
import { comboToLoggedEntries, generateDayCombo } from '@/logic/mealGenerator';
import {
  calculateStreak,
  createInitialPlan90,
  getJourneyDay,
  getTodayIso,
  type Plan90State,
} from '@/logic/plan90';
import { getDailyQuote } from '@/logic/quotes';
import { createDefaultWeeklyPlan, getTodayDayKey, MUSCLE_GROUPS } from '@/logic/workout';
import { useAccent } from '@/theme/AccentContext';
import { Theme } from '@/theme/theme';
import type { FoodLogsByDate, LoggedFoodEntry } from '@/types/food';
import type { UserProfile } from '@/types/profile';
import type { DayKey, DayPlan, WeeklyWorkoutPlan, WorkoutLogsByDate } from '@/types/workout';

const TOTAL_DAYS = 90;
const MAX_GLASSES = 20;

type WaterLogsByDate = Record<string, number>;

interface HomeData {
  profile: UserProfile | null;
  /** The day and hour this data was loaded for. */
  today: string;
  hour: number;
  dayKey: DayKey;
  entries: LoggedFoodEntry[];
  glasses: number;
  dayPlan: DayPlan;
  workoutDone: boolean;
  plan90: Plan90State;
}

interface CoachCard {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  note: string;
  button?: string;
  onPress?: () => void;
}

async function loadHome(): Promise<HomeData> {
  const today = getTodayIso();
  const hour = new Date().getHours();
  const dayKey = getTodayDayKey();
  const [profile, foodLogs, waterLogs, weekPlan, workoutLogs, savedPlan90] = await Promise.all([
    getItem<UserProfile>(STORAGE_KEYS.PROFILE),
    getItem<FoodLogsByDate>(STORAGE_KEYS.FOOD_LOGS),
    getItem<WaterLogsByDate>(STORAGE_KEYS.WATER_LOGS),
    getItem<WeeklyWorkoutPlan>(STORAGE_KEYS.WORKOUT_PLAN),
    getItem<WorkoutLogsByDate>(STORAGE_KEYS.WORKOUT_LOGS),
    getItem<Plan90State>(STORAGE_KEYS.PLAN_90_DAYS),
  ]);

  const plan90 = savedPlan90 ?? createInitialPlan90();
  // Save the start date, or every day would be day 1.
  if (profile && !savedPlan90) await setItem(STORAGE_KEYS.PLAN_90_DAYS, plan90);

  return {
    profile,
    today,
    hour,
    dayKey,
    entries: foodLogs?.[today] ?? [],
    glasses: waterLogs?.[today] ?? 0,
    dayPlan: (weekPlan ?? createDefaultWeeklyPlan())[dayKey],
    workoutDone: (workoutLogs?.[today]?.length ?? 0) > 0 || plan90.completedDates.includes(today),
    plan90,
  };
}

function getGreeting(hour: number): string {
  if (hour >= 4 && hour < 12) return en.dashboard.goodMorning;
  if (hour >= 12 && hour < 17) return en.dashboard.goodAfternoon;
  return en.dashboard.goodEvening;
}

export default function HomeScreen() {
  const { accent, accentSoft, setGenderTheme } = useAccent();
  const [data, setData] = useState<HomeData | null>(null);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      const refresh = () => {
        void loadHome().then((next) => {
          if (!active) return;
          setData(next);
          if (next.profile) setGenderTheme(next.profile.gender);
        });
      };
      refresh();
      // Coming back to the app later can mean a new hour or a new day.
      const sub = AppState.addEventListener('change', (state) => {
        if (state === 'active') refresh();
      });
      return () => {
        active = false;
        sub.remove();
      };
    }, [setGenderTheme])
  );

  if (!data) {
    return (
      <View style={styles.centerEmpty}>
        <Text style={styles.emptyText}>{en.common.loading}</Text>
      </View>
    );
  }

  const { profile, today, hour, dayKey, entries, glasses, dayPlan, workoutDone, plan90 } = data;

  if (!profile) {
    return (
      <View style={styles.centerEmpty}>
        <Text style={styles.emptyText}>{en.dashboard.noProfile}</Text>
        <PressableScale
          style={[styles.button, { backgroundColor: accent }]}
          onPress={() => router.push('/onboarding')}>
          <Text style={styles.buttonText}>{en.dashboard.startOnboarding}</Text>
        </PressableScale>
      </View>
    );
  }

  const targets = calculateTargets(profile);
  const eaten = entries.filter((e) => e.eaten === true);
  const calories = Math.round(eaten.reduce((sum, e) => sum + e.calories, 0));
  const protein = Math.round(eaten.reduce((sum, e) => sum + e.protein, 0));
  const kcalLeft = targets.targetCalories - calories;

  const workoutPlanned = dayPlan.exerciseIds.length > 0;
  const workoutName =
    MUSCLE_GROUPS.filter((m) => dayPlan.groups.includes(m.key))
      .map((m) => m.label)
      .join(' & ') || en.tabs.workout;

  const journeyDay = getJourneyDay(plan90.startDate, today);
  const daysDone = plan90.completedDates.length;
  const streak = calculateStreak(plan90.completedDates);
  const quote = getDailyQuote(today);

  const changeWater = async (delta: number) => {
    const next = Math.max(0, Math.min(MAX_GLASSES, glasses + delta));
    setData({ ...data, glasses: next });
    const all = (await getItem<WaterLogsByDate>(STORAGE_KEYS.WATER_LOGS)) ?? {};
    await setItem(STORAGE_KEYS.WATER_LOGS, { ...all, [today]: next });
  };

  const generateMeals = async () => {
    const all = (await getItem<FoodLogsByDate>(STORAGE_KEYS.FOOD_LOGS)) ?? {};
    // Never replace food that is already there, for example after a double tap.
    if (!all[today]?.length) {
      const meals = comboToLoggedEntries(generateDayCombo(targets, 0));
      await setItem(STORAGE_KEYS.FOOD_LOGS, { ...all, [today]: meals });
    }
    router.navigate('/food');
  };

  const openWorkoutLog = () => router.push(`/workout-log?day=${dayKey}`);

  const step = getNextStep({ hour, entries, glasses, workoutPlanned, workoutDone });

  const getCoachCard = (): CoachCard => {
    switch (step.kind) {
      case 'plan_meals':
        return {
          icon: 'restaurant',
          title: en.coach.planMealsTitle,
          note: en.coach.planMealsNote,
          button: en.coach.planMealsButton,
          onPress: () => void generateMeals(),
        };
      case 'log_meal':
        return {
          icon: 'checkbox',
          title: en.coach.logMealTitle(en.food.meals[step.meal].toLowerCase()),
          note: en.coach.logMealNote,
          button: en.coach.logMealButton,
          onPress: () => router.navigate(`/food?meal=${step.meal}`),
        };
      case 'workout':
        return {
          icon: 'barbell',
          title: en.coach.workoutTitle(workoutName),
          note: en.coach.workoutNote,
          button: en.dashboard.startWorkout,
          onPress: openWorkoutLog,
        };
      case 'water':
        return {
          icon: 'water',
          title: en.coach.waterTitle,
          note: en.coach.waterNote,
          button: en.coach.waterButton,
          onPress: () => void changeWater(1),
        };
      case 'on_track':
        return { icon: 'thumbs-up', title: en.coach.onTrackTitle, note: en.coach.onTrackNote };
      case 'all_done':
        return { icon: 'trophy', title: en.coach.allDoneTitle, note: en.coach.allDoneNote };
    }
  };
  const coach = getCoachCard();

  return (
    <SafeAreaView style={styles.scroll} edges={['top']}>
      <ScrollView style={styles.scroll} contentContainerStyle={styles.container}>
        <Reveal style={styles.header}>
          <UserAvatar id={profile.avatarId} size={48} borderColor={accent} />
          <View style={styles.flex}>
            <Text style={styles.greeting}>
              {getGreeting(hour)}, {profile.name} 👋
            </Text>
            <Text style={styles.secondary}>
              {journeyDay > TOTAL_DAYS
                ? en.dashboard.journeyComplete
                : en.dashboard.journeyDay(journeyDay)}
            </Text>
          </View>
        </Reveal>

        <Reveal index={1}>
          <GlassCard style={[styles.card, { borderColor: accent }]}>
            <View style={styles.row}>
              <View style={[styles.iconBox, { backgroundColor: accentSoft }]}>
                <Ionicons name={coach.icon} size={22} color={accent} />
              </View>
              <View style={styles.flex}>
                {coach.button ? (
                  <Text style={[styles.eyebrow, { color: accent }]}>{en.coach.label}</Text>
                ) : null}
                <Text style={styles.heading}>{coach.title}</Text>
                <Text style={styles.secondary}>{coach.note}</Text>
              </View>
            </View>
            {coach.button ? (
              <PressableScale
                style={[styles.button, { backgroundColor: accent }]}
                onPress={coach.onPress}>
                <Text style={styles.buttonText}>{coach.button}</Text>
              </PressableScale>
            ) : null}
          </GlassCard>
        </Reveal>

        <Reveal index={2}>
          <PressableScale onPress={() => router.navigate('/food')}>
            <GlassCard style={styles.card}>
              <View style={styles.between}>
                <Text style={styles.cardTitle}>{en.dashboard.nutrition}</Text>
                <Text style={styles.secondary}>
                  {Math.abs(kcalLeft).toLocaleString()}{' '}
                  {kcalLeft >= 0 ? en.dashboard.kcalLeft : en.dashboard.kcalOver}
                </Text>
              </View>
              <View style={styles.bigLine}>
                <CountUp value={calories} style={styles.bigNumber} />
                <Text style={styles.bigSub}>/ {targets.targetCalories.toLocaleString()} kcal</Text>
              </View>
              <AnimatedBar
                percent={Math.min(100, (calories / targets.targetCalories) * 100)}
                color={kcalLeft >= 0 ? accent : Theme.colors.warning}
                height={10}
              />
              <MacroBar
                label={en.dashboard.protein}
                consumed={protein}
                target={targets.proteinG}
                color={Theme.colors.success}
              />
            </GlassCard>
          </PressableScale>
        </Reveal>

        <Reveal index={3}>
          <GlassCard style={styles.card}>
            <View style={styles.between}>
              <Text style={styles.cardTitle}>{en.dashboard.todaysWorkout}</Text>
              {workoutPlanned && workoutDone ? (
                <Text style={styles.done}>✓ {en.dashboard.workoutDone}</Text>
              ) : null}
            </View>
            <View>
              <Text style={styles.heading}>
                {workoutPlanned ? workoutName : en.dashboard.restDay}
              </Text>
              <Text style={styles.secondary}>
                {workoutPlanned
                  ? en.dashboard.exercises(dayPlan.exerciseIds.length)
                  : en.dashboard.restDayNote}
              </Text>
            </View>
            {/* The coach card may already show the start button; do not repeat it. */}
            {workoutPlanned && step.kind !== 'workout' ? (
              <PressableScale
                style={[styles.button, styles.outline, { borderColor: accent }]}
                onPress={openWorkoutLog}>
                <Text style={[styles.buttonText, { color: accent }]}>
                  {workoutDone ? en.dashboard.editLog : en.dashboard.startWorkout}
                </Text>
              </PressableScale>
            ) : null}
          </GlassCard>
        </Reveal>

        <Reveal index={4}>
          <CardioCard />
        </Reveal>

        <Reveal index={5}>
          <DrinkWaterCard glasses={glasses} onChange={(delta) => void changeWater(delta)} />
        </Reveal>

        <Reveal index={5}>
          <PressableScale onPress={() => router.navigate('/plan')}>
            <GlassCard style={styles.card}>
              <View style={styles.between}>
                <Text style={styles.cardTitle}>{en.dashboard.planProgress}</Text>
                {streak > 0 ? (
                  <Text style={[styles.streak, { color: accent }]}>
                    {en.dashboard.streak(streak)}
                  </Text>
                ) : null}
              </View>
              <View style={styles.bigLine}>
                <CountUp value={daysDone} style={styles.bigNumber} />
                <Text style={styles.bigSub}>
                  / {TOTAL_DAYS} {en.dashboard.daysDone}
                </Text>
              </View>
              <AnimatedBar percent={Math.min(100, (daysDone / TOTAL_DAYS) * 100)} color={accent} />
              <Text style={styles.secondary}>{en.dashboard.keepGoing}</Text>
            </GlassCard>
          </PressableScale>
        </Reveal>

        <Reveal index={6}>
          <SuggestionBox userName={profile.name} />
        </Reveal>

        {profile.goal === 'muscle_gain' ? (
          <Reveal index={7}>
            <GlassCard style={[styles.noteCard, { borderColor: accent }]}>
              <View style={styles.noteHeader}>
                <View style={[styles.noteBadge, { backgroundColor: accentSoft }]}>
                  <Text style={[styles.noteBadgeText, { color: accent }]}>DISCIPLINE NOTE</Text>
                </View>
              </View>
              <Text style={styles.noteTitle}>Read This Before You Quit</Text>
              <Text style={styles.noteBody}>
                If you are just passing time, close this app right now. If you don&apos;t put in the work, nothing changes — you will stay in the exact same place.
              </Text>
              <Text style={styles.noteBody}>
                Week 1, Week 2, Week 3 — without a system, everyone quits. Habits are built slowly, one day at a time. Logging your food and workouts removes friction and saves your mental energy.
              </Text>
              <Text style={[styles.noteHighlight, { color: accent }]}>
                It is never just laziness — it is a lack of system. An athletic calisthenics physique only comes from discipline. Otherwise, don&apos;t bother.
              </Text>
            </GlassCard>
          </Reveal>
        ) : null}

        <Text style={styles.quote}>
          {quote.quote} — {quote.author}
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  scroll: {
    flex: 1,
    backgroundColor: Theme.colors.background,
  },
  container: {
    padding: Theme.spacing.md,
    gap: Theme.spacing.md,
    paddingBottom: Theme.spacing.xl,
  },
  flex: {
    flex: 1,
  },
  centerEmpty: {
    flex: 1,
    backgroundColor: Theme.colors.background,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Theme.spacing.lg,
    gap: Theme.spacing.md,
  },
  emptyText: {
    color: Theme.colors.textSecondary,
    fontSize: Theme.fontSize.md,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Theme.spacing.md,
    paddingVertical: Theme.spacing.xs,
  },
  greeting: {
    fontSize: Theme.fontSize.lg,
    fontWeight: '800',
    color: Theme.colors.text,
  },
  secondary: {
    fontSize: Theme.fontSize.sm,
    color: Theme.colors.textSecondary,
  },
  card: {
    gap: Theme.spacing.md,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Theme.spacing.md,
  },
  between: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Theme.spacing.sm,
  },
  iconBox: {
    width: 46,
    height: 46,
    borderRadius: Theme.radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  eyebrow: {
    fontSize: Theme.fontSize.xs,
    fontWeight: '800',
  },
  heading: {
    fontSize: Theme.fontSize.lg,
    fontWeight: '800',
    color: Theme.colors.text,
  },
  button: {
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Theme.spacing.lg,
    borderRadius: Theme.radius.md,
  },
  outline: {
    borderWidth: 1,
  },
  buttonText: {
    fontSize: Theme.fontSize.md,
    fontWeight: '800',
    color: Theme.colors.text,
  },
  cardTitle: {
    fontSize: Theme.fontSize.md,
    fontWeight: '800',
    color: Theme.colors.text,
  },
  bigLine: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 6,
  },
  bigNumber: {
    fontSize: Theme.fontSize.hero,
    fontWeight: '900',
    color: Theme.colors.text,
  },
  bigSub: {
    fontSize: Theme.fontSize.md,
    fontWeight: '600',
    color: Theme.colors.textSecondary,
  },
  done: {
    fontSize: Theme.fontSize.sm,
    fontWeight: '700',
    color: Theme.colors.success,
  },
  streak: {
    fontSize: Theme.fontSize.sm,
    fontWeight: '800',
  },
  quote: {
    fontSize: Theme.fontSize.xs,
    lineHeight: 18,
    color: Theme.colors.textSecondary,
    textAlign: 'center',
    paddingHorizontal: Theme.spacing.md,
  },
  noteCard: {
    gap: Theme.spacing.xs,
    backgroundColor: 'rgba(14, 14, 20, 0.96)',
  },
  noteHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  noteBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Theme.radius.full,
  },
  noteBadgeText: {
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 0.9,
  },
  noteTitle: {
    fontSize: Theme.fontSize.md,
    fontWeight: '900',
    color: Theme.colors.text,
    marginTop: 2,
  },
  noteBody: {
    fontSize: Theme.fontSize.xs,
    color: Theme.colors.textSecondary,
    lineHeight: 19,
  },
  noteHighlight: {
    fontSize: Theme.fontSize.xs,
    fontWeight: '800',
    lineHeight: 19,
    marginTop: 2,
  },
});
