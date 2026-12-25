import { Image } from 'expo-image';
import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Animated, Easing, Linking, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { DayCompleteModal } from '@/components/DayCompleteModal';
import { ExerciseSheet } from '@/components/ExerciseSheet';
import { GlassCard, HAS_NATIVE_LIQUID_GLASS } from '@/components/GlassCard';
import { AnimatedBar, Chevron, CountUp, PressableScale, Reveal } from '@/components/motion';
import { en } from '@/i18n/en';
import { getItem, setItem, STORAGE_KEYS } from '@/lib/storage';
import {
  addDays,
  calculateStreak,
  createInitialPlan90,
  getJourneyDay,
  getPhaseInfo,
  getTodayIso,
  type Plan90State,
} from '@/logic/plan90';
import { EXERCISE_GIFS } from '@/logic/exerciseMedia';
import { type DailyQuote, getRandomQuote } from '@/logic/quotes';
import {
  getBodyFatEligibility,
  getVShapeDay,
  VSHAPE_FOOD_RULES,
  VSHAPE_PHASES,
  VSHAPE_REFERENCES,
  type VShapeExercise,
} from '@/logic/vshape';
import { EXERCISES } from '@/logic/workout';
import { useAccent } from '@/theme/AccentContext';
import { Theme } from '@/theme/theme';
import type { FoodLogsByDate } from '@/types/food';
import type { UserProfile } from '@/types/profile';
import type { WorkoutLogsByDate } from '@/types/workout';

const TOTAL_DAYS = 90;
const USE_NATIVE_DRIVER = Platform.OS !== 'web';
const V_SHAPE_IMAGE = require('../../../assets/images/v_shape.png');
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** "2026-12-22" -> "22 Dec" */
function shortDate(iso: string): string {
  return `${Number(iso.slice(8, 10))} ${MONTHS[Number(iso.slice(5, 7)) - 1]}`;
}

function ExerciseRow({
  item,
  accent,
  onPress,
}: {
  item: VShapeExercise;
  accent: string;
  onPress: () => void;
}) {
  const ex = EXERCISES.find((e) => e.id === item.id);
  if (!ex) return null;
  return (
    <Pressable onPress={onPress} style={styles.exRow} accessibilityLabel={`How to do ${ex.name}`}>
      <Image source={EXERCISE_GIFS[ex.id]} style={styles.exThumb} contentFit="cover" />
      <View style={styles.exText}>
        <Text style={styles.exName}>{ex.name}</Text>
        <Text style={[styles.exDose, { color: accent }]}>
          {item.sets > 1 ? `${item.sets} sets × ${item.reps}` : item.reps}
        </Text>
        {item.tip ? <Text style={styles.exTip}>{item.tip}</Text> : null}
      </View>
    </Pressable>
  );
}

