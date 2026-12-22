import type { UserProfile } from '@/types/profile';

/**
 * 90-Day V-Shape Transformation Program.
 * Divided into 3 phases of 30 days each:
 * - Phase 1 (Days 1–30): Build the foundation
 * - Phase 2 (Days 31–60): Build muscle and improve the V-taper
 * - Phase 3 (Days 61–90): Refine the physique
 */

type ExerciseKind = 'compound' | 'back' | 'delt' | 'arms' | 'abs' | 'plank';

interface Slot {
  id: string;
  kind: ExerciseKind;
  tip: string;
}

interface DayTemplate {
  key: string;
  dayLabel: string;
  title: string;
  emoji: string;
  focus: string;
  heroId: string | null;
  slots: Slot[];
}

export interface VShapeMeal {
  breakfast: string;
  lunch: string;
  evening: string;
  dinner: string;
}

export interface VShapeExercise {
  id: string;
  sets: number;
  reps: string;
  tip: string;
}

export interface VShapeDailyTargets {
  steps: string;
  water: string;
  sleep: string;
  gym: string;
  warmup: string;
  cardio: string;
  protein: string;
  calories: string;
}

export interface VShapeDay {
  dayNumber: number;
  dayLabel: string;
  phase: 1 | 2 | 3;
  phaseName: string;
  week: number;
  weekGoal: string;
  title: string;
  emoji: string;
  focus: string;
  heroId: string | null;
  isRest: boolean;
  rest: string;
  exercises: VShapeExercise[];
  meals: VShapeMeal;
  targets: VShapeDailyTargets;
  nutrition: string[];
  tip: string;
  checkpoint: string | null;
}

export interface BodyFatEligibility {
  status: 'ideal' | 'moderate' | 'build_first' | 'unknown';
  headline: string;
  message: string;
  startingLabel: string;
}

