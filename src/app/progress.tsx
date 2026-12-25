import Ionicons from '@expo/vector-icons/Ionicons';
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { GlassCard } from '@/components/GlassCard';
import { CountUp, GrowColumn, Pop, PressableScale, Reveal } from '@/components/motion';
import { getItem, setItem, STORAGE_KEYS } from '@/lib/storage';
import {
  calculateStreak,
  createInitialPlan90,
  getTodayIso,
  type Plan90State,
} from '@/logic/plan90';
import { useAccent } from '@/theme/AccentContext';
import { Theme } from '@/theme/theme';
import type { FoodLogsByDate } from '@/types/food';
import type { UserProfile, WeightEntry } from '@/types/profile';
import type { WorkoutLogsByDate } from '@/types/workout';

export default function ProgressScreen() {
  const { accent, accentSoft } = useAccent();
  const [weights, setWeights] = useState<WeightEntry[]>([]);
  const [foodTotals, setFoodTotals] = useState<{ date: string; calories: number; protein: number }[]>([]);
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
        getItem<FoodLogsByDate>(STORAGE_KEYS.FOOD_LOGS),
      ]).then(([savedWeights, savedPlan, savedWorkouts, savedFoods]) => {
        if (!active) return;
        const sorted = [...(savedWeights ?? [])].sort((a, b) =>
          a.date.localeCompare(b.date)
        );
        setWeights(sorted);
        if (sorted.length > 0) {
          setNewWeight(String(sorted[sorted.length - 1].weightKg));
        }
        const foodRows = Object.entries(savedFoods ?? {})
          .map(([d, list]) => {
            const eaten = list.filter((e) => e.eaten === true);
            return {
              date: d,
              calories: Math.round(eaten.reduce((s, e) => s + e.calories, 0)),
              protein: Math.round(eaten.reduce((s, e) => s + e.protein, 0)),
            };
          })
          .filter((r) => r.calories > 0)
          .sort((a, b) => a.date.localeCompare(b.date))
          .slice(-7);
        setFoodTotals(foodRows);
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
    setSavedMsg(true);
    setTimeout(() => setSavedMsg(false), 1500);
  };

  const handleDeleteEntry = async (date: string) => {
    const next = weights.filter((w) => w.date !== date);
    setWeights(next);
    await setItem(STORAGE_KEYS.WEIGHT_LOGS, next);
  };

  const stepWeight = (delta: number) => {
    const cur = Number(newWeight) || latestWeight || 70;
    const next = Math.max(30, Math.min(250, Math.round((cur + delta) * 10) / 10));
    setNewWeight(String(next));
  };

  const recent = weights.slice(-8);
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
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.container}
      keyboardShouldPersistTaps="handled">
      {/* Top 3 Glass Stat Cards */}
      <Reveal style={styles.statsRow}>
        <GlassCard style={styles.statCard}>
          <View style={[styles.statIcon, { backgroundColor: accentSoft }]}>
            <Ionicons name="flame" size={18} color={accent} />
          </View>
          <CountUp value={streak} style={[styles.statVal, { color: accent }]} />
          <Text style={styles.statLbl}>Streak</Text>
        </GlassCard>

        <GlassCard style={styles.statCard}>
          <View style={[styles.statIcon, { backgroundColor: accentSoft }]}>
            <Ionicons name="checkmark-done" size={18} color={accent} />
          </View>
          <CountUp value={daysDone} style={[styles.statVal, { color: accent }]} />
          <Text style={styles.statLbl}>Days Done</Text>
        </GlassCard>

        <GlassCard style={styles.statCard}>
          <View style={[styles.statIcon, { backgroundColor: accentSoft }]}>
            <Ionicons name="barbell" size={18} color={accent} />
          </View>
          <CountUp value={workoutsCount} style={[styles.statVal, { color: accent }]} />
          <Text style={styles.statLbl}>Workouts</Text>
        </GlassCard>
      </Reveal>

      {/* Weight Summary */}
      <Reveal index={1}>
        <GlassCard style={styles.card}>
          <Text style={styles.cardTitle}>Weight Progress</Text>
          <View style={styles.summaryRow}>
            <View style={styles.summaryBox}>
              <Text style={styles.summaryLabel}>Start</Text>
              <Text style={styles.summaryVal}>
                {startWeight !== null ? `${startWeight} kg` : '—'}
              </Text>
            </View>
            <View style={styles.summaryBox}>
              <Text style={styles.summaryLabel}>Current</Text>
              <Text style={[styles.summaryVal, { color: accent }]}>
                {latestWeight !== null ? `${latestWeight} kg` : '—'}
              </Text>
            </View>
            <View style={styles.summaryBox}>
              <Text style={styles.summaryLabel}>Change</Text>
              <Text
                style={[
                  styles.summaryVal,
                  delta !== null && delta < 0 && { color: Theme.colors.success },
                ]}>
                {delta !== null ? `${delta > 0 ? `+${delta}` : delta} kg` : '—'}
              </Text>
            </View>
          </View>
        </GlassCard>
      </Reveal>

      {/* Log Today's Weight */}
      <Reveal index={2}>
        <GlassCard style={styles.card}>
          <Text style={styles.cardTitle}>Log Today&apos;s Weight</Text>
          <View style={styles.inputRow}>
            <PressableScale style={styles.stepBtn} onPress={() => stepWeight(-0.5)}>
              <Text style={styles.stepText}>-0.5</Text>
            </PressableScale>
            <TextInput
              style={styles.input}
              value={newWeight}
              onChangeText={setNewWeight}
              placeholder={latestWeight !== null ? `${latestWeight}` : '72.5'}
              placeholderTextColor={Theme.colors.textMuted}
              keyboardType="decimal-pad"
            />
            <PressableScale style={styles.stepBtn} onPress={() => stepWeight(0.5)}>
              <Text style={styles.stepText}>+0.5</Text>
            </PressableScale>
            <Pop trigger={savedMsg}>
              <PressableScale
                style={[
                  styles.saveBtn,
                  { backgroundColor: savedMsg ? Theme.colors.success : accent },
                ]}
                onPress={() => void handleLogWeight()}>
                <Text style={styles.saveText}>{savedMsg ? 'Saved!' : 'Save'}</Text>
              </PressableScale>
            </Pop>
          </View>
        </GlassCard>
      </Reveal>

      {/* Weight Over Time Chart */}
      <Reveal index={3}>
        <GlassCard style={styles.card}>
          <Text style={styles.cardTitle}>Weight Over Time</Text>
          {recent.length === 0 ? (
            <Text style={styles.empty}>No weight entries logged yet.</Text>
          ) : (
            <View style={styles.chart}>
              {recent.map((entry, idx) => {
                const pct = Math.max(
                  18,
                  Math.round(((entry.weightKg - minW) / range) * 100)
                );
                return (
                  <View key={entry.date} style={styles.barCol}>
                    <Text style={styles.barVal}>{entry.weightKg}</Text>
                    <View style={styles.barTrack}>
                      <GrowColumn
                        percent={pct}
                        index={idx}
                        style={[styles.barFill, { backgroundColor: accent }]}
                      />
                    </View>
                    <Text style={styles.barDate}>{entry.date.slice(5)}</Text>
                  </View>
                );
              })}
            </View>
          )}
        </GlassCard>
      </Reveal>

      {/* Calories Eaten (Last 7 Logged Days) */}
      <Reveal index={4}>
        <GlassCard style={styles.card}>
          <Text style={styles.cardTitle}>Calories Eaten (Recent)</Text>
          {foodTotals.length === 0 ? (
            <Text style={styles.empty}>No eaten meals logged yet.</Text>
          ) : (
            <View style={styles.chart}>
              {foodTotals.map((row, idx) => {
                const maxCal = Math.max(100, ...foodTotals.map((r) => r.calories));
                const pct = Math.max(14, Math.round((row.calories / maxCal) * 100));
                return (
                  <View key={row.date} style={styles.barCol}>
                    <Text style={styles.barVal}>{row.calories}</Text>
                    <View style={styles.barTrack}>
                      <GrowColumn
                        percent={pct}
                        index={idx}
                        style={[styles.barFill, { backgroundColor: Theme.colors.success }]}
                      />
                    </View>
                    <Text style={styles.barDate}>{row.date.slice(5)}</Text>
                  </View>
                );
              })}
            </View>
          )}
        </GlassCard>
      </Reveal>

      {/* History List */}
      {weights.length > 0 ? (
        <GlassCard style={styles.card}>
          <Text style={styles.cardTitle}>History</Text>
          {[...weights].reverse().slice(0, 10).map((entry) => (
            <View key={entry.date} style={styles.historyRow}>
              <Text style={styles.historyDate}>{entry.date}</Text>
              <Text style={styles.historyVal}>{entry.weightKg} kg</Text>
              <PressableScale onPress={() => void handleDeleteEntry(entry.date)} hitSlop={8}>
                <Ionicons name="trash-outline" size={16} color={Theme.colors.textMuted} />
              </PressableScale>
            </View>
          ))}
        </GlassCard>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1, backgroundColor: Theme.colors.background },
  container: {
    padding: Theme.spacing.md,
    gap: Theme.spacing.md,
    paddingBottom: Theme.spacing.xl,
  },
  statsRow: { flexDirection: 'row', gap: Theme.spacing.sm },
  statCard: {
    flex: 1,
    paddingVertical: Theme.spacing.md,
    paddingHorizontal: Theme.spacing.xs,
    alignItems: 'center',
    gap: 4,
  },
  statIcon: {
    width: 34,
    height: 34,
    borderRadius: Theme.radius.full,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 2,
  },
  statVal: { fontSize: Theme.fontSize.xl, fontWeight: '900' },
  statLbl: { fontSize: 11, color: Theme.colors.textSecondary, fontWeight: '600' },
  card: { gap: Theme.spacing.sm },
  cardTitle: { fontSize: Theme.fontSize.md, fontWeight: '800', color: Theme.colors.text },
  summaryRow: { flexDirection: 'row', gap: Theme.spacing.xs },
  summaryBox: {
    flex: 1,
    backgroundColor: Theme.colors.surfaceElevated,
    borderRadius: Theme.radius.md,
    padding: Theme.spacing.sm,
    alignItems: 'center',
    gap: 2,
  },
  summaryLabel: {
    fontSize: 10,
    color: Theme.colors.textMuted,
    textTransform: 'uppercase',
    fontWeight: '700',
  },
  summaryVal: { fontSize: Theme.fontSize.md, fontWeight: '800', color: Theme.colors.text },
  inputRow: { flexDirection: 'row', gap: Theme.spacing.xs, alignItems: 'center' },
  stepBtn: {
    backgroundColor: Theme.colors.surfaceElevated,
    borderColor: Theme.colors.border,
    borderWidth: 1,
    borderRadius: Theme.radius.md,
    paddingHorizontal: 10,
    paddingVertical: 11,
  },
  stepText: { color: Theme.colors.text, fontSize: Theme.fontSize.xs, fontWeight: '700' },
  input: {
    flex: 1,
    minWidth: 0,
    backgroundColor: Theme.colors.surfaceElevated,
    borderColor: Theme.colors.border,
    borderWidth: 1,
    borderRadius: Theme.radius.md,
    color: Theme.colors.text,
    paddingHorizontal: Theme.spacing.sm,
    paddingVertical: 10,
    fontSize: Theme.fontSize.md,
    fontWeight: '700',
    textAlign: 'center',
  },
  saveBtn: {
    borderRadius: Theme.radius.md,
    paddingHorizontal: 18,
    paddingVertical: 11,
    justifyContent: 'center',
    alignItems: 'center',
  },
  saveText: { color: Theme.colors.text, fontSize: Theme.fontSize.sm, fontWeight: '800' },
  empty: { fontSize: Theme.fontSize.xs, color: Theme.colors.textMuted },
  chart: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'center',
    gap: 10,
    height: 150,
    paddingTop: 12,
  },
  barCol: {
    flex: 1,
    maxWidth: 42,
    alignItems: 'center',
    height: '100%',
    justifyContent: 'flex-end',
    gap: 4,
  },
  barVal: { fontSize: 10, color: Theme.colors.textSecondary, fontWeight: '700' },
  barTrack: {
    width: '100%',
    flex: 1,
    backgroundColor: Theme.colors.surfaceElevated,
    borderRadius: 8,
    justifyContent: 'flex-end',
    overflow: 'hidden',
  },
  barFill: { width: '100%', borderRadius: 8 },
  barDate: { fontSize: 10, color: Theme.colors.textMuted },
  historyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 6,
    borderTopWidth: 1,
    borderTopColor: Theme.colors.border,
  },
  historyDate: { fontSize: Theme.fontSize.xs, color: Theme.colors.textSecondary },
  historyVal: { fontSize: Theme.fontSize.sm, fontWeight: '700', color: Theme.colors.text },
});
