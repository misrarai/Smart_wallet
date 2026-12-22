# Smart Wallet

A personal, offline expense tracker for Android and iPhone. It tracks the monthly salary, daily kharcha (spending) and a separate Extra portion, and works out bachat (savings) from your entries. A local account (name + 4-digit PIN) protects the app; there is no online account, no internet is needed, and the data stays on the phone.

Built with Expo SDK 58 (React Native), TypeScript, Expo Router and SQLite.

## Features

- **Salary and bachat:** add salary (one or more entries) and spend from it. Bachat = salary − salary kharcha, shown in red when negative.
- **Daily kharcha:** amount, category, date and note. Shows today's spending and recent entries; edit or delete by tapping a row.
- **Extra paise:** a separate pot (bonus, gifts). Spending it never touches bachat. Resets to zero every month.
- **Naya month:** closes the current month (it becomes read-only in History) and starts the next with its salary. If your salary is late, don't press it; entries keep going into the current month.
- **History:** every past month with its salary, kharcha, bachat, Extra and all entries.
- **Report:** saved amount or overspend, plus category-wise bars, for salary and Extra separately.
- **Backup and restore:** one JSON file you can keep on Drive, WhatsApp or Files. Restore replaces everything in one step, and a broken file changes nothing.
- **Account and lock:** register once with a name and a 4-digit PIN, then unlock with the PIN every time. Only a salted hash of the PIN is stored, in the Keychain / Android Keystore. Settings can change the PIN, lock the app or delete all data.
- **Settings:** language (Roman Urdu / English) and categories. Currency covers 43 currencies, searchable by country. Changing it changes only the symbol; amounts are not converted.

## Develop

```bash
npm install
npx expo start          # scan the QR code with Expo Go (Android / iPhone)
npx expo start --web    # browser preview at http://localhost:8081
npm test                # unit + database tests
npx tsc --noEmit        # typecheck
npx expo-doctor         # dependency / config check
```

Install new libraries with `npx expo install <package>` so the versions match the SDK.

The web preview is only for looking at the app. Keep one tab open: the browser database allows only one tab at a time. The date picker, dialogs and backup file handling are the browser's own versions.

### Code map

| Path | What |
|---|---|
| `src/app/` | Screens (Expo Router: every file is a route) |
| `src/domain/` | Pure logic: calculations (`calc.ts`), money parsing/formatting, dates |
| `src/db/` | SQLite schema and migrations, plus repositories for months, entries, categories, settings and backup |
| `src/i18n/` | `en.ts` / `ur.ts` dictionaries (a missing key is a compile error) |
| `src/components/`, `src/ui/` | Shared UI |
| `src/backup/` | Saving and picking backup files (`fileIO.ts` on phones, `fileIO.web.ts` in the browser) |
| `__tests__/` | Jest tests; the database tests run on Node's built-in SQLite |

Money is stored as integers in milli-units (amount × 1000), so there are no rounding errors. Totals are never stored; they are always computed from the entries.

## Install on your phone

You need a free Expo account: `npx eas-cli@latest login`.

### Android (APK)

```bash
npx eas-cli@latest build -p android --profile preview
```

When the build finishes, open the link on your phone, download the APK and install it. You may need to allow "Install unknown apps" for your browser.

The first build asks to create the EAS project and to generate an Android keystore: answer yes to both. Keep the same keystore (EAS stores it) so later APKs install as updates over the old one, keeping the data.

APK size is kept small in `app.json` (`expo-build-properties`): R8 minify, resource shrinking, and 64-bit ARM (`arm64-v8a`) only, which covers phones from about 2017 on. For an older 32-bit phone ("App not installed" / "not compatible"), build with `--profile preview-old-phones`, which adds `armeabi-v7a`.

### iPhone

- During development, use **Expo Go** (`npx expo start`, then scan the QR code with the Camera app).
- A standalone install needs an Apple Developer account ($99/year):

```bash
npx eas-cli@latest build -p ios --profile production
npx eas-cli@latest submit -p ios
```

Then install it from **TestFlight**. EAS builds in the cloud, so no Mac is needed.

## Install on Windows (desktop app)

The `desktop/` folder wraps the app's web build in Electron, so it runs in its own window with no browser, server or internet.

```bash
npm run desktop        # web export + Windows installer
```

This writes `desktop/dist/Smart-Wallet-Setup-1.0.0.exe`. Run it and choose a folder; it adds Start Menu and Desktop shortcuts. Windows SmartScreen may warn because the installer is not code-signed: choose **More info → Run anyway**.

Data is stored in `%APPDATA%\Smart Wallet` and survives updates (install a new build over the old one). Uninstalling keeps that folder; delete it to remove all data. Use **Backup and restore** to move data between the laptop and the phone.

To try it without installing: `cd desktop && npm start` (after `npm run export-web`).

## Publish to the stores (optional)

App IDs: `com.misrarai.smartwallet` (Android package and iOS bundle ID). Change these in `app.json` **before** the first store upload; they can't be changed after.

**Google Play** (one-time $25 developer account):
1. Build an AAB: `npx eas-cli@latest build -p android --profile production`.
2. In Play Console, create the app and fill in the store listing (screenshots, description). Data safety: no data collected or shared. Privacy policy: host [PRIVACY.md](PRIVACY.md) (for example on GitHub) and paste its link.
3. Upload to **Internal testing**, then promote to **Production**. `npx eas-cli@latest submit -p android` can upload for you once a Google service-account key is set up.

**App Store:** after `submit` (above), complete the App Store Connect listing. Privacy: "Data Not Collected". Then send it for review.

Build numbers are managed by EAS (`appVersionSource: remote`, `autoIncrement` on production). For a new release, raise `version` in `app.json`.
