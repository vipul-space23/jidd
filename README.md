# JIDD (जिद्द)

**Train hard. Eat real. Stay consistent.**

JIDD is a fitness app for planning workouts, tracking Indian whole foods, and following a 90-day plan. It needs no login, and all your data stays on your device. Built with Expo and React Native for Android, iOS and web.

## How the app looks and feels

A walk through JIDD as a new customer sees it.

**Overall style:** a near-black background, frosted glass cards, white text and one bright accent colour: orange if you choose male, pink if you choose female. Cards slide in, numbers count up and buttons respond when you press them.

### 1. Opening the app
"JIDD" grows into view on a dark screen, then "जिद्द" lights up below it with a soft glow. This takes about three seconds.

### 2. Activating it (first time only)
You see a lock icon and your own Device ID. You send that ID to the seller, paste the license code you get back, and tap **Activate App**.

### 3. Telling JIDD about yourself
The app asks one question per screen, with a progress bar at the top. You shuffle through avatars, set your height and weight with visual pickers, and tap the body picture closest to yours. After you accept a short health disclaimer, you land on Home.

### 4. Finding your way around
Five tabs sit along the bottom. The one you are on lights up in your accent colour.

```
┌──────────────────────────────────┐
│  (avatar)  Hey, Rahul            │
│            72 kg • beginner      │
│ ┌──────────────────────────────┐ │
│ │ “ Quote of the day           │ │
│ └──────────────────────────────┘ │
│ ┌──────────────────────────────┐ │
│ │   Daily Nutrition Targets    │ │
│ │          ╭───────╮           │ │
│ │          │ 1,250 │           │ │
│ │          │ left  │           │ │
│ │          ╰───────╯           │ │
│ │   Protein  ▓▓▓▓▓░░░░░        │ │
│ │   Carbs    ▓▓▓░░░░░░░        │ │
│ │   Fat      ▓▓░░░░░░░░        │ │
│ └──────────────────────────────┘ │
│ ┌──────────────────────────────┐ │
│ │ Daily Steps Target    10,000 │ │
│ └──────────────────────────────┘ │
│ ┌──────────────────────────────┐ │
│ │ Drink Water   3 / 8 [+1 Glass]│ │
│ └──────────────────────────────┘ │
├──────────────────────────────────┤
│ Home  Food  Workout 90 Days Profile│
└──────────────────────────────────┘
```

*Simplified sketch of the Home screen with example numbers.*

| Tab | What you see | What you do |
|---|---|---|
| **Home** | Greeting, daily quote, calorie ring, step goal, a looping water video and your body fat card | Check what is left to eat today and tap **+1 Glass** when you drink water |
| **Food** | Today's calories and macros, then food photos under Breakfast, Lunch, Dinner and Snacks | Tap **Generate** to fill your day, or **Add Food**, then tick each item once you eat it |
| **Workout** | A row of days with today selected, and a list of exercises with moving previews | Tap an exercise to see how to do it, then **Log Workout** to enter your weights and reps |
| **90 Days** | Your streak, a progress bar and 90 numbered day boxes | Watch the boxes turn green, and tap any day to see its workout and food |
| **Profile** | Your photo and details, reminder switches and backup buttons | Update your details or open your weight chart |

### A typical day
1. **Morning:** open Home, read the quote and see your calorie target.
2. **Meals:** generate a day of food, then tick items as you eat. The calorie ring fills up.
3. **Gym:** open today's workout, follow the demos and save your log.
4. **Night:** today's box on the 90-day calendar is green, and your streak grows.

## Features

### Getting started
- Animated intro screen
- Offline activation with a license code tied to the device
- 9-step profile setup: name and avatar, gender, age, height, weight, goal, activity, experience and body fat
- Visual pickers for height, weight and body fat (body fat can be skipped)

