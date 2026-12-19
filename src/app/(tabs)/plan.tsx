import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Animated, Easing, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { GlassCard, HAS_NATIVE_LIQUID_GLASS } from '@/components/GlassCard';
import { AnimatedBar, Chevron, CountUp, PressableScale, Reveal } from '@/components/motion';
import { en } from '@/i18n/en';
import { getItem, setItem, STORAGE_KEYS } from '@/lib/storage';
import {
  addDays,
  calculateStreak,
  createInitialPlan90,
  getPhaseInfo,
  getTodayIso,
  type Plan90State,
} from '@/logic/plan90';
import { EXERCISES } from '@/logic/workout';
import { useAccent } from '@/theme/AccentContext';
import { Theme } from '@/theme/theme';
import type { FoodLogsByDate } from '@/types/food';
import type { UserProfile } from '@/types/profile';
import type { WorkoutLogsByDate } from '@/types/workout';

const TOTAL_DAYS = 90;
const USE_NATIVE_DRIVER = Platform.OS !== 'web';

function DayCell({
  dayNumber,
  done,
  isToday,
  isSelected,
  accent,
  week,
  onPress,
}: {
  dayNumber: number;
  done: boolean;
  isToday: boolean;
  isSelected: boolean;
  accent: string;
  week: number;
  onPress: () => void;
}) {
  const [flip] = useState(() => new Animated.Value(0));

  const handlePress = () => {
    flip.setValue(0);
    Animated.timing(flip, {
      toValue: 1,
      duration: 320,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: USE_NATIVE_DRIVER,
    }).start();
    onPress();
  };

  const rotateY = flip.interpolate({
    inputRange: [0, 0.5, 1],
    outputRange: ['0deg', '180deg', '360deg'],
  });

  return (
    <Pressable
      onPress={handlePress}
      accessibilityLabel={`Day ${dayNumber}, Week ${week}`}
      style={styles.cellOuter}>
      <Animated.View
        style={[
          styles.cell,
          done && { backgroundColor: Theme.colors.success, borderColor: Theme.colors.success },
          isToday && !done && { borderColor: accent, borderWidth: 2 },
          isSelected && styles.cellSelected,
          { transform: [{ perspective: 600 }, { rotateY }] },
        ]}>
        <Text style={[styles.cellText, done && styles.cellTextDone]}>{dayNumber}</Text>
      </Animated.View>
    </Pressable>
  );
}

