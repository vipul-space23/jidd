import { Image } from 'expo-image';
import { useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  type ScrollViewInstance,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { DayCompleteModal } from '@/components/DayCompleteModal';
import { ExerciseSheet } from '@/components/ExerciseSheet';
import { GlassCard } from '@/components/GlassCard';
import { AnimatedBar, Chevron, CountUp, PressableScale, Reveal } from '@/components/motion';
import { en } from '@/i18n/en';
import { EXERCISE_GIFS } from '@/logic/exerciseMedia';
import {
  addDays,
  calculateStreak,
  createInitialPlan90,
  getJourneyDay,
  getPhaseInfo,
  getTodayIso,
  type Plan90State,
} from '@/logic/plan90';
import { type DailyQuote, getRandomQuote } from '@/logic/quotes';
import {
  getVShapeDay,
  VSHAPE_FOOD_RULES,
  VSHAPE_PHASES,
  VSHAPE_REFERENCES,
  type VShapeExercise,
} from '@/logic/vshape';
import { EXERCISES } from '@/logic/workout';
import { getItem, setItem, STORAGE_KEYS } from '@/lib/storage';
import { useAccent } from '@/theme/AccentContext';
import { Theme } from '@/theme/theme';
import type { FoodLogsByDate } from '@/types/food';
import type { UserProfile } from '@/types/profile';
import type { WorkoutLogsByDate } from '@/types/workout';

const TOTAL_DAYS = 90;
const USE_NATIVE_DRIVER = Platform.OS !== 'web';
const V_SHAPE_IMAGE = require('../../../assets/images/v_shape.png');
const BF_MALE_20 = require('../../../assets/images/bodyfat/bf-20.jpg');
const BF_MALE_14 = require('../../../assets/images/bodyfat/bf-15.jpg');
const BF_FEMALE_20 = require('../../../assets/images/bodyfat/bf-f-20.jpg');
const BF_FEMALE_14 = require('../../../assets/images/bodyfat/bf-f-15.jpg');
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const ACHIEVEMENTS = [
  { icon: '💪', title: 'Broader V-Taper', sub: 'Wider lats & capped shoulders' },
  { icon: '🔥', title: 'Leaner Waist', sub: 'Tighter midsection & abs' },
  { icon: '📈', title: 'Real Strength', sub: 'Progressive overload across 3 phases' },
  { icon: '🥗', title: 'Natural Fuel', sub: '100% home-cooked Indian meals' },
];

const TUTORIAL_STEPS = [
  {
    step: '01',
    title: 'Unlock Day by Day',
    body: 'Day 1 starts open. Log your workout or tap Mark Done to unlock tomorrow.',
  },
  {
    step: '02',
    title: '6 Train + 1 Recovery',
    body: 'Train Mon–Sat with guided GIFs & reps. Sunday is easy walk, mobility & meal prep.',
  },
  {
    step: '03',
    title: '4 Natural Meals',
    body: 'Follow the daily Indian meal rotation. No fat burners or steroids required.',
  },
  {
    step: '04',
    title: 'Daily Targets',
    body: 'Hit 8–10k steps, 2.5–3 L water, 7–9 hrs sleep & 120–150 g protein daily.',
  },
];

const DISCIPLINE_LINES = [
  'Missed days do not skip ahead. Discipline starts from today.',
  'Champions do not negotiate with excuses. Mark today done.',
  'One day off can turn into a week. Get back on discipline now.',
  'Habits are built slowly by showing up even when you do not feel like it.',
];

/** "2026-12-22" -> "22 Dec" */
function shortDate(iso: string): string {
  return `${Number(iso.slice(8, 10))} ${MONTHS[Number(iso.slice(5, 7)) - 1]}`;
}

function StepDots({ step, total, accent }: { step: number; total: number; accent: string }) {
  return (
    <View style={styles.dotsRow}>
      {Array.from({ length: total }, (_, i) => (
        <View
          key={i}
          style={[
            styles.dot,
            i === step ? { width: 22, backgroundColor: accent } : styles.dotInactive,
          ]}
        />
      ))}
    </View>
  );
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
  const { accent, accentSoft } = useAccent();
  const scrollRef = useRef<ScrollViewInstance>(null);

  const [state, setState] = useState<Plan90State>(createInitialPlan90);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [workoutLogs, setWorkoutLogs] = useState<WorkoutLogsByDate>({});
  const [foodLogs, setFoodLogs] = useState<FoodLogsByDate>({});

  // Pre-start one-screen-at-a-time wizard: 0=Intro, 1=BodyFat, 2=Tutorial, 3=Ready
  const [introStep, setIntroStep] = useState<0 | 1 | 2 | 3>(0);

  // Active challenge view: calendar overview vs inside a specific day
  const [selectedIso, setSelectedIso] = useState<string>(getTodayIso);
  const [viewingDay, setViewingDay] = useState(false);
  const [openPhase, setOpenPhase] = useState<number>(1);
  const [reportOpen, setReportOpen] = useState(false);
  const [rulesOpen, setRulesOpen] = useState(false);
  const [refsOpen, setRefsOpen] = useState(false);
  const [sheetId, setSheetId] = useState<string | null>(null);
  const [lockNotice, setLockNotice] = useState<string | null>(null);
  const [celebrateDay, setCelebrateDay] = useState<number | null>(null);
  const [celebrateQuote, setCelebrateQuote] = useState<DailyQuote | null>(null);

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
          const firstOpenIdx = Math.min(TOTAL_DAYS - 1, saved.completedDates.length);
          setSelectedIso(addDays(saved.startDate, firstOpenIdx));
          setOpenPhase(getPhaseInfo(firstOpenIdx).phase);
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

  const scrollTop = () => scrollRef.current?.scrollTo({ y: 0, animated: true });

  const goIntroStep = (step: 0 | 1 | 2 | 3) => {
    setIntroStep(step);
    scrollTop();
  };

  const isDayDone = (iso: string) =>
    state.completedDates.includes(iso) || (workoutLogs[iso]?.length ?? 0) > 0;

  const hasStarted = Boolean(state.started) || state.completedDates.length > 0;

  // Find the first incomplete day (user stays on Day 1 until Day 1 is marked done)
  let currentDayIndex = 0;
  for (let i = 0; i < TOTAL_DAYS; i++) {
    if (!isDayDone(addDays(state.startDate, i))) {
      currentDayIndex = i;
      break;
    }
    if (i === TOTAL_DAYS - 1) currentDayIndex = TOTAL_DAYS - 1;
  }

  const today = getTodayIso();
  const currentDayIso = addDays(state.startDate, currentDayIndex);
  const currentDayNumber = currentDayIndex + 1;
  const missedDay = hasStarted && !isDayDone(currentDayIso) && today > currentDayIso;
  const disciplineLine =
    DISCIPLINE_LINES[(currentDayIndex + Number(today.slice(-2))) % DISCIPLINE_LINES.length];

  const handleConfirmStart = async () => {
    const startDate = state.completedDates.length > 0 ? state.startDate : today;
    const next: Plan90State = { ...state, startDate, started: true };
    setState(next);
    setSelectedIso(startDate);
    setOpenPhase(1);
    setViewingDay(false);
    setLockNotice(null);
    await setItem(STORAGE_KEYS.PLAN_90_DAYS, next);
    scrollTop();
  };

  const toggleDate = async (isoDate: string) => {
    const exists = state.completedDates.includes(isoDate);
    const nextDates = exists
      ? state.completedDates.filter((d) => d !== isoDate)
      : [...state.completedDates, isoDate];
    const next: Plan90State = { ...state, started: true, completedDates: nextDates };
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

  const userName = profile?.name?.trim() || 'Bro';
  const isFemale = profile?.gender === 'female';
  const bfPct = profile?.bodyFatPercent ?? null;
  const isOutsideTargetRange = bfPct === null || bfPct > 20 || bfPct < 14;

  // ==================== BEFORE START: 1-SCREEN-AT-A-TIME WIZARD ====================
  if (!hasStarted) {
    return (
      <ScrollView ref={scrollRef} style={styles.scroll} contentContainerStyle={styles.container}>
        <StepDots step={introStep} total={4} accent={accent} />

        {/* SCREEN 1: V-Taper Challenge + 4 Cards + Rules & Safety + Start Button */}
        {introStep === 0 ? (
          <Reveal key="intro-0" index={0} style={styles.wizardStack}>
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
                  <Text style={[styles.programKicker, { color: accent }]}>
                    90-DAY V-SHAPE TRANSFORMATION
                  </Text>
                  <Text style={styles.introTitleLeft}>The V-Taper Challenge</Text>
                  <Text style={styles.heroMeta}>3 Phases × 30 Days</Text>
                  <Text style={styles.phaseSub}>90 Days • 4 Meals/day • 6 Train/wk</Text>
                </View>
              </View>

              <View style={styles.achieveGrid}>
                {ACHIEVEMENTS.map((a) => (
                  <View key={a.title} style={styles.achieveCard}>
                    <Text style={styles.achieveEmoji}>{a.icon}</Text>
                    <Text style={styles.achieveTitle}>{a.title}</Text>
                    <Text style={styles.achieveSub}>{a.sub}</Text>
                  </View>
                ))}
              </View>
            </GlassCard>

            {/* Natural Food Rules (shown ONLY before start) */}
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

            {/* Guidelines & Safety (shown ONLY before start) */}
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

            <PressableScale
              onPress={() => goIntroStep(1)}
              style={[styles.startBtn, { backgroundColor: accent }]}>
              <Text style={styles.startBtnText}>Start Challenge →</Text>
            </PressableScale>
          </Reveal>
        ) : null}

        {/* SCREEN 2: Body Fat Conversion (20% -> 14%) */}
        {introStep === 1 ? (
          <Reveal key="intro-1" index={0} style={styles.wizardStack}>
            <GlassCard style={[styles.card, { borderColor: accent }]}>
              <Text style={[styles.programKicker, { color: accent, textAlign: 'center' }]}>
                STEP 1 OF 3 • TRANSFORMATION
              </Text>
              <Text style={styles.introTitle}>20% → 14% Body Fat</Text>
              <Text style={styles.introSub}>
                Natural fat loss & V-taper muscle gain over 90 disciplined days.
              </Text>

              <View style={styles.transformRow}>
                <View style={styles.transformCard}>
                  <Image
                    source={isFemale ? BF_FEMALE_20 : BF_MALE_20}
                    style={styles.transformImg}
                    contentFit="cover"
                  />
                  <Text style={styles.transformTag}>START</Text>
                  <Text style={styles.transformPct}>20% Fat</Text>
                </View>

                <View style={[styles.arrowCircle, { backgroundColor: accentSoft, borderColor: accent }]}>
                  <Text style={[styles.arrowText, { color: accent }]}>→</Text>
                </View>

                <View style={[styles.transformCard, { borderColor: accent, borderWidth: 1.5 }]}>
                  <Image
                    source={isFemale ? BF_FEMALE_14 : BF_MALE_14}
                    style={styles.transformImg}
                    contentFit="cover"
                  />
                  <Text style={[styles.transformTag, { color: accent }]}>GOAL</Text>
                  <Text style={[styles.transformPct, { color: accent }]}>14% Fat</Text>
                </View>
              </View>

              <View style={styles.profileNoteBox}>
                <Text style={styles.profileNoteTitle}>
                  From your profile: {bfPct ? `~${bfPct}% body fat` : 'Body fat not set'}
                </Text>
                <Text style={styles.profileNoteBody}>
                  {isOutsideTargetRange
                    ? 'Even if your body fat is higher or outside 14–20%, this 90-day system will definitely create crazy visible changes — faster fat loss, sharper shape, and a better-looking physique.'
                    : 'Your body fat is right in the sweet spot! Follow the 90 days consistently to get lean, sharp, and build a crazy V-taper.'}
                </Text>
              </View>
            </GlassCard>

            <View style={styles.navRow}>
              <PressableScale style={styles.backBtn} onPress={() => goIntroStep(0)}>
                <Text style={styles.backBtnText}>← Back</Text>
              </PressableScale>
              <PressableScale
                style={[styles.nextBtn, { backgroundColor: accent }]}
                onPress={() => goIntroStep(2)}>
                <Text style={styles.startBtnText}>Next: Tutorial →</Text>
              </PressableScale>
            </View>
          </Reveal>
        ) : null}

        {/* SCREEN 3: 90-Day Challenge Tutorial */}
        {introStep === 2 ? (
          <Reveal key="intro-2" index={0} style={styles.wizardStack}>
            <GlassCard style={styles.card}>
              <Text style={[styles.programKicker, { color: accent, textAlign: 'center' }]}>
                STEP 2 OF 3 • HOW IT WORKS
              </Text>
              <Text style={styles.introTitle}>90-Day Challenge Tutorial</Text>
              <Text style={styles.introSub}>
                Four simple rules every day — zero guessing, pure consistency.
              </Text>

              <View style={styles.tutorialGrid}>
                {TUTORIAL_STEPS.map((t) => (
                  <View key={t.step} style={styles.tutorialCard}>
                    <Text style={[styles.tutorialNum, { color: accent }]}>{t.step}</Text>
                    <Text style={styles.tutorialTitle}>{t.title}</Text>
                    <Text style={styles.tutorialBody}>{t.body}</Text>
                  </View>
                ))}
              </View>
            </GlassCard>

            <View style={styles.navRow}>
              <PressableScale style={styles.backBtn} onPress={() => goIntroStep(1)}>
                <Text style={styles.backBtnText}>← Back</Text>
              </PressableScale>
              <PressableScale
                style={[styles.nextBtn, { backgroundColor: accent }]}
                onPress={() => goIntroStep(3)}>
                <Text style={styles.startBtnText}>Next →</Text>
              </PressableScale>
            </View>
          </Reveal>
        ) : null}

        {/* SCREEN 4: Are You Ready Bro? Confirm Profile Stats & Launch */}
        {introStep === 3 ? (
          <Reveal key="intro-3" index={0} style={styles.wizardStack}>
            <GlassCard style={[styles.card, { borderColor: accent }]}>
              <Text style={[styles.programKicker, { color: accent, textAlign: 'center' }]}>
                STEP 3 OF 3 • FINAL CHECK
              </Text>
              <Text style={styles.introTitle}>Are You Ready, {userName}?</Text>
              <Text style={styles.introSub}>
                Confirm your starting stats from your profile. Day 1 unlocks right now.
              </Text>

              <View style={styles.confirmGrid}>
                <View style={styles.confirmBox}>
                  <Text style={[styles.confirmVal, { color: accent }]}>
                    {profile?.weightKg ? `${profile.weightKg} kg` : '—'}
                  </Text>
                  <Text style={styles.confirmLbl}>Weight</Text>
                </View>
                <View style={styles.confirmBox}>
                  <Text style={styles.confirmVal}>
                    {profile?.heightCm ? `${profile.heightCm} cm` : '—'}
                  </Text>
                  <Text style={styles.confirmLbl}>Height</Text>
                </View>
                <View style={styles.confirmBox}>
                  <Text style={styles.confirmVal}>
                    {bfPct ? `~${bfPct}%` : '—'}
                  </Text>
                  <Text style={styles.confirmLbl}>Body Fat</Text>
                </View>
              </View>

              <View style={styles.profileNoteBox}>
                <Text style={styles.profileNoteTitle}>Promise to yourself</Text>
                <Text style={styles.profileNoteBody}>
                  If you miss a day, you stay on that same day until you mark it done. No shortcuts — just 90 honest days to transform your body.
                </Text>
              </View>
            </GlassCard>

            <View style={styles.navRow}>
              <PressableScale style={styles.backBtn} onPress={() => goIntroStep(2)}>
                <Text style={styles.backBtnText}>← Back</Text>
              </PressableScale>
              <PressableScale
                style={[styles.nextBtn, { backgroundColor: accent }]}
                onPress={() => void handleConfirmStart()}>
                <Text style={styles.startBtnText}>Let&apos;s Go • Day 1 →</Text>
              </PressableScale>
            </View>
          </Reveal>
        ) : null}
      </ScrollView>
    );
  }

  // ==================== AFTER START: ACTIVE 90-DAY CHALLENGE ====================
  const streak = calculateStreak(state.completedDates);
  const completedCount = state.completedDates.length;
  const selWorkout = workoutLogs[selectedIso] ?? [];
  const selFoods = (foodLogs[selectedIso] ?? []).filter((f) => f.eaten === true);
  const selFoodKcal = Math.round(selFoods.reduce((s, f) => s + f.calories, 0));
  const selFoodPro = Math.round(selFoods.reduce((s, f) => s + f.protein, 0));
  const selDone = state.completedDates.includes(selectedIso);
  const hasActivity = selDone || selWorkout.length > 0 || selFoods.length > 0;
  const selIndex = Math.min(
    TOTAL_DAYS - 1,
    Math.max(0, getJourneyDay(state.startDate, selectedIso) - 1)
  );
  const mission = getVShapeDay(selIndex, profile);
  const sheetExercise = sheetId ? (EXERCISES.find((e) => e.id === sheetId) ?? null) : null;
  const sheetItem = sheetId ? mission.exercises.find((m) => m.id === sheetId) : undefined;

  // -------------------- INSIDE A DAY (all details for Day X) --------------------
  if (viewingDay) {
    return (
      <ScrollView ref={scrollRef} style={styles.scroll} contentContainerStyle={styles.container}>
        <PressableScale
          onPress={() => {
            setViewingDay(false);
            scrollTop();
          }}
          style={styles.backToCalBtn}>
          <Text style={[styles.backToCalText, { color: accent }]}>← Back to Calendar</Text>
        </PressableScale>

        <GlassCard style={styles.card}>
          <View style={styles.phaseHeader}>
            <View style={styles.detailHeadText}>
              <Text style={[styles.programKicker, { color: accent }]}>
                DAY {mission.dayNumber} • {mission.dayLabel.toUpperCase()} • {shortDate(selectedIso)}
              </Text>
              <Text style={styles.missionTitle}>
                {mission.emoji} {mission.title}
              </Text>
              <Text style={styles.phaseSub}>
                Phase {mission.phase}: {mission.phaseName}
              </Text>
            </View>
            <PressableScale
              onPress={() => void toggleDate(selectedIso)}
              style={[
                styles.markChip,
                { backgroundColor: selDone ? Theme.colors.success : accent },
              ]}>
              <Text style={styles.markChipText}>{selDone ? 'Done ✓' : 'Mark Done'}</Text>
            </PressableScale>
          </View>

          <Text style={styles.detailItem}>{mission.focus}</Text>

          {mission.checkpoint ? (
            <View style={[styles.checkpoint, { borderColor: accent }]}>
              <Text style={styles.detailItem}>{mission.checkpoint}</Text>
            </View>
          ) : null}

          {/* 1. Daily Targets */}
          <View style={styles.detailSection}>
            <Text style={styles.detailLabel}>1. Daily Targets</Text>
            <View style={styles.dailyTargetsGrid}>
              <View style={styles.dtPill}>
                <Text style={[styles.dtVal, { color: accent }]}>{mission.targets.protein}</Text>
                <Text style={styles.dtLbl}>Protein</Text>
              </View>
              <View style={styles.dtPill}>
                <Text style={styles.dtVal}>{mission.targets.calories}</Text>
                <Text style={styles.dtLbl}>Calories</Text>
              </View>
              <View style={styles.dtPill}>
                <Text style={styles.dtVal}>{mission.targets.steps}</Text>
                <Text style={styles.dtLbl}>Steps</Text>
              </View>
              <View style={styles.dtPill}>
                <Text style={styles.dtVal}>{mission.targets.water}</Text>
                <Text style={styles.dtLbl}>Water</Text>
              </View>
              <View style={styles.dtPill}>
                <Text style={styles.dtVal}>{mission.targets.sleep}</Text>
                <Text style={styles.dtLbl}>Sleep</Text>
              </View>
              <View style={styles.dtPill}>
                <Text style={styles.dtVal}>{mission.targets.gym}</Text>
                <Text style={styles.dtLbl}>Gym</Text>
              </View>
            </View>
            <Text style={styles.emptyDetail}>
              Warm-up: {mission.targets.warmup} • Cardio: {mission.targets.cardio}
            </Text>
          </View>

          {/* 2. Workout */}
          <View style={styles.detailSection}>
            <Text style={styles.detailLabel}>
              2. Workout {!mission.isRest ? `• ${mission.rest}` : ''}
            </Text>
            {!mission.isRest ? (
              <>
                <Text style={styles.emptyDetail}>
                  Warm up 5–10 min first. Tap any exercise to see form GIF.
                </Text>
                {mission.exercises.map((item, i) => (
                  <ExerciseRow
                    key={`${item.id}-${i}`}
                    item={item}
                    accent={accent}
                    onPress={() => setSheetId(item.id)}
                  />
                ))}
              </>
            ) : (
              <Text style={styles.detailItem}>
                Easy walk + 10–15 minutes mobility. No weight training today. Prep meals & recover.
              </Text>
            )}
            <View style={styles.tipBox}>
              <Text style={[styles.mealTag, { color: accent }]}>Cardio (After Workout)</Text>
              <Text style={styles.detailItem}>
                Do cardio right after lifting ({mission.targets.cardio}). Research shows moderate cardio does not cause muscle loss — it burns body fat, improves stamina, and keeps you fit.
              </Text>
            </View>
          </View>

          {/* 3. Food Plan */}
          <View style={styles.detailSection}>
            <Text style={styles.detailLabel}>3. {mission.dayLabel} Food Plan (4 Meals)</Text>
            <View style={styles.mealCard}>
              <Text style={[styles.mealTag, { color: accent }]}>Breakfast</Text>
              <Text style={styles.mealText}>{mission.meals.breakfast}</Text>
            </View>
            <View style={styles.mealCard}>
              <Text style={[styles.mealTag, { color: accent }]}>Lunch</Text>
              <Text style={styles.mealText}>{mission.meals.lunch}</Text>
            </View>
            <View style={styles.mealCard}>
              <Text style={[styles.mealTag, { color: accent }]}>Evening</Text>
              <Text style={styles.mealText}>{mission.meals.evening}</Text>
            </View>
            <View style={styles.mealCard}>
              <Text style={[styles.mealTag, { color: accent }]}>Dinner</Text>
              <Text style={styles.mealText}>{mission.meals.dinner}</Text>
            </View>
            <Text style={styles.emptyDetail}>
              Rice is measured cooked; soy, oats and besan are dry. Adjust portions to hit 120–150 g protein.
            </Text>
          </View>

          {/* 4. Coach Tip */}
          <View style={styles.detailSection}>
            <Text style={styles.detailLabel}>Coach Tip</Text>
            <View style={styles.tipBox}>
              <Text style={styles.detailItem}>💡 {mission.tip}</Text>
            </View>
          </View>
        </GlassCard>

        {/* Day Report Dropdown */}
        <GlassCard style={styles.card}>
          <Pressable style={styles.phaseHeader} onPress={() => setReportOpen((v) => !v)}>
            <View style={styles.detailHeadText}>
              <Text style={styles.phaseTitle}>
                {hasActivity ? `Hey ${userName}, aaj you made it!` : `Day ${mission.dayNumber} Report`}
              </Text>
              <Text style={styles.phaseSub}>
                {selectedIso} • {reportOpen ? 'Tap to hide' : 'Tap to view workout & food'}
              </Text>
            </View>
            <Chevron open={reportOpen} />
          </Pressable>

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

        <ExerciseSheet
          exercise={sheetExercise}
          guide={
            sheetItem
              ? sheetItem.sets > 1
                ? `${sheetItem.sets} sets × ${sheetItem.reps}`
                : sheetItem.reps
              : undefined
          }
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
              const nextIso = addDays(state.startDate, finished);
              setSelectedIso(nextIso);
              setOpenPhase(getPhaseInfo(finished).phase);
            }
          }}
        />
      </ScrollView>
    );
  }

  // -------------------- CALENDAR OVERVIEW (Phase 1 open, Phase 2 & 3 closed) --------------------
  return (
    <ScrollView ref={scrollRef} style={styles.scroll} contentContainerStyle={styles.container}>
      {/* Compact Progress Header */}
      <Reveal index={0} style={styles.statsRow}>
        <View style={styles.statCard}>
          <CountUp value={streak} style={[styles.statValue, { color: accent }]} />
          <Text style={styles.statLabel}>{en.plan.streak} ({en.plan.daysSuffix})</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={[styles.statValue, { color: accent }]}>
            {completedCount} / {TOTAL_DAYS}
          </Text>
          <Text style={styles.statLabel}>{en.plan.completed}</Text>
        </View>
      </Reveal>
      <AnimatedBar percent={Math.min(100, (completedCount / TOTAL_DAYS) * 100)} color={accent} />

      {/* Missed-Day Discipline Alert */}
      {missedDay ? (
        <Reveal index={1}>
          <GlassCard style={styles.missedCard}>
            <Text style={styles.missedTitle}>Oops! You missed Day {currentDayNumber}</Text>
            <Text style={styles.missedSub}>
              You are still on{' '}
              <Text style={{ color: Theme.colors.warning, fontWeight: '800' }}>
                Day {currentDayNumber}
              </Text>{' '}
              until you mark it done. {disciplineLine}
            </Text>
            <PressableScale
              onPress={() => {
                setSelectedIso(currentDayIso);
                setOpenPhase(getPhaseInfo(currentDayIndex).phase);
                setViewingDay(true);
                scrollTop();
              }}
              style={[styles.missedBtn, { backgroundColor: accent }]}>
              <Text style={styles.missedBtnText}>Open Day {currentDayNumber} Now →</Text>
            </PressableScale>
          </GlassCard>
        </Reveal>
      ) : null}

      {/* Locked day feedback */}
      {lockNotice ? (
        <View style={[styles.lockBanner, { borderColor: accent }]}>
          <Text style={styles.lockBannerText}>🔒 {lockNotice}</Text>
        </View>
      ) : null}

      {/* 3 Phase Accordions (Phase 1 open, Phase 2 & 3 closed by default) */}
      <View style={styles.calendarStack}>
        {VSHAPE_PHASES.map((p, idx) => {
          const isOpen = openPhase === p.phase;
          const phaseDone = Array.from({ length: p.end - p.start }, (_, i) =>
            isDayDone(addDays(state.startDate, p.start + i))
          ).filter(Boolean).length;

          return (
            <Reveal key={p.phase} index={idx + 1}>
              <GlassCard style={styles.card}>
                <Pressable
                  style={styles.phaseHeader}
                  onPress={() => setOpenPhase(isOpen ? 0 : p.phase)}>
                  <View style={styles.detailHeadText}>
                    <Text style={styles.phaseTitle}>
                      Phase {p.phase}: {p.name}
                    </Text>
                    <Text style={styles.phaseSub}>
                      {p.days} • {phaseDone} / {p.end - p.start} done
                    </Text>
                  </View>
                  <Chevron open={isOpen} />
                </Pressable>

                {isOpen ? (
                  <>
                    <Text style={styles.emptyDetail}>
                      {p.summary} Tap any unlocked day to open its full plan.
                    </Text>
                    <View style={styles.grid}>
                      {Array.from({ length: p.end - p.start }, (_, i) => {
                        const dayIndex = p.start + i;
                        const iso = addDays(state.startDate, dayIndex);
                        const prevIso = dayIndex > 0 ? addDays(state.startDate, dayIndex - 1) : null;
                        const prevDone = prevIso === null || isDayDone(prevIso);
                        const done = isDayDone(iso);
                        const locked = !done && !prevDone;
                        const isSelected = iso === selectedIso;
                        const isToday = iso === currentDayIso;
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
                              setViewingDay(true);
                              scrollTop();
                            }}
                          />
                        );
                      })}
                    </View>
                  </>
                ) : null}
              </GlassCard>
            </Reveal>
          );
        })}
      </View>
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
  wizardStack: { gap: Theme.spacing.md },
  dotsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
    paddingTop: 2,
  },
  dot: { height: 6, width: 6, borderRadius: 3 },
  dotInactive: { backgroundColor: Theme.colors.border },
  card: { gap: Theme.spacing.sm },
  introTitle: {
    fontSize: Theme.fontSize.xl,
    fontWeight: '900',
    color: Theme.colors.text,
    textAlign: 'center',
  },
  introTitleLeft: {
    fontSize: Theme.fontSize.lg,
    fontWeight: '900',
    color: Theme.colors.text,
  },
  introSub: {
    fontSize: Theme.fontSize.xs,
    color: Theme.colors.textSecondary,
    textAlign: 'center',
    lineHeight: 18,
  },
  heroRow: { flexDirection: 'row', alignItems: 'center', gap: Theme.spacing.md },
  heroImage: {
    width: 100,
    height: 138,
    borderRadius: Theme.radius.md,
    borderWidth: 1.5,
    backgroundColor: Theme.colors.surfaceElevated,
  },
  heroText: { flex: 1, gap: 4 },
  heroMeta: { fontSize: Theme.fontSize.xs, color: Theme.colors.text, fontWeight: '700' },
  achieveGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: Theme.spacing.xs },
  achieveCard: {
    width: '48.5%',
    backgroundColor: Theme.colors.surfaceElevated,
    borderRadius: Theme.radius.md,
    borderWidth: 1,
    borderColor: Theme.colors.border,
    padding: Theme.spacing.sm,
    gap: 2,
  },
  achieveEmoji: { fontSize: 18 },
  achieveTitle: { fontSize: Theme.fontSize.xs, fontWeight: '800', color: Theme.colors.text },
  achieveSub: { fontSize: 11, color: Theme.colors.textSecondary, lineHeight: 15 },
  transformRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Theme.spacing.xs,
    marginTop: 4,
  },
  transformCard: {
    flex: 1,
    backgroundColor: Theme.colors.surfaceElevated,
    borderRadius: Theme.radius.md,
    borderWidth: 1,
    borderColor: Theme.colors.border,
    overflow: 'hidden',
    alignItems: 'center',
    paddingBottom: 8,
    gap: 2,
  },
  transformImg: { width: '100%', height: 170 },
  transformTag: {
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.8,
    color: Theme.colors.textSecondary,
    marginTop: 4,
  },
  transformPct: { fontSize: Theme.fontSize.md, fontWeight: '900', color: Theme.colors.text },
  arrowCircle: {
    width: 38,
    height: 38,
    borderRadius: Theme.radius.full,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  arrowText: { fontSize: 20, fontWeight: '900' },
  profileNoteBox: {
    backgroundColor: Theme.colors.surfaceElevated,
    borderRadius: Theme.radius.md,
    borderWidth: 1,
    borderColor: Theme.colors.border,
    padding: Theme.spacing.sm,
    gap: 4,
    marginTop: 4,
  },
  profileNoteTitle: { fontSize: Theme.fontSize.xs, fontWeight: '800', color: Theme.colors.text },
  profileNoteBody: { fontSize: 12, color: Theme.colors.textSecondary, lineHeight: 18 },
  tutorialGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: Theme.spacing.xs, marginTop: 4 },
  tutorialCard: {
    width: '48.5%',
    backgroundColor: Theme.colors.surfaceElevated,
    borderRadius: Theme.radius.md,
    borderWidth: 1,
    borderColor: Theme.colors.border,
    padding: Theme.spacing.sm,
    gap: 3,
  },
  tutorialNum: { fontSize: Theme.fontSize.md, fontWeight: '900' },
  tutorialTitle: { fontSize: Theme.fontSize.xs, fontWeight: '800', color: Theme.colors.text },
  tutorialBody: { fontSize: 11, color: Theme.colors.textSecondary, lineHeight: 15 },
  confirmGrid: { flexDirection: 'row', gap: Theme.spacing.xs, marginTop: 4 },
  confirmBox: {
    flex: 1,
    backgroundColor: Theme.colors.surfaceElevated,
    borderRadius: Theme.radius.md,
    borderWidth: 1,
    borderColor: Theme.colors.border,
    paddingVertical: 14,
    alignItems: 'center',
    gap: 2,
  },
  confirmVal: { fontSize: Theme.fontSize.lg, fontWeight: '900', color: Theme.colors.text },
  confirmLbl: { fontSize: 11, fontWeight: '600', color: Theme.colors.textSecondary },
  navRow: { flexDirection: 'row', gap: Theme.spacing.sm },
  backBtn: {
    paddingHorizontal: 18,
    paddingVertical: 16,
    borderRadius: Theme.radius.md,
    borderWidth: 1,
    borderColor: Theme.colors.border,
    backgroundColor: Theme.colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backBtnText: { color: Theme.colors.text, fontSize: Theme.fontSize.sm, fontWeight: '800' },
  nextBtn: {
    flex: 1,
    borderRadius: Theme.radius.md,
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  startBtn: {
    borderRadius: Theme.radius.md,
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  startBtnText: {
    color: Theme.colors.text,
    fontSize: Theme.fontSize.md,
    fontWeight: '900',
    letterSpacing: 0.3,
  },
  backToCalBtn: { alignSelf: 'flex-start', paddingVertical: 4 },
  backToCalText: { fontSize: Theme.fontSize.sm, fontWeight: '800' },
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
  statValue: { fontSize: Theme.fontSize.xl, fontWeight: '900' },
  statLabel: { fontSize: Theme.fontSize.xs, color: Theme.colors.textSecondary, fontWeight: '600' },
  missedCard: {
    gap: Theme.spacing.sm,
    borderColor: Theme.colors.warning,
    backgroundColor: 'rgba(245, 158, 11, 0.1)',
  },
  missedTitle: { fontSize: Theme.fontSize.md, fontWeight: '900', color: Theme.colors.warning },
  missedSub: { fontSize: Theme.fontSize.xs, color: Theme.colors.text, lineHeight: 18 },
  missedBtn: { borderRadius: Theme.radius.md, paddingVertical: 11, alignItems: 'center' },
  missedBtnText: { color: Theme.colors.text, fontSize: Theme.fontSize.xs, fontWeight: '800' },
  calendarStack: { gap: Theme.spacing.sm },
  phaseHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: Theme.spacing.sm,
  },
  detailHeadText: { flex: 1 },
  phaseTitle: { fontSize: Theme.fontSize.md, fontWeight: '800', color: Theme.colors.text },
  phaseSub: { fontSize: Theme.fontSize.xs, color: Theme.colors.textSecondary, fontWeight: '600' },
  markChip: { paddingHorizontal: 14, paddingVertical: 9, borderRadius: Theme.radius.full },
  markChipText: { color: Theme.colors.text, fontSize: 12, fontWeight: '800' },
  detailSection: {
    gap: 6,
    paddingTop: 10,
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
  detailItem: { fontSize: Theme.fontSize.xs, color: Theme.colors.text, lineHeight: 18 },
  emptyDetail: { fontSize: Theme.fontSize.xs, color: Theme.colors.textMuted },
  dailyTargetsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  dtPill: {
    width: '31.5%',
    backgroundColor: Theme.colors.surfaceElevated,
    borderRadius: Theme.radius.md,
    borderWidth: 1,
    borderColor: Theme.colors.border,
    paddingVertical: 8,
    paddingHorizontal: 6,
    alignItems: 'center',
    gap: 1,
  },
  dtVal: { fontSize: 11, fontWeight: '900', color: Theme.colors.text, textAlign: 'center' },
  dtLbl: { fontSize: 10, color: Theme.colors.textSecondary, fontWeight: '600' },
  mealCard: {
    backgroundColor: Theme.colors.surfaceElevated,
    borderRadius: Theme.radius.md,
    borderWidth: 1,
    borderColor: Theme.colors.border,
    padding: Theme.spacing.sm,
    gap: 2,
  },
  tipBox: { backgroundColor: Theme.colors.surfaceElevated, borderRadius: Theme.radius.md, padding: Theme.spacing.sm },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  cellOuter: { width: '18.5%' },
  cell: {
    backgroundColor: Theme.colors.surfaceElevated,
    borderColor: Theme.colors.border,
    borderWidth: 1,
    borderRadius: Theme.radius.sm,
    padding: 3,
    alignItems: 'center',
    gap: 1,
  },
  cellImageWrap: {
    width: '100%',
    aspectRatio: 1,
    borderRadius: 6,
    overflow: 'hidden',
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cellImage: { width: '100%', height: '100%' },
  cellEmoji: { fontSize: 18 },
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
  cellDoneText: { color: '#fff', fontSize: 18, fontWeight: '900' },
  cellDate: { fontSize: 8, fontWeight: '600', color: Theme.colors.textMuted },
  programKicker: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.8,
    color: Theme.colors.textSecondary,
  },
  missionTitle: { fontSize: Theme.fontSize.lg, fontWeight: '900', color: Theme.colors.text, marginTop: 2 },
  checkpoint: { borderWidth: 1, borderRadius: Theme.radius.md, padding: Theme.spacing.sm },
  exRow: { flexDirection: 'row', gap: Theme.spacing.sm, alignItems: 'center', paddingVertical: 4 },
  exThumb: { width: 52, height: 52, borderRadius: Theme.radius.sm, backgroundColor: '#fff' },
  exText: { flex: 1, gap: 1 },
  exName: { fontSize: Theme.fontSize.sm, fontWeight: '800', color: Theme.colors.text },
  exDose: { fontSize: Theme.fontSize.xs, fontWeight: '800' },
  exTip: { fontSize: 11, color: Theme.colors.textSecondary, lineHeight: 15 },
  cellSelected: { borderColor: Theme.colors.text, borderWidth: 2 },
  cellText: { fontSize: 10, fontWeight: '700', color: Theme.colors.textSecondary },
  cellTextDone: { color: Theme.colors.text },
  mealTag: { fontSize: 10, fontWeight: '800', textTransform: 'uppercase', letterSpacing: 0.6 },
  mealText: { fontSize: Theme.fontSize.xs, color: Theme.colors.text, lineHeight: 17 },
  refLink: { fontSize: Theme.fontSize.xs, fontWeight: '700', paddingVertical: 3 },
  cellLocked: { opacity: 0.72 },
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
  cellLockText: { fontSize: 13 },
  lockBanner: {
    borderWidth: 1,
    borderRadius: Theme.radius.md,
    paddingHorizontal: Theme.spacing.md,
    paddingVertical: 10,
    backgroundColor: 'rgba(20, 20, 27, 0.9)',
  },
  lockBannerText: { fontSize: Theme.fontSize.xs, fontWeight: '700', color: Theme.colors.text, textAlign: 'center' },
});
