import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { en } from '@/i18n/en';
import { getItem, setItem, STORAGE_KEYS } from '@/lib/storage';
import {
  createDefaultWeeklyPlan,
  DAYS,
  EXERCISES,
  getExerciseImageSearchUrl,
  getSetsReps,
  getStartingWeightLabel,
  getTodayDayKey,
  MUSCLE_GROUPS,
} from '@/logic/workout';
import { useAccent } from '@/theme/AccentContext';
import { Theme } from '@/theme/theme';
import type { UserProfile } from '@/types/profile';
import type { DayKey, ExerciseLog, MuscleGroup, WeeklyWorkoutPlan, WorkoutLogsByDate } from '@/types/workout';

export default function WorkoutScreen() {
  const { accent, accentSoft } = useAccent();
  const [selectedDay, setSelectedDay] = useState<DayKey>(getTodayDayKey);
  const [plan, setPlan] = useState<WeeklyWorkoutPlan>(createDefaultWeeklyPlan);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [todayLog, setTodayLog] = useState<ExerciseLog[]>([]);
  const [showGroups, setShowGroups] = useState(false);
  const [showCustomise, setShowCustomise] = useState(false);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      const today = new Date().toISOString().slice(0, 10);
      Promise.all([
        getItem<WeeklyWorkoutPlan>(STORAGE_KEYS.WORKOUT_PLAN),
        getItem<UserProfile>(STORAGE_KEYS.PROFILE),
        getItem<WorkoutLogsByDate>(STORAGE_KEYS.WORKOUT_LOGS),
      ]).then(([savedPlan, savedProfile, allLogs]) => {
        if (!active) return;
        if (savedPlan) setPlan(savedPlan);
        if (savedProfile) setProfile(savedProfile);
        setTodayLog(allLogs?.[today] ?? []);
      });
      return () => {
        active = false;
      };
    }, [])
  );

  const updatePlan = (next: WeeklyWorkoutPlan) => {
    setPlan(next);
    setItem(STORAGE_KEYS.WORKOUT_PLAN, next);
  };

  const dayPlan = plan[selectedDay];
  const bodyweight = profile?.weightKg ?? 70;
  const level = profile?.experienceLevel ?? 'beginner';
  const setsReps = getSetsReps(level);

  const toggleGroup = (group: MuscleGroup) => {
    const hasGroup = dayPlan.groups.includes(group);
    const nextGroups = hasGroup
      ? dayPlan.groups.filter((g) => g !== group)
      : [...dayPlan.groups, group];

    let nextIds = dayPlan.exerciseIds;
    if (hasGroup) {
      const removedIds = new Set(EXERCISES.filter((e) => e.group === group).map((e) => e.id));
      nextIds = nextIds.filter((id) => !removedIds.has(id));
    } else {
      const defaults = EXERCISES.filter((e) => e.group === group).slice(0, 3).map((e) => e.id);
      nextIds = Array.from(new Set([...nextIds, ...defaults]));
    }

    updatePlan({
      ...plan,
      [selectedDay]: { groups: nextGroups, exerciseIds: nextIds },
    });
  };

  const toggleExercise = (exerciseId: string) => {
    const has = dayPlan.exerciseIds.includes(exerciseId);
    const nextIds = has
      ? dayPlan.exerciseIds.filter((id) => id !== exerciseId)
      : [...dayPlan.exerciseIds, exerciseId];
    updatePlan({
      ...plan,
      [selectedDay]: { ...dayPlan, exerciseIds: nextIds },
    });
  };

  const selectedExercises = dayPlan.exerciseIds
    .map((id) => EXERCISES.find((e) => e.id === id))
    .filter((e): e is NonNullable<typeof e> => Boolean(e));

  const availableForGroups = EXERCISES.filter((e) => dayPlan.groups.includes(e.group));

  const groupSummary =
    dayPlan.groups.length > 0
      ? dayPlan.groups
          .map((g) => MUSCLE_GROUPS.find((m) => m.key === g)?.label ?? g)
          .join(' + ')
      : 'Rest Day';

  return (
    <ScrollView style={styles.scroll} contentContainerStyle={styles.container}>
      {/* Day pills */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.daysRow}>
        {DAYS.map((d) => {
          const active = d.key === selectedDay;
          return (
            <Pressable
              key={d.key}
              onPress={() => setSelectedDay(d.key)}
              style={[
                styles.dayPill,
                active && { backgroundColor: accent, borderColor: accent },
              ]}>
              <Text style={[styles.dayText, active && styles.dayTextActive]}>{d.label}</Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {/* Muscle groups dropdown */}
      <View style={styles.card}>
        <Pressable style={styles.dropdownHeader} onPress={() => setShowGroups((v) => !v)}>
          <View>
            <Text style={styles.label}>{en.workout.selectGroups}</Text>
            <Text style={styles.summary}>{groupSummary}</Text>
          </View>
          <Ionicons
            name={showGroups ? 'chevron-up' : 'chevron-down'}
            size={20}
            color={Theme.colors.textSecondary}
          />
        </Pressable>

        {showGroups ? (
          <View style={styles.chipsWrap}>
            {MUSCLE_GROUPS.map((m) => {
              const active = dayPlan.groups.includes(m.key);
              return (
                <Pressable
                  key={m.key}
                  onPress={() => toggleGroup(m.key)}
                  style={[
                    styles.chip,
                    active && { backgroundColor: accentSoft, borderColor: accent },
                  ]}>
                  <Text style={[styles.chipText, active && { color: accent, fontWeight: '700' }]}>
                    {m.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        ) : null}
      </View>

      {/* Selected exercises */}
      {selectedExercises.length === 0 ? (
        <View style={styles.emptyCard}>
          <Text style={styles.emptyText}>{en.workout.restDay}</Text>
        </View>
      ) : (
        <View style={styles.list}>
          <Text style={styles.hint}>{en.workout.tapForForm}</Text>
          {selectedExercises.map((ex) => (
            <View key={ex.id} style={styles.exerciseRow}>
              <Pressable
                style={styles.exerciseMain}
                onPress={() => Linking.openURL(getExerciseImageSearchUrl(ex.name))}>
                <Text style={styles.exerciseName}>{ex.name}</Text>
                <Text style={styles.exerciseMeta}>
                  {setsReps.sets} × {setsReps.reps}  •  {getStartingWeightLabel(ex, bodyweight, level)} ({en.workout.startingGuide})
                </Text>
              </Pressable>
              <Ionicons
                name="open-outline"
                size={16}
                color={Theme.colors.textMuted}
                onPress={() => Linking.openURL(getExerciseImageSearchUrl(ex.name))}
              />
            </View>
          ))}

          <Pressable
            style={({ pressed }) => [
              styles.logBtn,
              { backgroundColor: accent },
              pressed && { opacity: 0.85 },
            ]}
            onPress={() => router.push(`/workout-log?day=${selectedDay}`)}>
            <Text style={styles.logBtnText}>
              {todayLog.length > 0 ? 'Edit Today\'s Log' : en.workout.logToday}
            </Text>
          </Pressable>

          {todayLog.length > 0 ? (
            <View style={styles.card}>
              <Text style={styles.label}>Saved Today ({todayLog.length} exercises)</Text>
              {todayLog.map((entry) => {
                const ex = EXERCISES.find((e) => e.id === entry.exerciseId);
                const setsSummary = entry.sets
                  .filter((s) => s.weight || s.reps)
                  .map((s) => `${s.weight || '-'}kg×${s.reps || '-'}`)
                  .join('  ');
                return (
                  <View key={entry.exerciseId} style={styles.savedRow}>
                    <Text style={styles.savedName}>{ex?.name ?? entry.exerciseId}</Text>
                    <Text style={styles.exerciseMeta}>
                      {setsSummary || `${entry.sets.length} sets logged`}
                    </Text>
                  </View>
                );
              })}
            </View>
          ) : null}
        </View>
      )}

      {/* Customise exercises dropdown */}
      {availableForGroups.length > 0 ? (
        <View style={styles.card}>
          <Pressable style={styles.dropdownHeader} onPress={() => setShowCustomise((v) => !v)}>
            <Text style={styles.label}>{en.workout.addMore}</Text>
            <Ionicons
              name={showCustomise ? 'chevron-up' : 'chevron-down'}
              size={20}
              color={Theme.colors.textSecondary}
            />
          </Pressable>

          {showCustomise ? (
            <View style={styles.customiseList}>
              {availableForGroups.map((ex) => {
                const checked = dayPlan.exerciseIds.includes(ex.id);
                return (
                  <Pressable
                    key={ex.id}
                    style={styles.customiseRow}
                    onPress={() => toggleExercise(ex.id)}>
                    <Ionicons
                      name={checked ? 'checkbox' : 'square-outline'}
                      size={20}
                      color={checked ? accent : Theme.colors.textMuted}
                    />
                    <Text style={[styles.customiseText, checked && styles.customiseTextActive]}>
                      {ex.name}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          ) : null}
        </View>
      ) : null}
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
  daysRow: {
    gap: Theme.spacing.xs,
  },
  dayPill: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: Theme.radius.full,
    backgroundColor: Theme.colors.surface,
    borderWidth: 1,
    borderColor: Theme.colors.border,
  },
  dayPillActive: {
    backgroundColor: Theme.colors.accent,
    borderColor: Theme.colors.accent,
  },
  dayText: {
    fontSize: Theme.fontSize.xs,
    fontWeight: '700',
    color: Theme.colors.textSecondary,
  },
  dayTextActive: {
    color: Theme.colors.text,
  },
  card: {
    backgroundColor: Theme.colors.surface,
    borderColor: Theme.colors.border,
    borderWidth: 1,
    borderRadius: Theme.radius.lg,
    padding: Theme.spacing.md,
    gap: Theme.spacing.sm,
  },
  dropdownHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  label: {
    fontSize: Theme.fontSize.xs,
    fontWeight: '700',
    color: Theme.colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  summary: {
    fontSize: Theme.fontSize.md,
    fontWeight: '700',
    color: Theme.colors.text,
    marginTop: 2,
  },
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Theme.spacing.xs,
    paddingTop: Theme.spacing.xs,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: Theme.radius.full,
    backgroundColor: Theme.colors.surfaceElevated,
    borderWidth: 1,
    borderColor: Theme.colors.border,
  },
  chipActive: {
    backgroundColor: Theme.colors.accentSoft,
    borderColor: Theme.colors.accent,
  },
  chipText: {
    fontSize: Theme.fontSize.xs,
    fontWeight: '600',
    color: Theme.colors.textSecondary,
  },
  chipTextActive: {
    color: Theme.colors.accent,
    fontWeight: '700',
  },
  emptyCard: {
    backgroundColor: Theme.colors.surface,
    borderColor: Theme.colors.border,
    borderWidth: 1,
    borderRadius: Theme.radius.lg,
    padding: Theme.spacing.lg,
    alignItems: 'center',
  },
  emptyText: {
    color: Theme.colors.textSecondary,
    fontSize: Theme.fontSize.sm,
    textAlign: 'center',
  },
  list: {
    gap: Theme.spacing.xs,
  },
  hint: {
    fontSize: Theme.fontSize.xs,
    color: Theme.colors.textMuted,
    paddingHorizontal: 4,
  },
  exerciseRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Theme.colors.surface,
    borderColor: Theme.colors.border,
    borderWidth: 1,
    borderRadius: Theme.radius.md,
    padding: Theme.spacing.md,
    gap: Theme.spacing.sm,
  },
  exerciseMain: {
    flex: 1,
    gap: 3,
  },
  exerciseName: {
    fontSize: Theme.fontSize.md,
    fontWeight: '700',
    color: Theme.colors.text,
  },
  exerciseMeta: {
    fontSize: Theme.fontSize.xs,
    color: Theme.colors.textSecondary,
  },
  customiseList: {
    gap: Theme.spacing.xs,
    paddingTop: Theme.spacing.xs,
  },
  customiseRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Theme.spacing.sm,
    paddingVertical: 4,
  },
  customiseText: {
    fontSize: Theme.fontSize.sm,
    color: Theme.colors.textSecondary,
  },
  customiseTextActive: {
    color: Theme.colors.text,
    fontWeight: '600',
  },
  logBtn: {
    backgroundColor: Theme.colors.accent,
    borderRadius: Theme.radius.md,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: Theme.spacing.sm,
  },
  logBtnPressed: {
    backgroundColor: Theme.colors.accentPressed,
  },
  logBtnText: {
    color: Theme.colors.text,
    fontSize: Theme.fontSize.md,
    fontWeight: '700',
  },
  savedRow: {
    gap: 2,
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: Theme.colors.border,
  },
  savedName: {
    fontSize: Theme.fontSize.sm,
    fontWeight: '700',
    color: Theme.colors.text,
  },
});
