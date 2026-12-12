# SShub mobile app (iOS and Android)

A native app built with React Native and Expo. It uses the system tab bar, sheets and keyboard on each platform, and talks to the website through its mobile API (`/api/v1`). It doesn't show the website inside the app. The only exception is the "Open the website for the full view" link in Account.

## What it does

| Account | In the app |
| --- | --- |
| Guest | Browse and filter projects, open any published project, change language |
| Investor | Best matches on Home, filters with "best match first", register interest, request introductions, save projects, ask public questions, see saved projects and interest |
| Project owner | Submit a project in 4 steps (with funding stages), see review status and notes, answer investors' questions |
| Effort partner, consultant, lawyer | Same sign-up questions as the website. Professional accounts show "waiting for approval" until an admin approves them |
| Administrator | Review tab: stats, approve / request changes / reject projects, approve professional accounts, switch the flag ribbon and tours on or off, audit log |

All accounts get:

- **Saved log-in.** Email and password fields support iOS Keychain and Google Password Manager. They can suggest a strong password at sign-up and fill it in next time.
- **Face ID / fingerprint.** After logging in, the app offers to keep the session behind Face ID (iPhone) or fingerprint / face unlock (Android). It stores only a session token, never the password. The token is in the iOS Keychain or Android Keystore and is released only after the biometric check. If the phone's biometrics change, the OS wipes it and the app asks for the password again. You can switch it on or off in Account.
- **Four languages.** Arabic (right-to-left), English, Turkish and German, with the same wording as the website. The app follows the phone's language on first launch.
- **The flag ribbon** at the end of long screens. It follows the same admin switch as the website.

## Setup

```bash
cd mobile
npm install
cp .env.example .env      # then set EXPO_PUBLIC_API_URL to the live site, e.g. https://sshub.com
npx expo start
```

The app needs the website running with the `/api/v1` routes (same repository, `src/app/api/v1`).

Face ID and the Keychain don't run in Expo Go. Use a development build on a real phone (see below).

When you change website wording in `src/lib/i18n/dictionaries`, copy it into the app with:

```bash
npm run sync-strings
```

App-only wording lives in `src/lib/i18n/app/*.json`.

## Building for the App Store and Google Play

The builds run in Expo's cloud, so you don't need a Mac or Android Studio.

1. Create accounts:
   - an [Expo account](https://expo.dev/signup) (free);
   - an Apple Developer account ($99 a year), needed for the App Store and TestFlight;
   - a Google Play developer account (one-off $25).
2. In `eas.json`, replace `https://your-sshub-domain.com` with the live address in all three profiles.
3. Log in and link the project. This adds the project ID to `app.json`:

   ```bash
   npx eas-cli@latest login
   npx eas-cli@latest init
   ```

4. Test build on your own phone (installs like a normal app, with Face ID working):

   ```bash
   npx eas-cli@latest build --profile preview --platform android   # an .apk link you can open on the phone
   npx eas-cli@latest build --profile preview --platform ios       # registers your iPhone and builds for it
   ```

5. Store builds, then submit:

   ```bash
   npx eas-cli@latest build --profile production --platform all
   npx eas-cli@latest submit --platform ios        # to App Store Connect / TestFlight
   npx eas-cli@latest submit --platform android    # to Google Play
   ```

The bundle ID is `com.sshub.app` on both platforms. Change it in `app.json` before the first store build if you want another; it can't change after publishing.

## Checks

```bash
npx tsc --noEmit
npx expo lint
npx expo-doctor
```

## Folder layout

- `src/app/` — screens (Expo Router). `(tabs)/` holds the tab bar: Home, Projects, Saved, My projects / Review, Account.
- `src/components/` — shared UI: buttons, fields, chips, project card, flag ribbon, toasts.
- `src/lib/` — API client, auth and biometrics, secure storage, languages, theme.
