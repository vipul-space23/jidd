# JIDD (जिद्द) — Commands Cheat Sheet

Run all commands inside `D:\jidd`.

---

## 1. Run & Test Locally

```powershell
# Start dev server (scan QR for Expo Go, or press 'w' for Web)
npx expo start

# Start Web directly
npx expo start --web

# Start Web with cleared cache (use after adding routes like +html.tsx)
npx expo start --web -c
```

---

## 2. Code Checks (Before Pushing or Building)

```powershell
# TypeScript check (must show 0 errors)
npx tsc --noEmit

# Lint check
npx eslint src

# Run calculator unit tests
npx tsc src/logic/calculator.test.ts src/types/node-test.d.ts --ignoreConfig --outDir .tmp-test --module commonjs --target es2022 --esModuleInterop --skipLibCheck
node --test .tmp-test/logic/calculator.test.js
Remove-Item -Recurse -Force .tmp-test
```

---

## 3. Generate a Customer License Code (Owner Only)

Using Node on your PC:
```powershell
node admin/keygen.mjs sign JIDD-XXXX-XXXX-XXXX
```
*(Or open your deployed private `generator.html` on your phone, enter your PIN, paste the Customer Device ID, and tap **Send on WhatsApp**.)*

---

## 4. Update Web / iPhone PWA (Cloudflare Pages)

### Option A: Push to GitHub (auto-deploys if connected)
```powershell
git add .
git commit -m "Describe your change"
git push
```

### Option B: Manual static export (creates `dist/` folder)
```powershell
npx expo export -p web
```
*(Then drag `d:\jidd\dist` into Cloudflare Pages Direct Upload or preview locally with `npx serve dist`. To verify the PWA icon/manifest in Chrome/Edge: press `F12` → **Application** → **Manifest**. On iPhone Safari, remove and re-add the home screen shortcut once to see a new icon.)*

---

## 5. Update Installed Android APKs (OTA Auto-Update — Fast!)

### Automatic (Recommended — already set up!)
Just push to `main`:
```powershell
git add .
git commit -m "Describe your change"
git push
```
GitHub Actions (`.github/workflows/eas-update.yml`) automatically runs `eas update --channel preview` using your `EXPO_TOKEN` GitHub secret.

### Manual (from your laptop)
```powershell
npm run update:preview
```
*(If `npx eas-cli@latest` hits a `MODULE_NOT_FOUND` cache error on Windows, install it globally once: `npm install -g eas-cli`, then run `eas update --channel preview --auto`.)*

*(Anyone who already installed your APK gets JS/UI/asset updates automatically next time they open the app online. Note: keep `"version": "1.0.0"` in `app.json` so `runtimeVersion` matches the installed APK.)*

---

## 6. Build a New Android APK (Only Needed for Native / Icon / Version Changes)

Needed when adding native libraries (like `react-native-fast-tflite` for the offline camera food scanner), changing app icons, or bumping `version`.

```powershell
# Log in to Expo (once)
npx eas-cli@latest login

# Build new APK in the cloud
npx eas-cli@latest build -p android --profile preview

# List recent builds and get APK download URLs
npx eas-cli@latest build:list --platform android --limit 3
```
*(When EAS asks to install/run the build on an emulator, pick **No** — otherwise Windows without Android Studio prints `spawn adb ENOENT`. Download/install the APK directly from your build link/QR code at https://expo.dev/accounts/vipul.space23/projects/jidd/builds.)*

---

## 7. Rebuild Food Scanner Dataset (Only if Updating CSVs / Labels)

```powershell
node scripts/build-food-scanner-data.js
```