### Home
- Calorie ring with protein, carbs and fat progress for the day
- Personal calorie and macro targets, with a safety minimum for calories
- Recommended daily step goal (a target only; steps are not counted)
- Water tracker: 8 glasses of 250 ml a day
- Body fat and lean mass summary
- A daily motivational quote, from a set of 84

### Workout
- Weekly plan, Monday to Sunday, with muscle groups and exercises you can change for each day
- 70 exercises across chest, back, shoulders, biceps, triceps, legs and core
- Animated demo and step-by-step form instructions for each exercise
- Suggested sets, reps and starting weight, based on your body weight and experience
- Workout log for weight and reps per set, with auto-fill and a date switcher
- Exercise browser with search and muscle group filters
- Shortcut to a gym playlist on YouTube

### Food
- 240 built-in foods, focused on Indian whole foods, with calories and macros
- Food log for breakfast, lunch, dinner and snacks; only foods marked as eaten count towards the day
- Meal generator that fills the day with portions scaled towards your calorie target
- Custom foods with your own calories and macros
- Food browser with search, meal sections, and a high-protein list with Veg / Non-Veg filters

### 90-day plan
- Calendar in three phases: Basics & Form, Progression, Intensity & Push
- Current streak and completed days
- Daily report of the workout done and food eaten
- Saving a workout log marks that day as done

### Progress
- Weight log with start, current and total change
- Chart of the last 8 entries, plus history
- Streak, days done and workout count
- Logging a weight also updates your profile and targets

### Profile
- Edit your profile details
- Reminder preferences for meals, workout, water and weigh-in (see [Known limitations](#known-limitations))
- Back up and restore your data as JSON
- Reset all local data

### Design
- Dark theme with an accent colour based on the selected gender
- Liquid Glass cards on supported iOS versions, with a similar glass style elsewhere
- Animated transitions, counters and progress bars

## How targets are calculated

| Item | Method |
|---|---|
| BMR | Katch-McArdle if body fat is set, otherwise Mifflin-St Jeor |
| Daily calories | BMR × activity level, then −18% for fat loss or +10% for muscle gain |
| Minimum calories | 1500 kcal (male), 1200 kcal (female) |
| Protein | 2 g per kg of lean mass |
| Fat | 25% of calories |
| Carbs | Remaining calories |

## Run the app

```bash
npm install
npx expo start
```

Then press `a` for Android, `i` for iOS or `w` for web.

Other commands:

```bash
npx expo lint        # check code style
npx tsc --noEmit     # check types
npx eas-cli@latest build --platform android --profile preview   # build an APK
```

## Project structure

```
src/
├── app/          Screens (Expo Router)
│   └── (tabs)/   Home, Workout, Food, 90 Days, Profile
├── components/   Reusable UI
├── data/         Exercises, foods and quotes (JSON)
├── logic/        Calorie, meal, workout and plan logic
├── lib/          Storage, license and reminder settings
├── theme/        Colours and spacing
├── i18n/         App text
└── types/        TypeScript types
assets/           Images, exercise GIFs and video
avatars/          Profile avatars
admin/            License code tools (not part of the app)
```

## License codes

The app shows a Device ID on the activation screen. To create a code for it, run this with your private key saved at `admin/private.key`:

```bash
node admin/keygen.mjs sign JIDD-XXXX-XXXX-XXXX
```

`admin/generator.html` does the same in a browser. Never commit or share the private key.

## Known limitations

- **Reminders do not send notifications yet.** The switches only save your preferences.
- **Days change at midnight UTC, not local time.** In India, entries made before 5:30 AM count towards the previous day.
- The YouTube playlist and "More Form Photos" links need internet.
- App text is in English only.

## Credits

- Made by @vipul.space
- Exercise media © [Gym visual](https://gymvisual.com/)
- Food photos from Wikimedia Commons, credited in the app

## Disclaimer

JIDD gives general fitness and nutrition estimates. It is not medical advice. Consult a doctor before starting a new diet or exercise program.
