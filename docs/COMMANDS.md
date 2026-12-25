# JIDD (जिद्द) — Commands Cheat Sheet

Run all commands inside `D:\jidd`.

---

## 1. Run & Test Locally

```powershell
# Start dev server (scan QR for Expo Go, or press 'w' for Web)
npx expo start

# Start Web directly
npx expo start --web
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
*(Then drag `d:\jidd\dist` into Cloudflare Pages Direct Upload or preview locally with `npx serve dist`.)*

---

## 5. Update Installed Android APKs (OTA Auto-Update — Fast!)

Use this whenever you edit screens, foods, exercises, quotes, or logic:
```powershell
npm run update:preview
```
*(Anyone who already installed your APK gets the update automatically next time they open the app online.)*

---

## 6. Build a New Android APK (Only Needed for Native / Icon / Version Changes)

```powershell
# Log in to Expo (once)
npx eas-cli@latest login

# Build new APK in the cloud
npx eas-cli@latest build -p android --profile preview

# List recent builds and get APK download URLs
npx eas-cli@latest build:list --platform android --limit 3
```