function DayCell({
  dayNumber,
  iso,
  heroId,
  restEmoji,
  done,
  locked,
  isToday,
  isSelected,
  accent,
  week,
  onPress,
}: {
  dayNumber: number;
  iso: string;
  heroId: string | null;
  restEmoji: string;
  done: boolean;
  locked: boolean;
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
      duration: locked ? 200 : 320,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: USE_NATIVE_DRIVER,
    }).start();
    onPress();
  };

  const rotateY = flip.interpolate({
    inputRange: [0, 0.5, 1],
    outputRange: locked ? ['0deg', '18deg', '0deg'] : ['0deg', '180deg', '360deg'],
  });

  return (
    <Pressable
      onPress={handlePress}
      accessibilityLabel={`Day ${dayNumber}, Week ${week}${locked ? ', locked' : ''}`}
      style={styles.cellOuter}>
      <Animated.View
        style={[
          styles.cell,
          done && { backgroundColor: Theme.colors.success, borderColor: Theme.colors.success },
          locked && styles.cellLocked,
          isToday && !done && !locked && { borderColor: accent, borderWidth: 2 },
          isSelected && styles.cellSelected,
          { transform: [{ perspective: 600 }, { rotateY }] },
        ]}>
        <View style={styles.cellImageWrap}>
          {heroId && EXERCISE_GIFS[heroId] ? (
            <Image
              source={EXERCISE_GIFS[heroId]}
              style={[styles.cellImage, locked && { opacity: 0.35 }]}
              contentFit="cover"
              autoplay={false}
              recyclingKey={iso}
            />
          ) : (
            <Text style={[styles.cellEmoji, locked && { opacity: 0.35 }]}>{restEmoji}</Text>
          )}
          {done ? (
            <View style={styles.cellDoneBadge}>
              <Text style={styles.cellDoneText}>✓</Text>
            </View>
          ) : locked ? (
            <View style={styles.cellLockBadge}>
              <Text style={styles.cellLockText}>🔒</Text>
            </View>
          ) : null}
        </View>
        <Text style={[styles.cellText, done && styles.cellTextDone]}>D{dayNumber}</Text>
        <Text style={styles.cellDate}>{shortDate(iso)}</Text>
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
  const [rulesOpen, setRulesOpen] = useState(false);
  const [refsOpen, setRefsOpen] = useState(false);
  const [sheetId, setSheetId] = useState<string | null>(null);
  const [lockNotice, setLockNotice] = useState<string | null>(null);
  const [celebrateDay, setCelebrateDay] = useState<number | null>(null);
  const [celebrateQuote, setCelebrateQuote] = useState<DailyQuote | null>(null);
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

    if (!exists) {
      const doneDayNum = Math.min(
        TOTAL_DAYS,
        Math.max(1, getJourneyDay(state.startDate, isoDate))
      );
      setCelebrateQuote(getRandomQuote());
      setCelebrateDay(doneDayNum);
      setLockNotice(null);
    }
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

  const todayIndex = Math.min(TOTAL_DAYS, getJourneyDay(state.startDate, today));
  const selIndex = Math.min(TOTAL_DAYS - 1, Math.max(0, getJourneyDay(state.startDate, selectedIso) - 1));
  const mission = getVShapeDay(selIndex, profile);
  const eligibility = getBodyFatEligibility(profile);
  const sheetExercise = sheetId ? (EXERCISES.find((e) => e.id === sheetId) ?? null) : null;
  const sheetItem = sheetId
    ? mission.exercises.find((m) => m.id === sheetId)
    : undefined;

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

      {/* Program header */}
      <Reveal index={1}>
        <GlassCard style={styles.card}>
          <View style={styles.heroRow}>
            <Image
              source={V_SHAPE_IMAGE}
              style={[styles.heroImage, { borderColor: accent }]}
              contentFit="cover"
              contentPosition="center"
              accessibilityLabel="V-Shape Transformation goal"
            />
            <View style={styles.heroText}>
              <Text style={styles.programKicker}>90-DAY V-SHAPE TRANSFORMATION</Text>
              <Text style={styles.programTitle}>The V-Taper Challenge</Text>
              <Text style={styles.heroMeta}>3 Phases × 30 Days</Text>
              <Text style={styles.phaseSub}>
                Day {todayIndex} of {TOTAL_DAYS} • Started {shortDate(state.startDate)}
              </Text>
              <Text style={styles.phaseSub}>
                Finishes {shortDate(addDays(state.startDate, TOTAL_DAYS - 1))}
              </Text>
            </View>
          </View>

          <View
            style={[
              styles.eligibilityBox,
              {
                borderColor:
                  eligibility.status === 'ideal'
                    ? Theme.colors.success
                    : eligibility.status === 'build_first'
                      ? Theme.colors.warning
                      : accent,
              },
            ]}>
            <Text
              style={[
                styles.eligibilityTitle,
                {
                  color:
                    eligibility.status === 'ideal'
                      ? Theme.colors.success
                      : eligibility.status === 'build_first'
                        ? Theme.colors.warning
                        : accent,
                },
              ]}>
              {eligibility.headline} ({eligibility.startingLabel})
            </Text>
            <Text style={styles.detailItem}>{eligibility.message}</Text>
          </View>

          <View style={styles.targetGrid}>
            <View style={styles.targetPill}>
              <Text style={styles.targetVal}>90</Text>
              <Text style={styles.targetLbl}>Days</Text>
            </View>
            <View style={styles.targetPill}>
              <Text style={styles.targetVal}>4</Text>
              <Text style={styles.targetLbl}>Meals/day</Text>
            </View>
            <View style={styles.targetPill}>
              <Text style={styles.targetVal}>6</Text>
              <Text style={styles.targetLbl}>Train/wk</Text>
            </View>
            <View style={styles.targetPill}>
              <Text style={styles.targetVal}>7–9h</Text>
              <Text style={styles.targetLbl}>Sleep</Text>
            </View>
          </View>
        </GlassCard>
      </Reveal>

      {/* Selected day's mission */}
      <Reveal index={2}>
        <GlassCard style={styles.card}>
          <View style={styles.phaseHeader}>
            <View style={styles.detailHeadText}>
              <Text style={styles.programKicker}>
                DAY {mission.dayNumber} • {mission.dayLabel.toUpperCase()} • {shortDate(selectedIso)} • PHASE{' '}
                {mission.phase}: {mission.phaseName.toUpperCase()}
              </Text>
              <Text style={styles.missionTitle}>
                {mission.emoji} {mission.title}
              </Text>
            </View>
          </View>
          <Text style={styles.detailItem}>{mission.focus}</Text>

          {mission.checkpoint ? (
            <View style={[styles.checkpoint, { borderColor: accent }]}>
              <Text style={styles.detailItem}>{mission.checkpoint}</Text>
            </View>
          ) : null}

          <View style={styles.detailSection}>
            <Text style={styles.detailLabel}>Daily targets (Phase {mission.phase})</Text>
            <Text style={styles.detailItem}>• Protein: {mission.targets.protein}</Text>
            <Text style={styles.detailItem}>• Calories: {mission.targets.calories}</Text>
            <Text style={styles.detailItem}>• Steps: {mission.targets.steps} / day</Text>
            <Text style={styles.detailItem}>• Water: {mission.targets.water}</Text>
            <Text style={styles.detailItem}>• Sleep: {mission.targets.sleep}</Text>
            <Text style={styles.detailItem}>• Gym: {mission.targets.gym} • Warm-up: {mission.targets.warmup}</Text>
            <Text style={styles.detailItem}>• Cardio: {mission.targets.cardio}</Text>
          </View>

          <View style={styles.detailSection}>
            <Text style={styles.detailLabel}>This phase goal</Text>
            <Text style={styles.detailItem}>{mission.weekGoal}</Text>
          </View>

          {!mission.isRest ? (
            <View style={styles.detailSection}>
              <Text style={styles.detailLabel}>Workout • {mission.rest}</Text>
              <Text style={styles.emptyDetail}>Warm up 5–10 min first. Tap any exercise to see form GIF.</Text>
              {mission.exercises.map((item, i) => (
                <ExerciseRow
                  key={`${item.id}-${i}`}
                  item={item}
                  accent={accent}
                  onPress={() => setSheetId(item.id)}
                />
              ))}
            </View>
          ) : (
            <View style={styles.detailSection}>
              <Text style={styles.detailLabel}>Recovery plan</Text>
              <Text style={styles.detailItem}>• Easy walk + 10–15 minutes mobility</Text>
              <Text style={styles.detailItem}>• No weight training today</Text>
              <Text style={styles.detailItem}>• Prepare meals & track measurements if checkpoint day</Text>
            </View>
          )}

          <View style={styles.detailSection}>
            <Text style={styles.detailLabel}>{mission.dayLabel} food plan (4 meals)</Text>
            <View style={styles.mealRow}>
              <Text style={[styles.mealTag, { color: accent }]}>Breakfast</Text>
              <Text style={styles.mealText}>{mission.meals.breakfast}</Text>
            </View>
            <View style={styles.mealRow}>
              <Text style={[styles.mealTag, { color: accent }]}>Lunch</Text>
              <Text style={styles.mealText}>{mission.meals.lunch}</Text>
            </View>
            <View style={styles.mealRow}>
              <Text style={[styles.mealTag, { color: accent }]}>Evening</Text>
              <Text style={styles.mealText}>{mission.meals.evening}</Text>
            </View>
            <View style={styles.mealRow}>
              <Text style={[styles.mealTag, { color: accent }]}>Dinner</Text>
              <Text style={styles.mealText}>{mission.meals.dinner}</Text>
            </View>
            <Text style={styles.emptyDetail}>
              Rice is measured cooked; soy, oats and besan are dry. Adjust portions to hit 120–150 g protein.
            </Text>
          </View>

          <View style={styles.detailSection}>
            <Text style={styles.detailLabel}>Coach tip</Text>
            <Text style={styles.detailItem}>💡 {mission.tip}</Text>
          </View>
        </GlassCard>
      </Reveal>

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

      {/* Locked day feedback */}
      {lockNotice ? (
        <View style={[styles.lockBanner, { borderColor: accent }]}>
          <Text style={styles.lockBannerText}>🔒 {lockNotice}</Text>
        </View>
      ) : null}

      {/* 3 Phase Calendar Grids */}
      {VSHAPE_PHASES.map((p, idx) => (
        <Reveal key={p.phase} index={idx + 3}>
          <GlassCard style={styles.card}>
            <View style={styles.phaseHeader}>
              <Text style={styles.phaseTitle}>
                Phase {p.phase}: {p.name}
              </Text>
              <Text style={styles.phaseSub}>{p.days}</Text>
            </View>
            <Text style={styles.emptyDetail}>{p.summary}</Text>
            <View style={styles.grid}>
              {Array.from({ length: p.end - p.start }, (_, i) => {
                const dayIndex = p.start + i;
                const iso = addDays(state.startDate, dayIndex);
                const prevIso = dayIndex > 0 ? addDays(state.startDate, dayIndex - 1) : null;
                const prevDone =
                  prevIso === null ||
                  state.completedDates.includes(prevIso) ||
                  (workoutLogs[prevIso]?.length ?? 0) > 0;
                const done =
                  state.completedDates.includes(iso) ||
                  (workoutLogs[iso]?.length ?? 0) > 0;
                const locked = !done && !prevDone;
                const isSelected = iso === selectedIso;
                const isToday = iso === today;
                const { week } = getPhaseInfo(dayIndex);
                const vday = getVShapeDay(dayIndex, profile);
                return (
                  <DayCell
                    key={iso}
                    dayNumber={dayIndex + 1}
                    iso={iso}
                    heroId={vday.heroId}
                    restEmoji={vday.emoji}
                    done={done}
                    locked={locked}
                    isToday={isToday}
                    isSelected={isSelected}
                    accent={accent}
                    week={week}
                    onPress={() => {
                      if (locked) {
                        setLockNotice(
                          `Complete Day ${dayIndex} first to unlock Day ${dayIndex + 1}.`
                        );
                        return;
                      }
                      setLockNotice(null);
                      setSelectedIso(iso);
                    }}
                  />
                );
              })}
            </View>
          </GlassCard>
        </Reveal>
      ))}

      {/* Food rules dropdown */}
      <GlassCard style={styles.card}>
        <Pressable style={styles.phaseHeader} onPress={() => setRulesOpen((v) => !v)}>
          <View style={styles.detailHeadText}>
            <Text style={styles.phaseTitle}>Natural Food Rules</Text>
            <Text style={styles.phaseSub}>No fat burners or steroids • Ordinary food works</Text>
          </View>
          <Chevron open={rulesOpen} />
        </Pressable>
        {rulesOpen ? (
          <View style={styles.detailSection}>
            {VSHAPE_FOOD_RULES.map((rule) => (
              <Text key={rule} style={styles.detailItem}>
                • {rule}
              </Text>
            ))}
          </View>
        ) : null}
      </GlassCard>

      {/* References & safety dropdown */}
      <GlassCard style={styles.card}>
        <Pressable style={styles.phaseHeader} onPress={() => setRefsOpen((v) => !v)}>
          <View style={styles.detailHeadText}>
            <Text style={styles.phaseTitle}>Guidelines & Safety</Text>
            <Text style={styles.phaseSub}>ACSM, ISSN, CDC & ICMR-NIN references</Text>
          </View>
          <Chevron open={refsOpen} />
        </Pressable>
        {refsOpen ? (
          <View style={styles.detailSection}>
            <Text style={styles.emptyDetail}>
              General healthy-adult program. Adapt for injuries or health conditions. Never push through pain.
            </Text>
            {VSHAPE_REFERENCES.map((ref) => (
              <Pressable key={ref.url} onPress={() => void Linking.openURL(ref.url)}>
                <Text style={[styles.refLink, { color: accent }]}>• {ref.label} ↗</Text>
              </Pressable>
            ))}
          </View>
        ) : null}
      </GlassCard>

      <ExerciseSheet
        exercise={sheetExercise}
        guide={sheetItem ? (sheetItem.sets > 1 ? `${sheetItem.sets} sets × ${sheetItem.reps}` : sheetItem.reps) : undefined}
        onClose={() => setSheetId(null)}
      />

      <DayCompleteModal
        visible={celebrateDay !== null}
        dayNumber={celebrateDay ?? 1}
        userName={userName}
        quote={celebrateQuote}
        onClose={() => {
          const finished = celebrateDay;
          setCelebrateDay(null);
          if (finished !== null && finished < TOTAL_DAYS) {
            setSelectedIso(addDays(state.startDate, finished));
          }
        }}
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
  heroRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Theme.spacing.md,
  },
  heroImage: {
    width: 108,
    height: 152,
    borderRadius: Theme.radius.md,
    borderWidth: 1.5,
    backgroundColor: Theme.colors.surfaceElevated,
  },
  heroText: {
    flex: 1,
    gap: 4,
  },
  heroMeta: {
    fontSize: Theme.fontSize.xs,
    color: Theme.colors.text,
    fontWeight: '700',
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
    aspectRatio: 0.6,
  },
  cell: {
    flex: 1,
    backgroundColor: Theme.colors.surfaceElevated,
    borderColor: Theme.colors.border,
    borderWidth: 1,
    borderRadius: Theme.radius.sm,
    alignItems: 'center',
    justifyContent: 'flex-start',
    overflow: 'hidden',
    paddingBottom: 2,
  },
  cellImageWrap: {
    width: '100%',
    aspectRatio: 1,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cellImage: {
    width: '100%',
    height: '100%',
  },
  cellEmoji: {
    fontSize: 18,
  },
  cellDoneBadge: {
    position: 'absolute',
    top: 0,
    right: 0,
    left: 0,
    bottom: 0,
    backgroundColor: 'rgba(34,197,94,0.55)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cellDoneText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '900',
  },
  cellDate: {
    fontSize: 8,
    fontWeight: '600',
    color: Theme.colors.textMuted,
  },
  programKicker: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.8,
    color: Theme.colors.textSecondary,
  },
  programTitle: {
    fontSize: Theme.fontSize.md,
    fontWeight: '900',
    color: Theme.colors.text,
  },
  missionTitle: {
    fontSize: Theme.fontSize.lg,
    fontWeight: '900',
    color: Theme.colors.text,
    marginTop: 2,
  },
  checkpoint: {
    borderWidth: 1,
    borderRadius: Theme.radius.md,
    padding: Theme.spacing.sm,
  },
  exRow: {
    flexDirection: 'row',
    gap: Theme.spacing.sm,
    alignItems: 'center',
    paddingVertical: 4,
  },
  exThumb: {
    width: 52,
    height: 52,
    borderRadius: Theme.radius.sm,
    backgroundColor: '#fff',
  },
  exText: {
    flex: 1,
    gap: 1,
  },
  exName: {
    fontSize: Theme.fontSize.sm,
    fontWeight: '800',
    color: Theme.colors.text,
  },
  exDose: {
    fontSize: Theme.fontSize.xs,
    fontWeight: '800',
  },
  exTip: {
    fontSize: 11,
    color: Theme.colors.textSecondary,
    lineHeight: 15,
  },
  cellSelected: {
    borderColor: Theme.colors.text,
    borderWidth: 2,
  },
  cellText: {
    fontSize: 10,
    fontWeight: '700',
    color: Theme.colors.textSecondary,
  },
  cellTextDone: {
    color: Theme.colors.text,
  },
  eligibilityBox: {
    borderWidth: 1,
    borderRadius: Theme.radius.md,
    padding: Theme.spacing.sm,
    gap: 4,
    backgroundColor: 'rgba(0,0,0,0.22)',
  },
  eligibilityTitle: {
    fontSize: Theme.fontSize.xs,
    fontWeight: '800',
  },
  targetGrid: {
    flexDirection: 'row',
    gap: Theme.spacing.xs,
    marginTop: 2,
  },
  targetPill: {
    flex: 1,
    backgroundColor: Theme.colors.surfaceElevated,
    borderRadius: Theme.radius.md,
    paddingVertical: 8,
    alignItems: 'center',
  },
  targetVal: {
    fontSize: Theme.fontSize.md,
    fontWeight: '900',
    color: Theme.colors.text,
  },
  targetLbl: {
    fontSize: 10,
    color: Theme.colors.textSecondary,
    fontWeight: '600',
  },
  mealRow: {
    gap: 1,
    paddingVertical: 3,
  },
  mealTag: {
    fontSize: 10,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  mealText: {
    fontSize: Theme.fontSize.xs,
    color: Theme.colors.text,
    lineHeight: 17,
  },
  refLink: {
    fontSize: Theme.fontSize.xs,
    fontWeight: '700',
    paddingVertical: 3,
  },
  cellLocked: {
    opacity: 0.72,
  },
  cellLockBadge: {
    position: 'absolute',
    top: 0,
    right: 0,
    left: 0,
    bottom: 0,
    backgroundColor: 'rgba(11,11,15,0.58)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cellLockText: {
    fontSize: 13,
  },
  lockBanner: {
    borderWidth: 1,
    borderRadius: Theme.radius.md,
    paddingHorizontal: Theme.spacing.md,
    paddingVertical: 10,
    backgroundColor: 'rgba(20, 20, 27, 0.9)',
  },
  lockBannerText: {
    fontSize: Theme.fontSize.xs,
    fontWeight: '700',
    color: Theme.colors.text,
    textAlign: 'center',
  },
});