const CYCLE: DayTemplate[] = [
  {
    key: 'mon',
    dayLabel: 'Monday',
    title: 'Back Width + Rear Delts',
    emoji: '🦅',
    focus: 'Build the lats and rear delts for the wide V-taper. Pull with your elbows.',
    heroId: 'bk1',
    slots: [
      { id: 'bk1', kind: 'back', tip: 'Wide grip, pull the bar to your upper chest with chest tall.' },
      { id: 'ba112', kind: 'back', tip: 'Chest-supported row style — squeeze shoulder blades together.' },
      { id: 'ba100', kind: 'back', tip: 'Single-arm focus — feel the full lat stretch at the top.' },
      { id: 'sh5', kind: 'delt', tip: 'Rear delt / reverse pec deck focus for 3D upper back.' },
      { id: 'bi2', kind: 'arms', tip: 'Keep elbows pinned at your sides, no swinging.' },
    ],
  },
  {
    key: 'tue',
    dayLabel: 'Tuesday',
    title: 'Chest + Shoulders',
    emoji: '🛡️',
    focus: 'Upper chest fullness, overhead strength, and capped side delts.',
    heroId: 'ch2',
    slots: [
      { id: 'ch2', kind: 'compound', tip: 'Bench at 30°, controlled stretch at bottom, press up smoothly.' },
      { id: 'ch3', kind: 'compound', tip: 'Flat chest press — elbows ~45°, full range of motion.' },
      { id: 'sh1', kind: 'compound', tip: 'Seated shoulder press — brace core, do not arch lower back.' },
      { id: 'sh3', kind: 'delt', tip: 'Lead with elbows, stop at shoulder height, slow negative.' },
      { id: 'tr1', kind: 'arms', tip: 'Elbows fixed to your ribs, full triceps lockout.' },
    ],
  },
  {
    key: 'wed',
    dayLabel: 'Wednesday',
    title: 'Legs + Abs',
    emoji: '🦵',
    focus: 'Strong legs drive calorie burn and full-body balance. Finish with core.',
    heroId: 'lg1',
    slots: [
      { id: 'lg1', kind: 'compound', tip: 'Squats (or leg press). Hips back and down, chest tall.' },
      { id: 'lg3', kind: 'compound', tip: 'Romanian deadlift — hinge hips back, keep bar close to legs.' },
      { id: 'lg5', kind: 'compound', tip: 'Leg curl — slow squeeze on hamstrings.' },
      { id: 'lg7', kind: 'arms', tip: 'Calf raises — pause 1 sec at the top and bottom.' },
      { id: 'cr3', kind: 'abs', tip: 'Hanging knee/leg raises — curl hips up instead of swinging.' },
      { id: 'cr1', kind: 'plank', tip: 'Straight line from head to heels, squeeze glutes and abs.' },
    ],
  },
  {
    key: 'thu',
    dayLabel: 'Thursday',
    title: 'Back Thickness + Biceps',
    emoji: '🧱',
    focus: 'Thick mid-back depth paired with controlled arm work.',
    heroId: 'bk3',
    slots: [
      { id: 'bk5', kind: 'back', tip: 'Assisted pull-ups or band until you build full bodyweight reps.' },
      { id: 'bk3', kind: 'back', tip: 'Seated cable row — pull to stomach and pause for 1 sec.' },
      { id: 'bk4', kind: 'back', tip: 'One-arm dumbbell row — drive elbow toward your hip.' },
      { id: 'bk6', kind: 'back', tip: 'Straight-arm pulldown — keep tension on lats throughout.' },
      { id: 'bi3', kind: 'arms', tip: 'Hammer curls — neutral grip builds arm thickness.' },
    ],
  },
  {
    key: 'fri',
    dayLabel: 'Friday',
    title: 'Shoulders + Chest + Triceps',
    emoji: '💥',
    focus: 'Second shoulder session — the key secret to wider-looking shoulders.',
    heroId: 'sh3',
    slots: [
      { id: 'sh3', kind: 'delt', tip: 'Lighter weight, strict form, chase the side-delt burn.' },
      { id: 'sh5', kind: 'delt', tip: 'Reverse pec deck / rear delt fly — squeeze upper back.' },
      { id: 'ch108', kind: 'compound', tip: 'Incline press — lower slowly to upper chest.' },
      { id: 'ch4', kind: 'compound', tip: 'Cable fly — slight elbow bend, hug motion.' },
      { id: 'tr2', kind: 'arms', tip: 'Overhead triceps extension — deep long-head stretch.' },
    ],
  },
  {
    key: 'sat',
    dayLabel: 'Saturday',
    title: 'Legs + Core',
    emoji: '🔥',
    focus: 'Lower-body hypertrophy and waist stability to tighten your midsection.',
    heroId: 'lg2',
    slots: [
      { id: 'lg2', kind: 'compound', tip: 'Leg press — full controlled depth, do not lock knees.' },
      { id: 'lg6', kind: 'compound', tip: 'Bulgarian split squat / lunges — keep front knee aligned.' },
      { id: 'lg5', kind: 'compound', tip: 'Leg curl — control the lowering phase.' },
      { id: 'lg7', kind: 'arms', tip: 'Calf raises — full stretch at the bottom.' },
      { id: 'cr2', kind: 'abs', tip: 'Cable crunch — curl ribs down toward your hips.' },
      { id: 'co116', kind: 'plank', tip: 'Side plank — keep hips lifted, perform both sides.' },
    ],
  },
  {
    key: 'sun',
    dayLabel: 'Sunday',
    title: 'Recovery',
    emoji: '😴',
    focus: 'Easy walk, 10–15 minutes mobility, no weight training, and meal preparation.',
    heroId: null,
    slots: [],
  },
];

const MEAL_ROTATION: VShapeMeal[] = [
  {
    breakfast: '60 g oats, 250 ml milk, 2 eggs',
    lunch: '150 g paneer, 2 roti, 150 g curd',
    evening: '200 g high-protein curd, 30 g chana',
    dinner: '50 g soy chunks, 150 g rice, vegetables',
  },
  {
    breakfast: '3 eggs, 2 roti, 250 ml milk',
    lunch: '60 g dry dal, 150 g rice, 200 g curd',
    evening: '200 g tofu',
    dinner: '150 g paneer bhurji, 2 roti',
  },
  {
    breakfast: '60 g oats, milk, banana, 2 eggs',
    lunch: '50 g soy chunks, rice, curd',
    evening: '200 g Greek yogurt',
    dinner: '150 g paneer, 2 roti, vegetables',
  },
  {
    breakfast: '80 g besan chilla, 200 g curd, 2 eggs',
    lunch: '150 g paneer, 2 roti',
    evening: '250 ml milk, 40 g roasted chana',
    dinner: '50 g soy chunks, rice, vegetables',
  },
  {
    breakfast: '60 g oats, milk, 3 eggs',
    lunch: 'Dal, rice, curd',
    evening: '200 g tofu',
    dinner: '150 g paneer, 2 roti',
  },
  {
    breakfast: '3 eggs, 2 roti, milk',
    lunch: '50 g soy chunks, rice, curd',
    evening: '200 g Greek yogurt, fruit',
    dinner: '150 g paneer, 2 roti',
  },
  {
    breakfast: '60 g oats, milk, 3 eggs',
    lunch: 'Dal khichdi, 150 g paneer, curd',
    evening: '40 g roasted chana, fruit',
    dinner: '200 g tofu, 2 roti, vegetables',
  },
];

