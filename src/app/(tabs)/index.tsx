import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Image, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { UserAvatar } from '@/components/AvatarPicker';
import { getBodyFatOption } from '@/components/BodyFatPicker';
import { CalorieRing } from '@/components/CalorieRing';
import { DrinkWaterCard } from '@/components/DrinkWaterCard';
import { GlassCard } from '@/components/GlassCard';
import { MacroBar } from '@/components/MacroBar';
import { CountUp, PressableScale, Reveal } from '@/components/motion';
import { en } from '@/i18n/en';
import { getItem, STORAGE_KEYS } from '@/lib/storage';
import { calculateTargets, getRecommendedSteps } from '@/logic/calculator';
import { getDailyQuote } from '@/logic/quotes';
import { useAccent } from '@/theme/AccentContext';
import { Theme } from '@/theme/theme';
import type { FoodLogsByDate } from '@/types/food';
import type { UserProfile } from '@/types/profile';

export default function HomeScreen() {
  const { accent, accentSoft, setGenderTheme } = useAccent();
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
        <PressableScale style={[styles.ctaBtn, { backgroundColor: accent }]} onPress={() => router.push('/onboarding')}>
          <Text style={styles.ctaText}>{en.dashboard.startOnboarding}</Text>
        </PressableScale>
      </View>
    );
  }

  const targets = calculateTargets(profile);
  const stepGoal = getRecommendedSteps(profile.goal, profile.activityLevel);
  const dailyQuote = getDailyQuote();
  const bodyFatOption = getBodyFatOption(profile.bodyFatPercent, profile.gender);

  const consumedCalories = consumed.calories;
  const consumedProtein = consumed.protein;
  const consumedCarbs = consumed.carbs;
  const consumedFat = consumed.fat;

  return (
    <SafeAreaView style={styles.scroll} edges={['top']}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.container}>
      {/* Header with Avatar & Name */}
      <Reveal style={styles.headerRow}>
        <View style={styles.userRow}>
          <UserAvatar id={profile.avatarId} size={48} borderColor={accent} />
          <View>
            <Text style={styles.greeting}>
              {en.dashboard.greeting}, {profile.name}
            </Text>
            <Text style={styles.subGreeting}>
              {profile.weightKg} kg • {profile.experienceLevel}
            </Text>
          </View>
        </View>
      </Reveal>

      {/* Daily Motivational Quote (Pure Black Card, auto-rotates daily) */}
      <Reveal index={1} style={styles.quoteCard}>
        <Text style={[styles.quoteMark, { color: accent }]}>&ldquo;</Text>
        <Text style={styles.quoteText}>{dailyQuote.quote.replace(/^[“"]|[”"]$/g, '')}</Text>
        <Text style={styles.quoteAuthor}>— {dailyQuote.author}</Text>
      </Reveal>

      {/* Calorie Ring Card */}
      <Reveal index={2}>
        <GlassCard style={styles.card}>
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
        </GlassCard>
      </Reveal>

      {/* Daily Steps Target Card */}
      <Reveal index={3}>
        <GlassCard style={styles.stepsCard}>
          <View style={styles.stepsRow}>
            <View style={[styles.stepsIconBox, { backgroundColor: accentSoft }]}>
              <Ionicons name="footsteps" size={24} color={accent} />
            </View>

            <View style={styles.stepsInfo}>
              <Text style={styles.cardTitle}>Daily Steps Target</Text>
              <Text style={styles.stepsMeta}>
                ~{stepGoal.approxKm} km / day • {profile.goal.replace('_', ' ')}
              </Text>
              <Text style={styles.stepsNote}>{stepGoal.note}</Text>
            </View>

            <View style={styles.stepsRight}>
              <CountUp value={stepGoal.steps} style={[styles.stepsNum, { color: accent }]} />
              <Text style={styles.stepsUnit}>steps</Text>
            </View>
          </View>
        </GlassCard>
      </Reveal>

      {/* Drink Water Tracker with Animation Video */}
      <Reveal index={4}>
        <DrinkWaterCard />
      </Reveal>

      {/* Body Fat Estimate Card */}
      {bodyFatOption ? (
        <Reveal index={5}>
          <GlassCard style={styles.bfCard}>
            <View style={styles.bfRow}>
              <Image
                source={bodyFatOption.image}
                style={[styles.bfThumb, { borderColor: accent }]}
                resizeMode="cover"
              />
              <View style={styles.bfInfo}>
                <Text style={styles.cardTitle}>Your Body Fat</Text>
                <Text style={[styles.bfPct, { color: accent }]}>
                  You&apos;re at {bodyFatOption.label} ({bodyFatOption.desc})
                </Text>
                <Text style={styles.stepsNote}>
                  Lean mass: {targets.leanMassKg} kg • Used for your protein & calorie targets
                </Text>
              </View>
            </View>
          </GlassCard>
        </Reveal>
      ) : null}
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
  stepsCard: {
    paddingVertical: Theme.spacing.md,
  },
  stepsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Theme.spacing.sm,
  },
  stepsIconBox: {
    width: 46,
    height: 46,
    borderRadius: Theme.radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepsInfo: {
    flex: 1,
    gap: 2,
  },
  stepsRight: {
    alignItems: 'flex-end',
  },
  stepsNum: {
    fontSize: Theme.fontSize.lg,
    fontWeight: '900',
  },
  stepsUnit: {
    fontSize: 10,
    fontWeight: '700',
    color: Theme.colors.textSecondary,
    textTransform: 'uppercase',
  },
  stepsMeta: {
    fontSize: Theme.fontSize.xs,
    fontWeight: '700',
    color: Theme.colors.textSecondary,
    textTransform: 'capitalize',
  },
  stepsNote: {
    fontSize: 11,
    color: Theme.colors.textMuted,
    lineHeight: 15,
  },
  quoteCard: {
    backgroundColor: '#000000',
    borderColor: '#1E1E28',
    borderWidth: 1,
    borderRadius: Theme.radius.lg,
    padding: Theme.spacing.md,
    gap: 4,
  },
  quoteMark: {
    fontSize: 28,
    fontWeight: '900',
    lineHeight: 28,
  },
  quoteText: {
    fontSize: Theme.fontSize.sm,
    fontWeight: '600',
    color: Theme.colors.text,
    lineHeight: 20,
  },
  quoteAuthor: {
    fontSize: Theme.fontSize.xs,
    color: Theme.colors.textSecondary,
    textAlign: 'right',
    marginTop: 2,
  },
  bfCard: {
    padding: Theme.spacing.sm,
  },
  bfRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Theme.spacing.md,
  },
  bfThumb: {
    width: 64,
    height: 76,
    borderRadius: Theme.radius.md,
    borderWidth: 1.5,
  },
  bfInfo: {
    flex: 1,
    gap: 3,
  },
  bfPct: {
    fontSize: Theme.fontSize.sm,
    fontWeight: '800',
  },
});
