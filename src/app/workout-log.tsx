import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { GlassCard } from '@/components/GlassCard';
import { Pop, PressableScale, Reveal } from '@/components/motion';
import { en } from '@/i18n/en';
import { getItem, setItem, STORAGE_KEYS } from '@/lib/storage';
import {
  createDefaultWeeklyPlan,
  EXERCISES,
  getSetsReps,
  getStartingWeightLabel,
  getTodayDayKey,
  roundToNearest2_5,
} from '@/logic/workout';
import { addDays, createInitialPlan90, type Plan90State } from '@/logic/plan90';
import { useAccent } from '@/theme/AccentContext';
import { Theme } from '@/theme/theme';
import type { UserProfile } from '@/types/profile';
import type {
  DayKey,
  ExerciseLog,
  WeeklyWorkoutPlan,
  WorkoutLogsByDate,
  WorkoutSetLog,
} from '@/types/workout';

function getTodayDateString(): string {
  return new Date().toISOString().slice(0, 10);
}

export default function WorkoutLogScreen() {
  const { accent, accentSoft } = useAccent();
  const params = useLocalSearchParams<{ day?: string }>();
  const dayKey = (params.day as DayKey | undefined) ?? getTodayDayKey();
  const [date, setDate] = useState(getTodayDateString);
  const [logs, setLogs] = useState<ExerciseLog[]>([]);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [savedMsg, setSavedMsg] = useState(false);

  useEffect(() => {
    let active = true;
    Promise.all([
      getItem<WeeklyWorkoutPlan>(STORAGE_KEYS.WORKOUT_PLAN),
      getItem<WorkoutLogsByDate>(STORAGE_KEYS.WORKOUT_LOGS),
      getItem<UserProfile>(STORAGE_KEYS.PROFILE),
    ]).then(([savedPlan, allLogs, savedProfile]) => {
      if (!active) return;
      setProfile(savedProfile);
      const plan = savedPlan ?? createDefaultWeeklyPlan();
      const dayPlan = plan[dayKey] ?? { groups: [], exerciseIds: [] };
      const defaultSetCount = getSetsReps(savedProfile?.experienceLevel ?? 'beginner').sets;
      const existing = allLogs?.[date] ?? [];

      const merged: ExerciseLog[] = dayPlan.exerciseIds.map((exId) => {
        const found = existing.find((e) => e.exerciseId === exId);
        if (found && found.sets.length > 0) return found;
        return {
          exerciseId: exId,
          sets: Array.from({ length: defaultSetCount }, () => ({ reps: '', weight: '' })),
        };
      });

      setLogs(merged);
    });
    return () => {
      active = false;
    };
  }, [date, dayKey]);

  const updateSet = (
    exIdx: number,
    setIdx: number,
    field: keyof WorkoutSetLog,
    value: string
  ) => {
    setLogs((prev) =>
      prev.map((ex, i) =>
        i === exIdx
          ? {
              ...ex,
              sets: ex.sets.map((s, j) => (j === setIdx ? { ...s, [field]: value } : s)),
            }
          : ex
      )
    );
    setSavedMsg(false);
  };

  const addSet = (exIdx: number) => {
    setLogs((prev) =>
      prev.map((ex, i) =>
        i === exIdx ? { ...ex, sets: [...ex.sets, { reps: '', weight: '' }] } : ex
      )
    );
    setSavedMsg(false);
  };

  const removeSet = (exIdx: number, setIdx: number) => {
    setLogs((prev) =>
      prev.map((ex, i) =>
        i === exIdx
          ? { ...ex, sets: ex.sets.filter((_, j) => j !== setIdx) }
          : ex
      )
    );
    setSavedMsg(false);
  };

  const handleSave = async () => {
    const existingAll = (await getItem<WorkoutLogsByDate>(STORAGE_KEYS.WORKOUT_LOGS)) ?? {};
    const nextAll: WorkoutLogsByDate = {
      ...existingAll,
      [date]: logs,
    };
    await setItem(STORAGE_KEYS.WORKOUT_LOGS, nextAll);

    // Also mark this date complete inside the 90-day plan
    const planState = (await getItem<Plan90State>(STORAGE_KEYS.PLAN_90_DAYS)) ?? createInitialPlan90();
    if (!planState.completedDates.includes(date)) {
      await setItem<Plan90State>(STORAGE_KEYS.PLAN_90_DAYS, {
        ...planState,
        completedDates: [...planState.completedDates, date],
      });
    }

    setSavedMsg(true);
  };

  const handleAutoFill = () => {
    const bw = profile?.weightKg ?? 70;
    const level = profile?.experienceLevel ?? 'beginner';
    const repPlan =
      level === 'beginner'
        ? ['12', '10', '10']
        : level === 'intermediate'
          ? ['12', '10', '10', '8']
          : ['10', '8', '6', '6'];
    const multPlan =
      level === 'beginner'
        ? [1, 1, 1]
        : level === 'intermediate'
          ? [0.9, 1, 1, 1.05]
          : [0.9, 1, 1.1, 1.1];

    setLogs((prev) =>
      prev.map((entry) => {
        const meta = EXERCISES.find((e) => e.id === entry.exerciseId);
        const ratio = meta?.ratios[level] ?? 0;
        const baseKg = bw * ratio;
        return {
          ...entry,
          sets: entry.sets.map((_, idx) => {
            const rep = repPlan[Math.min(idx, repPlan.length - 1)];
            const mult = multPlan[Math.min(idx, multPlan.length - 1)];
            const wt =
              ratio <= 0
                ? 'BW'
                : String(Math.max(2.5, roundToNearest2_5(baseKg * mult)));
            return { weight: wt, reps: rep };
          }),
        };
      })
    );
    setSavedMsg(false);
  };

  const shiftDate = (days: number) => {
    setDate(addDays(date, days));
    setSavedMsg(false);
  };

  return (
    <ScrollView style={styles.scroll} contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
      {/* Simple date switcher */}
      <View style={styles.dateRow}>
        <PressableScale style={styles.dateBtn} onPress={() => shiftDate(-1)}>
          <Ionicons name="chevron-back" size={18} color={Theme.colors.text} />
        </PressableScale>
        <Text style={styles.dateText}>{date}</Text>
        <PressableScale style={styles.dateBtn} onPress={() => shiftDate(1)}>
          <Ionicons name="chevron-forward" size={18} color={Theme.colors.text} />
        </PressableScale>
      </View>

      {logs.length === 0 ? (
        <View style={styles.emptyCard}>
          <Text style={styles.emptyText}>{en.workout.noExercisesToLog}</Text>
          <PressableScale
            style={[styles.chooseBtn, { backgroundColor: accent }]}
            onPress={() => router.navigate('/workout')}>
            <Text style={styles.saveBtnText}>Choose Exercises</Text>
          </PressableScale>
        </View>
      ) : (
        <>
          <PressableScale
            style={[styles.suggestBtn, { backgroundColor: accentSoft, borderColor: accent }]}
            onPress={handleAutoFill}>
            <Text style={[styles.suggestText, { color: accent }]}>
              Generate Suggested Weight & Reps ({profile?.experienceLevel ?? 'beginner'})
            </Text>
          </PressableScale>

          {logs.map((entry, exIdx) => {
            const meta = EXERCISES.find((e) => e.id === entry.exerciseId);
            const guide = meta
              ? getStartingWeightLabel(
                  meta,
                  profile?.weightKg ?? 70,
                  profile?.experienceLevel ?? 'beginner'
                )
              : '';
            return (
              <Reveal key={entry.exerciseId} index={exIdx}>
                <GlassCard style={styles.card}>
                  <View style={styles.exHead}>
                    <Text style={styles.exerciseName}>{meta?.name ?? entry.exerciseId}</Text>
                    {guide ? <Text style={styles.guideText}>Guide: {guide}</Text> : null}
                  </View>

                  {entry.sets.map((s, setIdx) => (
                    <View key={setIdx} style={styles.setRow}>
                      <Text style={styles.setNum}>#{setIdx + 1}</Text>
                      <TextInput
                        style={styles.input}
                        value={s.weight}
                        onChangeText={(v) => updateSet(exIdx, setIdx, 'weight', v)}
                        placeholder={en.workout.weightPlaceholder}
                        placeholderTextColor={Theme.colors.textMuted}
                        keyboardType="decimal-pad"
                      />
                      <TextInput
                        style={styles.input}
                        value={s.reps}
                        onChangeText={(v) => updateSet(exIdx, setIdx, 'reps', v)}
                        placeholder={en.workout.repsPlaceholder}
                        placeholderTextColor={Theme.colors.textMuted}
                        keyboardType="numeric"
                      />
                      <PressableScale onPress={() => removeSet(exIdx, setIdx)} hitSlop={8}>
                        <Ionicons name="close" size={18} color={Theme.colors.textMuted} />
                      </PressableScale>
                    </View>
                  ))}

                  <PressableScale onPress={() => addSet(exIdx)} style={styles.addSetBtn}>
                    <Text style={[styles.addSetText, { color: accent }]}>{en.workout.addSet}</Text>
                  </PressableScale>
                </GlassCard>
              </Reveal>
            );
          })}

          <Pop trigger={savedMsg}>
            <PressableScale
              style={[
                styles.saveBtn,
                { backgroundColor: savedMsg ? Theme.colors.success : accent },
              ]}
              onPress={handleSave}>
              <Text style={styles.saveBtnText}>
                {savedMsg ? en.workout.saved : en.workout.saveLog}
              </Text>
            </PressableScale>
          </Pop>
        </>
      )}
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
  dateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Theme.colors.surface,
    borderColor: Theme.colors.border,
    borderWidth: 1,
    borderRadius: Theme.radius.md,
    padding: Theme.spacing.sm,
  },
  dateBtn: {
    padding: 12,
  },
  dateText: {
    fontSize: Theme.fontSize.md,
    fontWeight: '700',
    color: Theme.colors.text,
  },
  emptyCard: {
    backgroundColor: Theme.colors.surface,
    borderColor: Theme.colors.border,
    borderWidth: 1,
    borderRadius: Theme.radius.lg,
    padding: Theme.spacing.lg,
    alignItems: 'center',
    gap: Theme.spacing.md,
  },
  chooseBtn: {
    borderRadius: Theme.radius.md,
    paddingVertical: 12,
    paddingHorizontal: Theme.spacing.lg,
  },
  emptyText: {
    color: Theme.colors.textSecondary,
    fontSize: Theme.fontSize.sm,
  },
  card: {
    gap: Theme.spacing.sm,
  },
  exerciseName: {
    fontSize: Theme.fontSize.md,
    fontWeight: '700',
    color: Theme.colors.text,
  },
  exHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: Theme.spacing.sm,
  },
  guideText: {
    fontSize: Theme.fontSize.xs,
    color: Theme.colors.textSecondary,
    fontWeight: '600',
  },
  suggestBtn: {
    borderWidth: 1,
    borderRadius: Theme.radius.md,
    paddingVertical: 10,
    alignItems: 'center',
  },
  suggestText: {
    fontSize: Theme.fontSize.xs,
    fontWeight: '800',
    textTransform: 'capitalize',
  },
  setRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Theme.spacing.sm,
  },
  setNum: {
    width: 28,
    fontSize: Theme.fontSize.xs,
    fontWeight: '700',
    color: Theme.colors.textSecondary,
  },
  input: {
    flex: 1,
    backgroundColor: Theme.colors.surfaceElevated,
    borderColor: Theme.colors.border,
    borderWidth: 1,
    borderRadius: Theme.radius.sm,
    color: Theme.colors.text,
    paddingHorizontal: 10,
    paddingVertical: 12,
    fontSize: Theme.fontSize.md,
    textAlign: 'center',
  },
  addSetBtn: {
    alignSelf: 'flex-start',
    paddingVertical: 10,
  },
  addSetText: {
    fontSize: Theme.fontSize.xs,
    fontWeight: '700',
  },
  saveBtn: {
    borderRadius: Theme.radius.md,
    paddingVertical: 14,
    alignItems: 'center',
  },
  saveBtnText: {
    color: Theme.colors.text,
    fontSize: Theme.fontSize.md,
    fontWeight: '700',
  },
});