const PHASES = {
  1: {
    name: 'Build the Foundation',
    rest: '2–3 min compounds • 60–120 sec smaller lifts',
    sets: { compound: 3, back: 3, delt: 2, arms: 2, abs: 2, plank: 2 },
    reps: {
      compound: '10–12',
      back: '10–12',
      delt: '12–15',
      arms: '12',
      abs: '12–15',
      plank: '20–30 sec',
    },
    targets: {
      steps: '8,000–10,000',
      water: '2.5–3 L starting guide',
      sleep: '7–9 hrs',
      gym: '45–60 min',
      warmup: '5–10 min',
      cardio: '2 × 15 min moderate cardio / week',
      protein: '120–150 g / day',
      calories: '2,300–2,400 kcal trial (adjust after 2 wks)',
    },
  },
  2: {
    name: 'Build Muscle & V-Taper',
    rest: '2–3 min compounds • 60–120 sec smaller lifts',
    sets: { compound: 3, back: 3, delt: 3, arms: 3, abs: 3, plank: 3 },
    reps: {
      compound: '8–12',
      back: '10–12',
      delt: '12–15',
      arms: '10–12',
      abs: '12–15',
      plank: '30–45 sec',
    },
    targets: {
      steps: '9,000–10,000',
      water: '2.5–3 L + adjust for sweat',
      sleep: '7–9 hrs',
      gym: '50–70 min',
      warmup: '5–10 min',
      cardio: '2–3 × 20 min moderate cardio / week',
      protein: '120–150 g / day',
      calories: 'Adjust portions by avg weight & waist trend',
    },
  },
  3: {
    name: 'Refine the Physique',
    rest: '2–3 min compounds • 60–120 sec smaller lifts',
    sets: { compound: 3, back: 3, delt: 3, arms: 3, abs: 3, plank: 3 },
    reps: {
      compound: '8–12',
      back: '8–12',
      delt: '12–20',
      arms: '10–15',
      abs: '12–20',
      plank: '45–60 sec',
    },
    targets: {
      steps: '9,000–10,000',
      water: '2.5–3 L + adjust for sweat',
      sleep: '7–9 hrs',
      gym: '50–70 min',
      warmup: '5–10 min',
      cardio: '2–3 × 20 min moderate cardio / week',
      protein: '120–150 g / day',
      calories: 'Slight deficit only if stalled 2+ weeks',
    },
  },
} as const;

export const VSHAPE_FOOD_RULES = [
  'Vegetables: 200–300 g daily.',
  'Fruits: 1–2 servings daily.',
  'Cooking oil: measure instead of pouring freely.',
  'Chapati & rice: keep them in your diet; adjust portions to calories.',
  'Peanut butter: 10–15 g when desired, not unlimited.',
  'Treat meal: one moderate flexible meal per week.',
  'Natural rule: no fat burners or steroids. Supplements are not compulsory.',
];

