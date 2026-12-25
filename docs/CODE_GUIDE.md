# JIDD (जिद्द) — Code & Folder Guide

This file explains what every folder and file in **JIDD** does, in simple words.

---

## 1. How the App Starts (Flow)

1. **`src/app/_layout.tsx`** — Root wrapper for the whole app. Loads the dark theme, gender accent color (`AccentProvider`), registers stack screens (including `food-scan`), and checks for OTA updates (`useOtaUpdates`).
2. **`src/app/+html.tsx`** — Web-only HTML shell (`expo export -p web`). Links `public/manifest.json`, `apple-touch-icon.png`, `icon-192.png`, `icon-512.png`, and mobile web-app meta tags so installed PWAs show your `icon.png` symbol.
3. **`src/app/index.tsx`** — **Animated Splash Screen** (`JIDD` → glowing `जिद्द` → `made by @vipul.space`). After ~2.6 seconds it checks:
   - No valid license → goes to `activate.tsx`
   - Valid license, no profile → goes to `onboarding.tsx`
   - Valid license + profile → goes to `(tabs)` (Home)
4. **`src/app/activate.tsx`** — **License Activation Screen**. Shows the user's Device ID (`JIDD-XXXX-XXXX-XXXX`) and verifies the license code offline using Ed25519 (`src/lib/license.ts`).
5. **`src/app/onboarding.tsx`** — **9-Step Profile Setup** (Name + random avatar, Gender, Age, Height visualizer, 3D Weight visualizer, Goal, Activity, Experience, Body Fat photos + Disclaimer).
6. **`src/app/(tabs)/_layout.tsx`** — **Bottom Tab Bar** with 5 tabs: **Home**, **Workout**, **Food**, **90 Days**, **Profile**.

---

## 2. Screens by Feature (`src/app/`)

### Home (`src/app/(tabs)/index.tsx`)
- Shows your avatar, greeting, daily motivational quote, **Calorie Ring** (`CalorieRing.tsx`), **Protein/Carbs/Fat bars** (`MacroBar.tsx`), **Daily Steps Target**, **Drink Water** video card (`DrinkWaterCard.tsx`), and **Suggestion Box** (`SuggestionBox.tsx`).

### Workout & Exercises
- **`src/app/(tabs)/workout.tsx`** — **Workout Planner**: Pick Mon–Sun, choose muscle groups, customise exercises, tap any exercise to see its animated GIF + form steps (`ExerciseSheet.tsx`), or open the **YouTube Gym Playlist**.
- **`src/app/workout-log.tsx`** — **Workout Log**: Record sets, reps, and weights (kg). Includes auto-fill suggestions based on your level and automatically marks that date done on the 90-day calendar.
- **`src/app/exercises-explore.tsx`** — **Explore Exercises**: 7 big muscle-group cards (Chest, Back, Shoulders, Biceps, Triceps, Legs, Core) with live GIF previews and search across all 70 curated exercises.

### Food & Nutrition
- **`src/app/(tabs)/food.tsx`** — **Food Tracker**: Daily calorie/macro progress, action bar (**Add**, **Camera Scan**, **Generate/Shuffle**, **Explore**), 4 meal tabs (Breakfast, Lunch, Dinner, Snacks), custom food form, scanned photo thumbnails/estimated tags, and tap-when-eaten checkboxes.
- **`src/app/food-scan.tsx`** — **On-Device Food Photo Scanner**: Camera/gallery picker, permission-denied **Open Settings** button, loading spinner, top-3 dish guesses, portion picker (`portions.csv` + custom grams), low-confidence **"Not sure"** warning, **"Estimated"** labels, meal selector preselected by time, double-tap save lock, and `ScannerErrorBoundary` fallback (never crashes to a blank screen).
- **`src/app/foods-explore.tsx`** — **Explore All Foods**: Browse all 240+ Indian whole foods by meal (Breakfast, Lunch, Dinner, Snacks) or **High Protein**, with veg/non-veg filter and dish detail sheet (`FoodSheet.tsx`).

### 90-Day V-Shape Plan
- **`src/app/(tabs)/plan.tsx`** — **90-Day Calendar**:
  - Body-fat eligibility check at the top.
  - Day-by-day lock/unlock (`Day 1` open → complete today to unlock tomorrow).
  - Tap any unlocked day to see its exact workout GIFs, 4-meal food plan, and daily targets.
  - Tapping **Mark Done** pops up a 3D celebration modal with a quote and sound (`DayCompleteModal.tsx`).

### Profile, Progress & Settings
- **`src/app/(tabs)/settings.tsx`** — **Profile & Settings Tab**: View/edit your profile inline, toggle meal/workout/water/weigh-in reminders, Export/Import JSON backup, or reset all local data.
- **`src/app/progress.tsx`** — **Progress Screen**: Streak, days done, workouts count, weight logging with `-0.5` / `+0.5` steppers, weight chart over time, **Calories Eaten (Recent)** chart, and history list.

---

## 3. Components (`src/components/`)

