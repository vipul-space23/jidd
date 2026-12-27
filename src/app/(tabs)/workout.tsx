import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { router, useFocusEffect } from 'expo-router';
import { type ComponentRef, useCallback, useRef, useState } from 'react';
import { Alert, Linking, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';

import { ExerciseSheet } from '@/components/ExerciseSheet';
import { GlassCard } from '@/components/GlassCard';
import { Chevron, PressableScale, Reveal } from '@/components/motion';
import { en } from '@/i18n/en';
import { getItem, setItem, STORAGE_KEYS } from '@/lib/storage';
import { EXERCISE_GIFS } from '@/logic/exerciseMedia';
import { getTodayIso } from '@/logic/plan90';
import {
  createDefaultWeeklyPlan,
  DAYS,
  EXERCISES,
  getSetsReps,
  getStartingWeightLabel,
  getTodayDayKey,
  MUSCLE_GROUPS,
  WARMUPS,
} from '@/logic/workout';
import { useAccent } from '@/theme/AccentContext';
import { Theme } from '@/theme/theme';
import type { UserProfile } from '@/types/profile';
import type { DayKey, Exercise, ExerciseLog, MuscleGroup, WarmupMove, WeeklyWorkoutPlan, WorkoutLogsByDate } from '@/types/workout';

const GYM_PLAYLIST_ID = 'PLnMFmeD1auPUfISvAnEEpQhrzwV_dNmWH';
const GYM_PLAYLIST_WEB_URL = `https://www.youtube.com/playlist?list=${GYM_PLAYLIST_ID}`;

async function openGymPlaylist() {
  try {
    if (Platform.OS === 'android') {
      const appUrl = `vnd.youtube://playlist?list=${GYM_PLAYLIST_ID}`;
      const canOpenApp = await Linking.canOpenURL(appUrl);
      if (canOpenApp) {
        await Linking.openURL(appUrl);
        return;
      }
    } else if (Platform.OS === 'ios') {
      const appUrl = `youtube://www.youtube.com/playlist?list=${GYM_PLAYLIST_ID}`;
      const canOpenApp = await Linking.canOpenURL(appUrl);
      if (canOpenApp) {
        await Linking.openURL(appUrl);
        return;
      }
    }
    await Linking.openURL(GYM_PLAYLIST_WEB_URL);
  } catch {
    try {
      await Linking.openURL(GYM_PLAYLIST_WEB_URL);
    } catch {
      Alert.alert('Could not open YouTube', 'Please check your internet connection or YouTube app.');
    }
  }
}

export default function WorkoutScreen() {
  const { accent, accentSoft } = useAccent();
  const daysRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const [selectedDay, setSelectedDay] = useState<DayKey>(getTodayDayKey);
  const [plan, setPlan] = useState<WeeklyWorkoutPlan>(createDefaultWeeklyPlan);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [todayLog, setTodayLog] = useState<ExerciseLog[]>([]);
  const [showGroups, setShowGroups] = useState(false);
  const [showWarmup, setShowWarmup] = useState(false);
  const [activeWarmup, setActiveWarmup] = useState<WarmupMove | null>(null);
  const [showCustomise, setShowCustomise] = useState(false);
  const [activeExercise, setActiveExercise] = useState<Exercise | null>(null);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      const today = getTodayIso();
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

  const todayKey = getTodayDayKey();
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
      <ScrollView
        ref={daysRef}
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.daysRow}>
        {DAYS.map((d) => {
          const active = d.key === selectedDay;
          return (
            <PressableScale
              key={d.key}
              onPress={() => setSelectedDay(d.key)}
              onLayout={(e) => {
                // Bring today into view; late-week days start off screen on small phones.
                if (d.key !== todayKey) return;
                daysRef.current?.scrollTo({
                  x: Math.max(0, e.nativeEvent.layout.x - 120),
                  animated: false,
                });
              }}
              style={[
                styles.dayPill,
                active && { backgroundColor: accent, borderColor: accent },
              ]}>
              <Text style={[styles.dayText, active && styles.dayTextActive]}>{d.label}</Text>
              {d.key === todayKey ? (
                <View
                  style={[styles.todayDot, { backgroundColor: active ? Theme.colors.text : accent }]}
                />
              ) : null}
            </PressableScale>
          );
        })}
      </ScrollView>

      {/* Muscle groups dropdown */}
      <GlassCard style={styles.card}>
        <PressableScale style={styles.dropdownHeader} onPress={() => setShowGroups((v) => !v)}>
          <View>
            <Text style={styles.label}>{en.workout.selectGroups}</Text>
            <Text style={styles.summary}>{groupSummary}</Text>
          </View>
          <Chevron open={showGroups} />
        </PressableScale>

        {showGroups ? (
          <Reveal distance={8} style={styles.chipsWrap}>
            {MUSCLE_GROUPS.map((m) => {
              const active = dayPlan.groups.includes(m.key);
              return (
                <PressableScale
                  key={m.key}
                  onPress={() => toggleGroup(m.key)}
                  style={[
                    styles.chip,
                    active && { backgroundColor: accentSoft, borderColor: accent },
                  ]}>
                  <Text style={[styles.chipText, active && { color: accent, fontWeight: '700' }]}>
                    {m.label}
                  </Text>
                </PressableScale>
              );
            })}
          </Reveal>
        ) : null}
      </GlassCard>

      {/* Warm-up, hidden on rest days */}
      {selectedExercises.length > 0 ? (
        <GlassCard style={styles.card}>
          <PressableScale
            style={styles.dropdownHeader}
            accessibilityState={{ expanded: showWarmup }}
            onPress={() => setShowWarmup((v) => !v)}>
            <View>
              <Text style={styles.label}>{en.workout.warmupTitle}</Text>
              <Text style={styles.summary}>{en.workout.warmupSummary(WARMUPS.length)}</Text>
            </View>
            <Chevron open={showWarmup} />
          </PressableScale>

          {showWarmup ? (
            <Reveal distance={8} style={styles.customiseList}>
              <Text style={styles.exerciseMeta}>{en.workout.warmupHint}</Text>
              {WARMUPS.map((move, idx) => (
                <PressableScale
                  key={move.id}
                  style={styles.warmupRow}
                  onPress={() => setActiveWarmup(move)}>
                  {EXERCISE_GIFS[move.id] ? (
                    <Image
                      source={EXERCISE_GIFS[move.id]}
                      style={styles.thumbGif}
                      contentFit="cover"
                    />
                  ) : (
                    <View style={[styles.thumbIcon, { backgroundColor: accentSoft }]}>
                      <Ionicons name="body" size={26} color={accent} />
                    </View>
                  )}
                  <View style={styles.exerciseMain}>
                    <Text style={styles.exerciseName}>
                      {idx + 1}. {move.name}
                    </Text>
                    <Text style={styles.exerciseMeta}>{move.dose}</Text>
                  </View>
                  <Ionicons name="play-circle-outline" size={20} color={accent} />
                </PressableScale>
              ))}
            </Reveal>
          ) : null}
        </GlassCard>
      ) : null}

      {/* Customise / Switch exercises dropdown (upper side) */}
      {availableForGroups.length > 0 ? (
        <GlassCard style={styles.card}>
          <PressableScale style={styles.dropdownHeader} onPress={() => setShowCustomise((v) => !v)}>
            <Text style={styles.label}>{en.workout.addMore}</Text>
            <Chevron open={showCustomise} />
          </PressableScale>

          {showCustomise ? (
            <Reveal distance={8} style={styles.customiseList}>
              {availableForGroups.map((ex) => {
                const checked = dayPlan.exerciseIds.includes(ex.id);
                return (
                  <PressableScale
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
                  </PressableScale>
                );
              })}
            </Reveal>
          ) : null}
        </GlassCard>
      ) : null}

      {/* Selected exercises */}
      {selectedExercises.length === 0 ? (
        <Reveal key={selectedDay} style={styles.emptyCard}>
          <Text style={styles.emptyText}>{en.workout.restDay}</Text>
        </Reveal>
      ) : (
        <View style={styles.list}>
          <Text style={styles.hint}>{en.workout.tapForForm}</Text>
          {selectedExercises.map((ex, idx) => (
            <Reveal key={`${selectedDay}-${ex.id}`} index={idx}>
              <PressableScale
                style={styles.exerciseRow}
                onPress={() => setActiveExercise(ex)}>
                {EXERCISE_GIFS[ex.id] ? (
                  <Image
                    source={EXERCISE_GIFS[ex.id]}
                    style={styles.thumbGif}
                    contentFit="cover"
                  />
                ) : null}
                <View style={styles.exerciseMain}>
                  <Text style={styles.exerciseName}>{ex.name}</Text>
                  <Text style={styles.exerciseMeta}>
                    {setsReps.sets} × {setsReps.reps}  •  {getStartingWeightLabel(ex, bodyweight, level)} ({en.workout.startingGuide})
                  </Text>
                </View>
                <Ionicons
                  name="play-circle-outline"
                  size={20}
                  color={accent}
                />
              </PressableScale>
            </Reveal>
          ))}

          <PressableScale
            style={[
              styles.logBtn,
              { backgroundColor: accent },
            ]}
            onPress={() => router.push(`/workout-log?day=${selectedDay}`)}>
            <Text style={styles.logBtnText}>
              {todayLog.length > 0 ? 'Edit Today\'s Log' : en.workout.logToday}
            </Text>
          </PressableScale>

          {todayLog.length > 0 ? (
            <GlassCard style={styles.card}>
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
            </GlassCard>
          ) : null}
        </View>
      )}

      {/* Explore Exercises Button */}
      <PressableScale
        onPress={() => router.push('/exercises-explore')}
        style={[styles.exploreBtn, { borderColor: accent }]}>
        <Ionicons name="barbell-outline" size={20} color={accent} />
        <Text style={[styles.exploreText, { color: accent }]}>Explore Exercises</Text>
      </PressableScale>

      {/* Gym Playlist */}
      <PressableScale onPress={() => void openGymPlaylist()}>
        <GlassCard style={styles.playlistCard}>
          <View style={[styles.playlistIcon, { backgroundColor: accentSoft }]}>
            <Ionicons name="logo-youtube" size={22} color={accent} />
          </View>
          <View style={styles.exerciseMain}>
            <Text style={styles.exerciseName}>{en.workout.playlistTitle}</Text>
            <Text style={styles.exerciseMeta}>{en.workout.playlistSubtitle}</Text>
          </View>
          <Ionicons name="open-outline" size={18} color={Theme.colors.textSecondary} />
        </GlassCard>
      </PressableScale>

      <ExerciseSheet
        exercise={activeExercise}
        guide={
          activeExercise
            ? `${setsReps.sets} × ${setsReps.reps} • ${getStartingWeightLabel(activeExercise, bodyweight, level)} (${en.workout.startingGuide})`
            : undefined
        }
        onClose={() => setActiveExercise(null)}
      />
      <ExerciseSheet
        exercise={activeWarmup}
        guide={activeWarmup?.dose}
        onClose={() => setActiveWarmup(null)}
      />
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
  todayDot: {
    width: 5,
    height: 5,
    borderRadius: Theme.radius.full,
  },
  dayPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 40,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: Theme.radius.full,
    backgroundColor: Theme.colors.surface,
    borderWidth: 1,
    borderColor: Theme.colors.border,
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
  chipText: {
    fontSize: Theme.fontSize.xs,
    fontWeight: '600',
    color: Theme.colors.textSecondary,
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
    paddingVertical: 10,
  },
  warmupRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Theme.spacing.sm,
    paddingVertical: 6,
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
    borderRadius: Theme.radius.md,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: Theme.spacing.sm,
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
  playlistCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Theme.spacing.sm,
  },
  playlistIcon: {
    width: 40,
    height: 40,
    borderRadius: Theme.radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  thumbGif: {
    width: 52,
    height: 52,
    borderRadius: Theme.radius.sm,
    backgroundColor: '#FFFFFF',
  },
  thumbIcon: {
    width: 52,
    height: 52,
    borderRadius: Theme.radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  exploreBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: Theme.radius.md,
    paddingVertical: 14,
  },
  exploreText: {
    fontSize: Theme.fontSize.md,
    fontWeight: '800',
    color: Theme.colors.text,
  },
});