export const VSHAPE_REFERENCES = [
  { label: 'ACSM 2026 Resistance Training Guidelines', url: 'https://acsm.org/resistance-training-guidelines-update-2026/' },
  { label: 'ISSN — Protein and Exercise', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC5477153/' },
  { label: 'CDC — Sleep Recommendations', url: 'https://www.cdc.gov/sleep/about/index.html' },
  { label: 'ICMR-NIN — Dietary Guidelines for Indians', url: 'https://www.nin.res.in/dietaryguidelines/pdfjs/locale/DGI07052024P.pdf#page=107' },
  { label: 'CDC — Physical Activity Guidelines', url: 'https://www.cdc.gov/healthy-weight-growth/physical-activity/getting-started.html' },
];

export const VSHAPE_PHASES = [
  {
    phase: 1 as const,
    name: PHASES[1].name,
    days: 'Days 1–30',
    start: 0,
    end: 30,
    summary: 'Learn form, build consistency, 2–3 sets, and begin trimming excess fat if needed.',
  },
  {
    phase: 2 as const,
    name: PHASES[2].name,
    days: 'Days 31–60',
    start: 30,
    end: 60,
    summary: '3 sets on main & isolation lifts, build lat width, shoulders & chest strength.',
  },
  {
    phase: 3 as const,
    name: PHASES[3].name,
    days: 'Days 61–90',
    start: 60,
    end: 90,
    summary: '3 × 12–20 lateral/rear delts, maintain muscle & refine your waist.',
  },
];

/**
 * Honest body-fat reality check before starting the 90-day V-shape challenge.
 */
export function getBodyFatEligibility(profile: UserProfile | null): BodyFatEligibility {
  if (!profile || profile.bodyFatPercent === null) {
    return {
      status: 'unknown',
      startingLabel: 'Not set',
      headline: 'Check your starting body fat first',
      message:
        'A visible 90-day V-shape with ab definition is realistic if you start around 12–20% body fat (men) or 20–28% (women). Higher body fat? Focus on Phase 1 (Days 1–30) first to build strength and reduce waist size safely.',
    };
  }

  const bf = profile.bodyFatPercent;
  const isFemale = profile.gender === 'female';
  const displayPct = isFemale ? bf + 8 : bf; // Matches female picker labels (~12%..45%+)

  if ((!isFemale && bf <= 20) || (isFemale && bf <= 20)) {
    return {
      status: 'ideal',
      startingLabel: `~${displayPct}%`,
      headline: 'Eligible for full 90-Day V-Shape',
      message: `At ~${displayPct}% body fat, you are in the ideal starting range to build visible shoulders, lat width, and abs within 90 days. Stay consistent with protein, steps, and 7–9 hrs sleep.`,
    };
  }

  if ((!isFemale && bf <= 25) || (isFemale && bf <= 25)) {
    return {
      status: 'moderate',
      startingLabel: `~${displayPct}%`,
      headline: 'Great range — start with Phase 1 fat control',
      message: `At ~${displayPct}% body fat, you will see strong V-taper shoulder and waist changes in 90 days. Start with Days 1–30 to trim excess waist fat while keeping protein high.`,
    };
  }

  return {
    status: 'build_first',
    startingLabel: `~${displayPct}%`,
    headline: 'Start with Days 1–30 (Fat Loss Foundation first)',
    message: `Full ab visibility in 90 days is only possible at lower starting body fat. At ~${displayPct}%, start with Phase 1 (Days 1–30) to drop waist fat, hit 9,000–10,000 steps, and protect muscle first — then continue into Phases 2 & 3.`,
  };
}

function phaseFor(dayIndex: number): 1 | 2 | 3 {
  if (dayIndex < 30) return 1;
  if (dayIndex < 60) return 2;
  return 3;
}

function weekGoalFor(dayNumber: number): string {
  if (dayNumber <= 7) return 'Use lighter weights and learn proper movement.';
  if (dayNumber <= 14) return 'Improve repetitions and movement control.';
  if (dayNumber <= 21) return 'Increase weight only when form is good.';
  if (dayNumber <= 28) return 'Maintain controlled progressive overload.';
  if (dayNumber === 29) return 'Light recovery, mobility and meal preparation.';
  if (dayNumber === 30) return 'Recovery, body measurements and progress photos.';

  if (dayNumber <= 37) return 'Build consistent training volume (3 sets).';
  if (dayNumber <= 44) return 'Improve weights or repetitions with strict form.';
  if (dayNumber <= 51) return 'Progressive overload on main and shoulder lifts.';
  if (dayNumber <= 58) return 'Maintain training quality and hit protein daily.';
  if (dayNumber === 59) return 'Recovery and mobility.';
  if (dayNumber === 60) return 'Measurements, photos and strength review.';

  if (dayNumber <= 67) return 'Continue progressive training and hold muscle.';
  if (dayNumber <= 74) return 'Improve exercise performance and rep quality.';
  if (dayNumber <= 81) return 'Maintain strong, controlled training.';
  if (dayNumber <= 88) return 'Consolidate progress — stay consistent with steps.';
  if (dayNumber === 89) return 'Recovery and mobility.';
  return 'Final body measurements, photos and assessment!';
}

function checkpointFor(dayNumber: number): string | null {
  if (dayNumber === 1) {
    return '📸 Day 1 checkpoint: take front, side and back photos. Measure your waist and shoulders.';
  }
  if (dayNumber === 29) {
    return '🧘 Day 29: light recovery, mobility and meal preparation for Phase 2.';
  }
  if (dayNumber === 30) {
    return '📸 Day 30 checkpoint: recovery, body measurements and progress photos.';
  }
  if (dayNumber === 59) {
    return '🧘 Day 59: recovery and mobility before the final 30-day push.';
  }
  if (dayNumber === 60) {
    return '📸 Day 60 checkpoint: measurements, photos and strength review.';
  }
  if (dayNumber === 89) {
    return '🧘 Day 89: recovery and mobility before your final assessment.';
  }
  if (dayNumber === 90) {
    return '🏆 Day 90 — final body measurements, photos and assessment! Compare with Day 1.';
  }
  return null;
}

const SPECIAL_RECOVERY_DAYS = new Set([29, 30, 59, 60, 89, 90]);

const TIPS = [
  'Do not train to failure on every set. Increase weight only when all reps are controlled.',
  'Warm up 5–10 minutes before lifting. Never push through joint pain.',
  'Your waist matters as much as your shoulders — a smaller waist makes the V pop.',
  'Drink water regularly and replace extra losses during hot weather and workouts.',
  'Aim for 7–9 hours of sleep — recovery is where muscle actually grows.',
  'Measure cooking oil instead of pouring freely.',
  'One moderate flexible meal per week is fine — not an entire unrestricted day.',
  'Regular curd and Greek yogurt have very different protein — check portions.',
];

/** The full daily guide for one day of the 90-Day V-Shape program. dayIndex starts at 0. */
export function getVShapeDay(dayIndex: number, profile: UserProfile | null): VShapeDay {
  const safeIndex = Math.max(0, Math.min(89, dayIndex));
  const dayNumber = safeIndex + 1;
  const cycleIdx = safeIndex % 7;
  const template = CYCLE[cycleIdx];
  const meals = MEAL_ROTATION[cycleIdx];
  const phase = phaseFor(safeIndex);
  const p = PHASES[phase];
  const week = Math.min(13, Math.floor(safeIndex / 7) + 1);
  const isSpecialRecovery = SPECIAL_RECOVERY_DAYS.has(dayNumber);
  const isRest = isSpecialRecovery || template.slots.length === 0;

  const exercises: VShapeExercise[] = isSpecialRecovery
    ? []
    : template.slots.map((s) => ({
        id: s.id,
        sets: p.sets[s.kind],
        reps: p.reps[s.kind],
        tip: s.tip,
      }));

  const proteinText = profile
    ? `${Math.max(120, Math.min(150, Math.round(profile.weightKg * 1.8)))}–150 g / day`
    : p.targets.protein;

  return {
    dayNumber,
    dayLabel: template.dayLabel,
    phase,
    phaseName: p.name,
    week,
    weekGoal: weekGoalFor(dayNumber),
    title: isSpecialRecovery
      ? dayNumber === 30 || dayNumber === 60 || dayNumber === 90
        ? 'Recovery & Assessment'
        : 'Recovery, Mobility & Prep'
      : template.title,
    emoji: isSpecialRecovery ? '📸' : template.emoji,
    focus: isSpecialRecovery
      ? dayNumber === 30 || dayNumber === 60 || dayNumber === 90
        ? 'No heavy lifting today. Take progress photos, measure waist/shoulders, and review strength.'
        : 'Light recovery, 10–15 min mobility work, and prepare meals for the next phase.'
      : template.focus,
    heroId: isSpecialRecovery ? null : template.heroId,
    isRest,
    rest: p.rest,
    exercises,
    meals,
    targets: {
      ...p.targets,
      protein: proteinText,
    },
    nutrition: [
      `Breakfast: ${meals.breakfast}`,
      `Lunch: ${meals.lunch}`,
      `Evening: ${meals.evening}`,
      `Dinner: ${meals.dinner}`,
    ],
    tip: TIPS[safeIndex % TIPS.length],
    checkpoint: checkpointFor(dayNumber),
  };
}
