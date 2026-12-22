# Kharcha

A personal, offline expense tracker for Android and iPhone. It tracks the monthly salary, daily kharcha (spending) and a separate Extra portion, and works out bachat (savings) from your entries. No account, no internet, and the data stays on the phone.

Built with Expo SDK 58 (React Native), TypeScript, Expo Router and SQLite.

## Features

- **Salary and bachat:** add salary (one or more entries) and spend from it. Bachat = salary − salary kharcha, shown in red when negative.
- **Daily kharcha:** amount, category, date and note. Shows today's spending and recent entries; edit or delete by tapping a row.
- **Extra paise:** a separate pot (bonus, gifts). Spending it never touches bachat. Resets to zero every month.
- **Naya month:** closes the current month (it becomes read-only in History) and starts the next with its salary. If your salary is late, don't press it; entries keep going into the current month.
- **History:** every past month with its salary, kharcha, bachat, Extra and all entries.
- **Report:** saved amount or overspend, plus category-wise bars, for salary and Extra separately.
- **Backup and restore:** one JSON file you can keep on Drive, WhatsApp or Files. Restore replaces everything in one step, and a broken file changes nothing.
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

### iPhone

- During development, use **Expo Go** (`npx expo start`, then scan the QR code with the Camera app).
- A standalone install needs an Apple Developer account ($99/year):

```bash
npx eas-cli@latest build -p ios --profile production
npx eas-cli@latest submit -p ios
```

Then install it from **TestFlight**. EAS builds in the cloud, so no Mac is needed.

## Publish to the stores (optional)

App IDs: `com.misrarai.kharcha` (Android package and iOS bundle ID). Change these in `app.json` **before** the first store upload; they can't be changed after.

**Google Play** (one-time $25 developer account):
1. Build an AAB: `npx eas-cli@latest build -p android --profile production`.
2. In Play Console, create the app and fill in the store listing (screenshots, description). Data safety: no data collected or shared. Privacy policy: host [PRIVACY.md](PRIVACY.md) (for example on GitHub) and paste its link.
3. Upload to **Internal testing**, then promote to **Production**. `npx eas-cli@latest submit -p android` can upload for you once a Google service-account key is set up.

**App Store:** after `submit` (above), complete the App Store Connect listing. Privacy: "Data Not Collected". Then send it for review.

Build numbers are managed by EAS (`appVersionSource: remote`, `autoIncrement` on production). For a new release, raise `version` in `app.json`.
