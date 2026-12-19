import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { getAvatarById } from '@/components/AvatarPicker';
import { CalorieRing } from '@/components/CalorieRing';
import { MacroBar } from '@/components/MacroBar';
import { en } from '@/i18n/en';
import { getItem, STORAGE_KEYS } from '@/lib/storage';
import { calculateTargets, getRecommendedSteps } from '@/logic/calculator';
import { useAccent } from '@/theme/AccentContext';
import { Theme } from '@/theme/theme';
import type { FoodLogsByDate } from '@/types/food';
import type { UserProfile } from '@/types/profile';

export default function HomeScreen() {
  const { accent, setGenderTheme } = useAccent();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [consumed, setConsumed] = useState({ calories: 0, protein: 0, carbs: 0, fat: 0 });
  const [loaded, setLoaded] = useState(false);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      const today = new Date().toISOString().slice(0, 10);
      Promise.all([
        getItem<UserProfile>(STORAGE_KEYS.PROFILE),
        getItem<FoodLogsByDate>(STORAGE_KEYS.FOOD_LOGS),
      ]).then(([data, foodLogs]) => {
        if (!active) return;
        setProfile(data);
        if (data?.gender) setGenderTheme(data.gender);
        const entries = foodLogs?.[today] ?? [];
        const sum = entries
          .filter((e) => e.eaten === true)
          .reduce(
            (acc, e) => ({
              calories: acc.calories + e.calories,
              protein: acc.protein + e.protein,
              carbs: acc.carbs + e.carbs,
              fat: acc.fat + e.fat,
            }),
            { calories: 0, protein: 0, carbs: 0, fat: 0 }
          );
        setConsumed({
          calories: Math.round(sum.calories),
          protein: Math.round(sum.protein),
          carbs: Math.round(sum.carbs),
          fat: Math.round(sum.fat),
        });
        setLoaded(true);
      });
      return () => {
        active = false;
      };
      }, [setGenderTheme])
    );

  if (!loaded) {
    return (
      <View style={styles.centerEmpty}>
        <Text style={styles.emptyText}>{en.common.loading}</Text>
      </View>
    );
  }

  if (!profile) {
    return (
      <View style={styles.centerEmpty}>
        <Text style={styles.emptyText}>{en.dashboard.noProfile}</Text>
        <Pressable style={styles.ctaBtn} onPress={() => router.push('/onboarding')}>
          <Text style={styles.ctaText}>{en.dashboard.startOnboarding}</Text>
        </Pressable>
      </View>
    );
  }

  const targets = calculateTargets(profile);
  const stepGoal = getRecommendedSteps(profile.goal, profile.activityLevel);
  const avatar = getAvatarById(profile.avatarId ?? 'flame');

  const consumedCalories = consumed.calories;
  const consumedProtein = consumed.protein;
  const consumedCarbs = consumed.carbs;
  const consumedFat = consumed.fat;

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.container}>
      {/* Header with Avatar & Name */}
      <View style={styles.headerRow}>
        <View style={styles.userRow}>
          <View
            style={[
              styles.avatar,
              { borderColor: avatar.color, backgroundColor: `${avatar.color}22` },
            ]}>
            <Ionicons name={avatar.icon} size={24} color={avatar.color} />
          </View>
          <View>
            <Text style={styles.greeting}>
              {en.dashboard.greeting}, {profile.name}
            </Text>
            <Text style={styles.subGreeting}>
              {profile.weightKg} kg • {profile.experienceLevel}
            </Text>
          </View>
        </View>
      </View>

      {/* Calorie Ring Card */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>{en.dashboard.dailyTargetsTitle}</Text>
        <View style={styles.ringWrap}>
          <CalorieRing
            consumed={consumedCalories}
            target={targets.targetCalories}
          />
        </View>

        <View style={styles.macros}>
          <MacroBar
            label={en.dashboard.protein}
            consumed={consumedProtein}
            target={targets.proteinG}
            color={accent}
          />
          <MacroBar
            label={en.dashboard.carbs}
            consumed={consumedCarbs}
            target={targets.carbsG}
            color={Theme.colors.success}
          />
          <MacroBar
            label={en.dashboard.fat}
            consumed={consumedFat}
            target={targets.fatG}
            color={Theme.colors.warning}
          />
        </View>
      </View>

      {/* Daily Steps Target Card */}
      <View style={styles.card}>
        <View style={styles.stepsHead}>
          <View style={styles.stepsTitleRow}>
            <Ionicons name="footsteps" size={18} color={accent} />
            <Text style={styles.cardTitle}>Daily Steps Target</Text>
          </View>
          <Text style={[styles.stepsNum, { color: accent }]}>
            {stepGoal.steps.toLocaleString()}
          </Text>
        </View>
        <Text style={styles.stepsMeta}>
          ~{stepGoal.approxKm} km / day • For {profile.goal.replace('_', ' ')}
        </Text>
        <Text style={styles.formulaNote}>{stepGoal.note}</Text>
      </View>

      {/* Formula & Stats Breakdown */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>{en.dashboard.breakdownTitle}</Text>

        <View style={styles.statGrid}>
          <View style={styles.statBox}>
            <Text style={styles.statLabel}>{en.dashboard.leanMass}</Text>
            <Text style={styles.statValue}>{targets.leanMassKg} kg</Text>
          </View>
          <View style={styles.statBox}>
            <Text style={styles.statLabel}>{en.dashboard.bmr}</Text>
            <Text style={styles.statValue}>{targets.bmr} kcal</Text>
          </View>
          <View style={styles.statBox}>
            <Text style={styles.statLabel}>{en.dashboard.tdee}</Text>
            <Text style={styles.statValue}>{targets.tdee} kcal</Text>
          </View>
        </View>

        <Text style={styles.formulaNote}>
          {targets.formulaUsed === 'katch_mcardle'
            ? en.dashboard.formulaKatch
            : en.dashboard.formulaMifflin}
        </Text>
        {targets.safetyFloorApplied ? (
          <Text style={styles.floorNote}>{en.dashboard.safetyFloorNote}</Text>
        ) : null}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: {
    flex: 1,
    backgroundColor: Theme.colors.background,
  },
  container: {
    padding: Theme.spacing.lg,
    gap: Theme.spacing.md,
    paddingBottom: Theme.spacing.xl,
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
  ctaBtn: {
    backgroundColor: Theme.colors.accent,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: Theme.radius.md,
  },
  ctaText: {
    color: Theme.colors.text,
    fontWeight: '700',
    fontSize: Theme.fontSize.md,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  userRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Theme.spacing.sm,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: Theme.radius.full,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  greeting: {
    fontSize: Theme.fontSize.lg,
    fontWeight: '800',
    color: Theme.colors.text,
  },
  subGreeting: {
    fontSize: Theme.fontSize.xs,
    color: Theme.colors.textSecondary,
    textTransform: 'capitalize',
  },
  editBtn: {
    backgroundColor: Theme.colors.surface,
    borderColor: Theme.colors.border,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: Theme.radius.full,
  },
  editBtnText: {
    color: Theme.colors.textSecondary,
    fontSize: Theme.fontSize.xs,
    fontWeight: '700',
  },
  card: {
    backgroundColor: Theme.colors.surface,
    borderColor: Theme.colors.border,
    borderWidth: 1,
    borderRadius: Theme.radius.lg,
    padding: Theme.spacing.md,
    gap: Theme.spacing.md,
  },
  cardTitle: {
    fontSize: Theme.fontSize.md,
    fontWeight: '800',
    color: Theme.colors.text,
  },
  ringWrap: {
    alignItems: 'center',
    paddingVertical: Theme.spacing.xs,
  },
  macros: {
    gap: Theme.spacing.sm,
  },
  statGrid: {
    flexDirection: 'row',
    gap: Theme.spacing.sm,
  },
  statBox: {
    flex: 1,
    backgroundColor: Theme.colors.surfaceElevated,
    borderRadius: Theme.radius.md,
    padding: Theme.spacing.sm,
    alignItems: 'center',
    gap: 2,
  },
  statLabel: {
    fontSize: Theme.fontSize.xs,
    color: Theme.colors.textSecondary,
  },
  statValue: {
    fontSize: Theme.fontSize.md,
    fontWeight: '800',
    color: Theme.colors.text,
  },
  formulaNote: {
    fontSize: Theme.fontSize.xs,
    color: Theme.colors.textMuted,
    textAlign: 'center',
  },
  floorNote: {
    fontSize: Theme.fontSize.xs,
    color: Theme.colors.warning,
    textAlign: 'center',
    fontWeight: '600',
  },
  stepsHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  stepsTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  stepsNum: {
    fontSize: Theme.fontSize.xl,
    fontWeight: '900',
  },
  stepsMeta: {
    fontSize: Theme.fontSize.xs,
    fontWeight: '700',
    color: Theme.colors.textSecondary,
    textTransform: 'capitalize',
  },
});