| File | What it does |
| --- | --- |
| `AvatarPicker.tsx` | Picks & shuffles between your 5 photos in `avatars/` |
| `BodyFatPicker.tsx` | 8 male & 8 female body-fat photo cards + Skip option |
| `BodyStatCards.tsx` | Clean body stat display cards |
| `CalorieRing.tsx` | Animated 3D calorie ring |
| `DayCompleteModal.tsx` | Celebration popup + random quote + chime sound (`assets/sounds/complete.wav`) |
| `DrinkWaterCard.tsx` | Loops `assets/videos/drink-water.mp4` and tracks daily water glasses |
| `ExerciseSheet.tsx` | Modal showing exercise GIF, form steps, and Google Images link |
| `FoodDishBadge.tsx` | Dish photo/emoji badge + protein tag |
| `FoodSectionTiles.tsx` | Big meal-category tiles for Explore Foods |
| `FoodSheet.tsx` | Detailed nutrition popup for any food |
| `GlassCard.tsx` | Cross-platform Liquid Glass card (`expo-glass-effect` on iOS 26+, frosted blur on web, dark glass on Android) |
| `HeightVisualizer.tsx` | Interactive `cm` / `ft-in` height picker with animated figure |
| `MacroBar.tsx` | Protein / Carbs / Fat progress bar |
| `motion.tsx` | Reusable animations (`Reveal`, `Pop`, `PressableScale`, `AnimatedBar`, `CountUp`, `Chevron`) |
| `SuggestionBox.tsx` | Sends user suggestions silently to your email with spinner + thank-you animation |
| `WeightVisualizer.tsx` | 3D rotating body visualizer for onboarding weight step |

---

## 4. Business Logic (`src/logic/`)

| File | What it does |
| --- | --- |
| `calculator.ts` | Katch-McArdle / Mifflin-St Jeor BMR, TDEE, protein/carbs/fat targets, safety calorie floors, and daily steps target |
| `calculator.test.ts` | Unit tests for `calculator.ts` |
| `coach.ts` | Smart "Next Step" coach helper for Home |
| `exerciseMedia.ts` | Maps all 70 exercise IDs to their offline GIFs in `assets/exercises/` |
| `foodDiet.ts` | Veg / non-veg food classification helpers |
| `foodPhotos.ts` | Optional local food photo mapping |
| `mealGenerator.ts` | Generates random balanced Indian whole-food daily meal combos |
| `plan90.ts` | 90-day start date, phase calculation, and streak counter |
| `quotes.ts` | Picks daily quote (`getDailyQuote`) and celebration quote (`getRandomQuote`) |
| `vshape.ts` | Full 90-Day V-Shape program (3×30-day phases, 7-day workouts, 7-day meals, food rules, body-fat eligibility, references) |
| `workout.ts` | Exercise list, sets/reps by level, starting weight rounded to 2.5 kg, Google Images URL |

---

## 5. Datasets, Scanner, Storage, Theme, PWA & CI/CD

- **`src/data/`**: Local JSON files (`exercises.json`, `foods.json`, `quotes.json`, `warmups.json`, `foodScannerData.json`) — 100% offline.
- **`src/lib/foodScanner.types.ts`**: Shared food-scanner types, `formatDishName`, `getPortionsForLabel`, `scaleNutrition`, `applyTemperature`, and `LOW_CONFIDENCE_THRESHOLD`.
- **`src/lib/foodScanner.ts`**: On-device TFLite inference (`react-native-fast-tflite` + `jpeg-js` + `expo-image-manipulator`). Lazily checks `TurboModuleRegistry.get('NitroModules')` and dynamically loads the model so **Expo Go never crashes** (requires a native APK/dev build to run inference).
- **`src/lib/foodScanner.web.ts`**: Web stub returning `isFoodScannerSupported() === false`.
- **`src/lib/storage.ts`**: All local data saving/loading (`AsyncStorage` on phone, `localStorage` on web).
- **`src/lib/secureStore.ts`**: Device ID & license code storage (`expo-secure-store` on phone, `localStorage` on web).
- **`src/lib/license.ts`**: Offline Ed25519 signature verification using embedded `PUBLIC_KEY_B64`.
- **`src/lib/reminders.ts`**: Saves notification preferences locally.
- **`src/lib/useOtaUpdates.ts`**: Checks & applies `eas update` OTA updates automatically on launch and foreground resume.
- **`src/theme/theme.ts` & `src/theme/AccentContext.tsx`**: Dark theme colors + Orange (male) / Pink (female) dynamic accent.
- **`src/i18n/en.ts`**: All UI text in one place.
- **`src/types/`**: TypeScript types (`food.ts` with optional `grams`/`time`/`photoUri`/`estimated`, `profile.ts`, `workout.ts`).
- **`metro.config.js`**: Adds `tflite` to Metro's `assetExts` so the offline model bundles into native builds.
- **`public/`**: Web PWA assets (`manifest.json`, `apple-touch-icon.png`, `icon-192.png`, `icon-512.png`).
- **`.github/workflows/eas-update.yml`**: GitHub Action that automatically publishes an EAS OTA update to the `preview` channel on every push to `main` (uses GitHub secret `EXPO_TOKEN`).
- **`scripts/build-food-scanner-data.js`**: Converts raw `assets/food-scanner/` files (`labels.txt`, `nutrition.csv`, `portions.csv`, `model_info.json`) into `src/data/foodScannerData.json`.
- **`admin/`**: **PRIVATE** owner-only tools (`keygen.mjs`, `generator.html`, `nacl.min.js`, `private.key`, `public.key`). **Never share `private.key`!**
- **`assets/`**: App icons (`assets/images/`), body-fat photos (`assets/images/bodyfat/`), 70 exercise GIFs (`assets/exercises/`), water video (`assets/videos/drink-water.mp4`), celebration sound (`assets/sounds/complete.wav`), food scanner model & CSVs (`assets/food-scanner/`).
- **`avatars/`**: Your 5 random user avatar photos.
