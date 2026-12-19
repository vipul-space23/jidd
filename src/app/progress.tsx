import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { getItem, setItem, STORAGE_KEYS } from '@/lib/storage';
import { calculateStreak, createInitialPlan90, getTodayIso, type Plan90State } from '@/logic/plan90';
import { useAccent } from '@/theme/AccentContext';
import { Theme } from '@/theme/theme';
import type { UserProfile, WeightEntry } from '@/types/profile';
import type { WorkoutLogsByDate } from '@/types/workout';

export default function ProgressScreen() {
  const { accent } = useAccent();
  const [weights, setWeights] = useState<WeightEntry[]>([]);
  const [streak, setStreak] = useState(0);
  const [daysDone, setDaysDone] = useState(0);
  const [workoutsCount, setWorkoutsCount] = useState(0);
  const [newWeight, setNewWeight] = useState('');
  const [savedMsg, setSavedMsg] = useState(false);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      Promise.all([
        getItem<WeightEntry[]>(STORAGE_KEYS.WEIGHT_LOGS),
        getItem<Plan90State>(STORAGE_KEYS.PLAN_90_DAYS),
        getItem<WorkoutLogsByDate>(STORAGE_KEYS.WORKOUT_LOGS),
      ]).then(([savedWeights, savedPlan, savedWorkouts]) => {
        if (!active) return;
        const sorted = [...(savedWeights ?? [])].sort((a, b) => a.date.localeCompare(b.date));
        setWeights(sorted);
        const plan = savedPlan ?? createInitialPlan90();
        setStreak(calculateStreak(plan.completedDates));
        setDaysDone(plan.completedDates.length);
        setWorkoutsCount(Object.keys(savedWorkouts ?? {}).length);
      });
      return () => {
        active = false;
      };
    }, [])
  );

  const handleLogWeight = async () => {
    const val = Number(newWeight);
    if (!Number.isFinite(val) || val < 30 || val > 250) return;
    const today = getTodayIso();
    const rounded = Number(val.toFixed(1));
    const filtered = weights.filter((w) => w.date !== today);
    const next = [...filtered, { date: today, weightKg: rounded }].sort((a, b) =>
      a.date.localeCompare(b.date)
    );
    await setItem(STORAGE_KEYS.WEIGHT_LOGS, next);

    const profile = await getItem<UserProfile>(STORAGE_KEYS.PROFILE);
    if (profile) {
      await setItem(STORAGE_KEYS.PROFILE, {
        ...profile,
        weightKg: rounded,
        updatedAt: new Date().toISOString(),
      });
    }

    setWeights(next);
    setNewWeight('');
    setSavedMsg(true);
    setTimeout(() => setSavedMsg(false), 1500);
  };

  const recent = weights.slice(-10);
  const minW = recent.length > 0 ? Math.min(...recent.map((w) => w.weightKg)) - 2 : 60;
  const maxW = recent.length > 0 ? Math.max(...recent.map((w) => w.weightKg)) + 2 : 80;
  const range = Math.max(1, maxW - minW);

  const latestWeight = weights.length > 0 ? weights[weights.length - 1].weightKg : null;
  const startWeight = weights.length > 0 ? weights[0].weightKg : null;
  const delta =
    latestWeight !== null && startWeight !== null
      ? Number((latestWeight - startWeight).toFixed(1))
      : null;

  return (
    <ScrollView style={styles.scroll} contentContainerStyle={styles.container}>
      {/* Stats Row */}
      <View style={styles.statsRow}>
        <View style={styles.statCard}>
          <Text style={[styles.statVal, { color: accent }]}>{streak}</Text>
          <Text style={styles.statLbl}>Streak</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={[styles.statVal, { color: accent }]}>{daysDone}</Text>
          <Text style={styles.statLbl}>Days Done</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={[styles.statVal, { color: accent }]}>{workoutsCount}</Text>
          <Text style={styles.statLbl}>Workouts</Text>
        </View>
      </View>

      {/* Log Weight Card */}
      <View style={styles.card}>
        <View style={styles.rowBetween}>
          <Text style={styles.cardTitle}>Log Today&apos;s Weight</Text>
          {delta !== null ? (
            <Text style={styles.delta}>
              {delta > 0 ? `+${delta}` : delta} kg total
            </Text>
          ) : null}
        </View>
        <View style={styles.inputRow}>
          <TextInput
            style={styles.input}
            value={newWeight}
            onChangeText={setNewWeight}
            placeholder={latestWeight !== null ? `${latestWeight} kg` : 'e.g. 72.5'}
            placeholderTextColor={Theme.colors.textMuted}
            keyboardType="decimal-pad"
          />
          <Pressable
            style={[styles.saveBtn, { backgroundColor: savedMsg ? Theme.colors.success : accent }]}
            onPress={() => void handleLogWeight()}>
            <Text style={styles.saveText}>{savedMsg ? 'Saved!' : 'Save'}</Text>
          </Pressable>
        </View>
      </View>

      {/* Weight Trend Bars */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Weight Over Time</Text>
        {recent.length === 0 ? (
          <Text style={styles.empty}>No weight entries logged yet.</Text>
        ) : (
          <View style={styles.chart}>
            {recent.map((entry) => {
              const pct = Math.max(12, Math.round(((entry.weightKg - minW) / range) * 100));
              return (
                <View key={entry.date} style={styles.barCol}>
                  <Text style={styles.barVal}>{entry.weightKg}</Text>
                  <View style={styles.barTrack}>
                    <View
                      style={[
                        styles.barFill,
                        { height: `${pct}%`, backgroundColor: accent },
                      ]}
                    />
                  </View>
                  <Text style={styles.barDate}>{entry.date.slice(5)}</Text>
                </View>
              );
            })}
          </View>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1, backgroundColor: Theme.colors.background },
  container: { padding: Theme.spacing.md, gap: Theme.spacing.md, paddingBottom: Theme.spacing.xl },
  statsRow: { flexDirection: 'row', gap: Theme.spacing.sm },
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
  statVal: { fontSize: Theme.fontSize.xl, fontWeight: '900' },
  statLbl: { fontSize: 11, color: Theme.colors.textSecondary, fontWeight: '600' },
  card: {
    backgroundColor: Theme.colors.surface,
    borderColor: Theme.colors.border,
    borderWidth: 1,
    borderRadius: Theme.radius.lg,
    padding: Theme.spacing.md,
    gap: Theme.spacing.sm,
  },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  cardTitle: { fontSize: Theme.fontSize.md, fontWeight: '800', color: Theme.colors.text },
  delta: { fontSize: Theme.fontSize.xs, color: Theme.colors.textSecondary, fontWeight: '700' },
  inputRow: { flexDirection: 'row', gap: Theme.spacing.sm },
  input: {
    flex: 1,
    backgroundColor: Theme.colors.surfaceElevated,
    borderColor: Theme.colors.border,
    borderWidth: 1,
    borderRadius: Theme.radius.md,
    color: Theme.colors.text,
    paddingHorizontal: Theme.spacing.sm,
    paddingVertical: 10,
    fontSize: Theme.fontSize.md,
  },
  saveBtn: {
    borderRadius: Theme.radius.md,
    paddingHorizontal: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  saveText: { color: Theme.colors.text, fontSize: Theme.fontSize.sm, fontWeight: '800' },
  empty: { fontSize: Theme.fontSize.xs, color: Theme.colors.textMuted },
  chart: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 6,
    height: 150,
    paddingTop: 12,
  },
  barCol: { flex: 1, alignItems: 'center', height: '100%', justifyContent: 'flex-end', gap: 4 },
  barVal: { fontSize: 9, color: Theme.colors.textSecondary, fontWeight: '700' },
  barTrack: {
    width: '100%',
    flex: 1,
    backgroundColor: Theme.colors.surfaceElevated,
    borderRadius: 6,
    justifyContent: 'flex-end',
    overflow: 'hidden',
  },
  barFill: { width: '100%', borderRadius: 6 },
  barDate: { fontSize: 9, color: Theme.colors.textMuted },
});