export default function PlanScreen() {
  const { accent } = useAccent();
  const [state, setState] = useState<Plan90State>(createInitialPlan90);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [workoutLogs, setWorkoutLogs] = useState<WorkoutLogsByDate>({});
  const [foodLogs, setFoodLogs] = useState<FoodLogsByDate>({});
  const [selectedIso, setSelectedIso] = useState<string>(getTodayIso);
  const [reportOpen, setReportOpen] = useState(false);
  const [cardAnim] = useState(() => new Animated.Value(1));

  useEffect(() => {
    cardAnim.setValue(0);
    Animated.spring(cardAnim, {
      toValue: 1,
      friction: 7,
      tension: 110,
      useNativeDriver: USE_NATIVE_DRIVER,
    }).start();
  }, [cardAnim, selectedIso]);

  const cardRotateX = cardAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['-14deg', '0deg'],
  });
  const cardScale = cardAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.96, 1],
  });

  useFocusEffect(
    useCallback(() => {
      let active = true;
      Promise.all([
        getItem<Plan90State>(STORAGE_KEYS.PLAN_90_DAYS),
        getItem<UserProfile>(STORAGE_KEYS.PROFILE),
        getItem<WorkoutLogsByDate>(STORAGE_KEYS.WORKOUT_LOGS),
        getItem<FoodLogsByDate>(STORAGE_KEYS.FOOD_LOGS),
      ]).then(([saved, savedProfile, wLogs, fLogs]) => {
        if (!active) return;
        if (saved) {
          setState(saved);
        } else {
          const init = createInitialPlan90();
          setState(init);
          setItem(STORAGE_KEYS.PLAN_90_DAYS, init);
        }
        setProfile(savedProfile);
        setWorkoutLogs(wLogs ?? {});
        setFoodLogs(fLogs ?? {});
      });
      return () => {
        active = false;
      };
    }, [])
  );

  const toggleDate = async (isoDate: string) => {
    const exists = state.completedDates.includes(isoDate);
    const nextDates = exists
      ? state.completedDates.filter((d) => d !== isoDate)
      : [...state.completedDates, isoDate];
    const next: Plan90State = { ...state, completedDates: nextDates };
    setState(next);
    await setItem(STORAGE_KEYS.PLAN_90_DAYS, next);
  };

  const today = getTodayIso();
  const streak = calculateStreak(state.completedDates);
  const completedCount = state.completedDates.length;

  const selWorkout = workoutLogs[selectedIso] ?? [];
  const selFoods = (foodLogs[selectedIso] ?? []).filter((f) => f.eaten === true);
  const selFoodKcal = Math.round(selFoods.reduce((s, f) => s + f.calories, 0));
  const selFoodPro = Math.round(selFoods.reduce((s, f) => s + f.protein, 0));
  const selDone = state.completedDates.includes(selectedIso);
  const hasActivity = selDone || selWorkout.length > 0 || selFoods.length > 0;
  const userName = profile?.name?.trim() || 'Champ';

  const phases = [
    { key: 1 as const, label: en.plan.phase1, weeks: 'Weeks 1–4', start: 0, end: 28 },
    { key: 2 as const, label: en.plan.phase2, weeks: 'Weeks 5–8', start: 28, end: 56 },
    { key: 3 as const, label: en.plan.phase3, weeks: 'Weeks 9–12+', start: 56, end: TOTAL_DAYS },
  ];

  return (
    <ScrollView style={styles.scroll} contentContainerStyle={styles.container}>
      {/* Stats Row */}
      <Reveal style={styles.statsRow}>
        <View style={styles.statCard}>
          <CountUp value={streak} style={[styles.statValue, { color: accent }]} />
          <Text style={styles.statLabel}>{en.plan.streak} ({en.plan.daysSuffix})</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={[styles.statValue, { color: accent }]}>{completedCount} / {TOTAL_DAYS}</Text>
          <Text style={styles.statLabel}>{en.plan.completed}</Text>
        </View>
      </Reveal>
      <AnimatedBar percent={Math.min(100, (completedCount / TOTAL_DAYS) * 100)} color={accent} />

      {/* Selected Day Report Dropdown (3D tilt in) */}
      <Animated.View
        style={{
          opacity: HAS_NATIVE_LIQUID_GLASS ? 1 : cardAnim,
          transform: [{ perspective: 900 }, { rotateX: cardRotateX }, { scale: cardScale }],
        }}>
        <GlassCard style={styles.card}>
        <View style={styles.phaseHeader}>
          <Pressable
            style={styles.detailHeadText}
            onPress={() => setReportOpen((v) => !v)}>
            <Text style={styles.phaseTitle}>
              {hasActivity ? `Hey ${userName}, aaj you made it!` : `Today's Report • ${selectedIso}`}
            </Text>
            <Text style={styles.phaseSub}>
              {selectedIso} • {reportOpen ? 'Tap to hide' : 'Tap to view workout & food'}
            </Text>
          </Pressable>
          <PressableScale
            onPress={() => void toggleDate(selectedIso)}
            style={[
              styles.markChip,
              { backgroundColor: selDone ? Theme.colors.success : accent },
            ]}>
            <Text style={styles.markChipText}>{selDone ? 'Done ✓' : 'Mark Done'}</Text>
          </PressableScale>
          <Pressable onPress={() => setReportOpen((v) => !v)} hitSlop={8}>
            <Chevron open={reportOpen} />
          </Pressable>
        </View>

        {reportOpen ? (
          <Reveal distance={8} style={styles.card}>
            <View style={styles.detailSection}>
              <Text style={styles.detailLabel}>Workout Done</Text>
              {selWorkout.length === 0 ? (
                <Text style={styles.emptyDetail}>No workout logged on this day.</Text>
              ) : (
                selWorkout.map((entry) => {
                  const ex = EXERCISES.find((e) => e.id === entry.exerciseId);
                  const setsStr = entry.sets
                    .filter((s) => s.weight || s.reps)
                    .map((s) => `${s.weight || '-'}kg×${s.reps || '-'}`)
                    .join('  ');
                  return (
                    <Text key={entry.exerciseId} style={styles.detailItem}>
                      • {ex?.name ?? entry.exerciseId}
                      {setsStr ? ` — ${setsStr}` : ''}
                    </Text>
                  );
                })
              )}
            </View>

            <View style={styles.detailSection}>
              <Text style={styles.detailLabel}>
                Food Eaten ({selFoodKcal} kcal • {selFoodPro}g P)
              </Text>
              {selFoods.length === 0 ? (
                <Text style={styles.emptyDetail}>No eaten food logged on this day.</Text>
              ) : (
                selFoods.map((f) => (
                  <Text key={f.id} style={styles.detailItem}>
                    • {f.name} × {f.qty} ({f.calories} kcal, {f.protein}g P)
                  </Text>
                ))
              )}
            </View>
          </Reveal>
        ) : null}
        </GlassCard>
      </Animated.View>

      {/* 3 Phase Calendar Grids */}
      {phases.map((p, idx) => (
        <Reveal key={p.key} index={idx + 2}>
          <GlassCard style={styles.card}>
            <View style={styles.phaseHeader}>
              <Text style={styles.phaseTitle}>{p.label}</Text>
              <Text style={styles.phaseSub}>{p.weeks}</Text>
            </View>
            <View style={styles.grid}>
              {Array.from({ length: p.end - p.start }, (_, idx) => {
                const dayIndex = p.start + idx;
                const iso = addDays(state.startDate, dayIndex);
                const done =
                  state.completedDates.includes(iso) ||
                  (workoutLogs[iso]?.length ?? 0) > 0;
                const isSelected = iso === selectedIso;
                const isToday = iso === today;
                const { week } = getPhaseInfo(dayIndex);
                return (
                  <DayCell
                    key={iso}
                    dayNumber={dayIndex + 1}
                    done={done}
                    isToday={isToday}
                    isSelected={isSelected}
                    accent={accent}
                    week={week}
                    onPress={() => {
                      setSelectedIso(iso);
                    }}
                  />
                );
              })}
            </View>
          </GlassCard>
        </Reveal>
      ))}
    </ScrollView>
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
  statsRow: {
    flexDirection: 'row',
    gap: Theme.spacing.sm,
  },
  statCard: {
    flex: 1,
    backgroundColor: Theme.colors.surface,
    borderColor: Theme.colors.border,
    borderWidth: 1,
    borderRadius: Theme.radius.lg,
    padding: Theme.spacing.md,
    alignItems: 'center',
    gap: 2,
  },
  statValue: {
    fontSize: Theme.fontSize.xl,
    fontWeight: '900',
  },
  statLabel: {
    fontSize: Theme.fontSize.xs,
    color: Theme.colors.textSecondary,
    fontWeight: '600',
  },
  card: {
    gap: Theme.spacing.sm,
  },
  phaseHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: Theme.spacing.sm,
  },
  detailHeadText: {
    flex: 1,
  },
  phaseTitle: {
    fontSize: Theme.fontSize.md,
    fontWeight: '800',
    color: Theme.colors.text,
  },
  phaseSub: {
    fontSize: Theme.fontSize.xs,
    color: Theme.colors.textSecondary,
    fontWeight: '600',
  },
  markChip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: Theme.radius.full,
  },
  markChipText: {
    color: Theme.colors.text,
    fontSize: 12,
    fontWeight: '700',
  },
  detailSection: {
    gap: 4,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: Theme.colors.border,
  },
  detailLabel: {
    fontSize: Theme.fontSize.xs,
    fontWeight: '800',
    color: Theme.colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  detailItem: {
    fontSize: Theme.fontSize.xs,
    color: Theme.colors.text,
    lineHeight: 18,
  },
  emptyDetail: {
    fontSize: Theme.fontSize.xs,
    color: Theme.colors.textMuted,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  cellOuter: {
    width: '12.6%',
    aspectRatio: 1,
  },
  cell: {
    flex: 1,
    backgroundColor: Theme.colors.surfaceElevated,
    borderColor: Theme.colors.border,
    borderWidth: 1,
    borderRadius: Theme.radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cellSelected: {
    borderColor: Theme.colors.text,
    borderWidth: 2,
  },
  cellText: {
    fontSize: 11,
    fontWeight: '700',
    color: Theme.colors.textSecondary,
  },
  cellTextDone: {
    color: Theme.colors.text,
  },
});
