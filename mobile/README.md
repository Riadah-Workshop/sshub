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
- **Report and block.** The "⋯" button on a project or a question reports it to the administrators or blocks its author. Blocked people are listed in Account, and reports show in the admin's Review tab.
- **Privacy policy, terms and support** links in Account (for guests too) and at sign-up. They open the website's `/privacy`, `/terms` and `/support` pages.
- **The flag ribbon** at the end of long screens. It follows the same admin switch as the website.

## Setup

```bash
cd mobile
npm install
cp .env.example .env      # then set EXPO_PUBLIC_API_URL to the live site, https://www.ss-hub.tech
npx expo start
```

The app needs the website running with the `/api/v1` routes (same repository, `src/app/api/v1`).

Face ID and the Keychain don't run in Expo Go. Test them on a TestFlight or Android test build (see below).

When you change website wording in `src/lib/i18n/dictionaries`, copy it into the app with:

```bash
npm run sync-strings
```

App-only wording lives in `src/lib/i18n/app/*.json`.

## Building for TestFlight and the stores

Builds run on GitHub, so you don't need a Mac.

### iPhone → TestFlight (same setup as Khotwa)

Workflow: `.github/workflows/ios-testflight.yml`. It runs on GitHub's Mac with the newest Xcode (Expo SDK 58 needs 26.4 or later), generates the Xcode project from `app.json`, then archives the app. Apple's cloud signing signs it and the workflow uploads it to TestFlight.

One-time setup:

1. On developer.apple.com, open **Certificates, Identifiers & Profiles → Identifiers → +** and register the App ID `com.sshub.app`.
2. In App Store Connect, open **Apps → + → New App**: platform iOS, name SShub, bundle ID `com.sshub.app`, SKU `sshub`.
3. In this repository's **Settings → Secrets and variables → Actions**, add the same four secrets as Khotwa:
   - `APP_STORE_CONNECT_KEY_ID`
   - `APP_STORE_CONNECT_ISSUER_ID`
   - `APP_STORE_CONNECT_KEY` (the whole text of the .p8 file)
   - `APPLE_TEAM_ID`

To build: **Actions → iOS TestFlight → Run workflow** on `main`. Apple processes the build for 10–30 minutes, then it appears under **TestFlight** in App Store Connect.

The repository is private, so GitHub counts Mac minutes at ten times the normal rate against the organisation's free minutes.

### Android

Workflow: `.github/workflows/android-build.yml`. It builds in Expo's cloud and needs the repository secret `EXPO_TOKEN` (expo.dev → Settings → Access tokens).

- `android-test-apk` gives an .apk you can install on your phone.
- `android-play-store` gives an .aab for Google Play.

### App Store release

The build that reaches TestFlight is the one you send to review, so there is no second workflow. The app is iPhone-only (`supportsTablet: false` in `app.json`); Apple doesn't let an app drop iPad support after its first release. What the review needs from the app is in place: account deletion, report and block, the privacy policy link, and agreement before project answers go to the AI advisor. The store listing, screenshots and review notes are prepared in App Store Connect.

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
