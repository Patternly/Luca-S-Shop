# Luca-S shopping app

Customer phone app for luca-s.com (and hobbyjobby.co.uk from the same code). Expo SDK 58, Expo Router, Shopify Storefront API.

- Pick the shop with `EXPO_PUBLIC_BRAND=luca-s` (default) or `EXPO_PUBLIC_BRAND=hobbyjobby`. Brand settings live in `src/brands/`.
- The shop menu is read live from the Shopify menu (`main-menu` for Luca-S) every time the app opens, so menu edits on the website show in the app without an app update. `src/brands/menus/` holds a snapshot used only when the phone is offline on first launch.
- Website links map to app screens in `src/shopify/routes.ts`. Collections open one shared collection screen and products one shared product screen, so new collections need no setup.
- `index.html` is the original website handover and is not used by the app.

## Run locally

```bash
npm ci
npx expo start
npx tsc --noEmit
```

## iPhone build (no Mac needed)

GitHub → Actions → **iOS app** → Run workflow (choose the shop). It builds on GitHub's Mac machines, signs with the App Store Connect API key and uploads to App Store Connect, where the build appears in TestFlight and can be submitted for review.

One-time setup, done by the account holder:

1. App Store Connect → Users and Access → Integrations → App Store Connect API → Team Keys → **+**. Name "Shop App Admin", access **Admin** (App Manager can't create the cloud distribution certificate the build signs with). Download the .p8 file (only downloadable once).
2. This repository → Settings → Secrets and variables → Actions → New repository secret, three times:
   - `ASC_KEY_ID`: the Key ID shown next to the key
   - `ASC_ISSUER_ID`: the Issuer ID shown above the keys list
   - `ASC_KEY_P8`: the whole text of the .p8 file
3. Never paste these into chat.

Apple team 466D5X6AYU. Bundle IDs: `com.lucas.shop` (Luca-S), `com.hobbyjobby.shop` (HobbyJobby). Build numbers are 100 + the workflow run number.

## Android build (Google Play)

Luca-S updates its existing Play listing, package `co.shopney.lucasokwizapp` (first published with Shopney). Play App Signing is on ("Releases signed by Play"), so Google holds the app signing key and we only need our own upload key.

One-time setup:

1. Repository → Settings → Secrets and variables → Actions → New repository secret `ANDROID_KEY_PASSWORD`: a long password (at least 16 characters) from your password manager. Keep a copy in the password manager.
2. Actions → **Android upload key** → Run workflow (luca-s). It creates the key on GitHub's machine, saves it in `build/android/` encrypted with that password, and saves the public certificate `build/android/luca-s-upload-certificate.pem`.
3. Play Console → Test and release → App integrity → Play app signing → **Request upload key reset**, and upload that .pem file. Google takes a few days to approve.

Each release: Actions → **Android app** → Run workflow. Download "android-bundle" from the run and upload the .aab in Play Console. The version code must be higher than the last one on Play.
