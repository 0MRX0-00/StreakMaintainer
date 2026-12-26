# StreakForge — Daily Streak Maintainer & Analytics App

A local-first, **Obsidian + Ember + Emerald** glassmorphic daily habit and streak tracker built with **Next.js 15**, **React 19**, **TypeScript**, **Tailwind CSS v4**, **Recharts**, and **Capacitor 6**. Every day follows a strict all-or-nothing rule: complete **100%** of your tasks (with at least 1 task logged) to earn a Streak Day.

## Download Android App (APK)

Install **StreakForge v2.0.0** directly on Android as a standalone, **100% offline** app (all data stays in local device storage):

- **Direct APK Download:** [StreakForge-v2.0.0.apk](https://github.com/0MRX0-00/StreakMaintainer/releases/download/v2.0.0/StreakForge-v2.0.0.apk)
- **Latest Release:** [StreakMaintainer Releases (latest)](https://github.com/0MRX0-00/StreakMaintainer/releases/latest)
- **Release Page:** [v2.0.0 — StreakForge](https://github.com/0MRX0-00/StreakMaintainer/releases/tag/v2.0.0)

| Property | Value |
| --- | --- |
| Package ID | `com.streakforge.app` |
| Version | `2.0.0` (`versionCode 2`) |
| Android Compatibility | `minSdk 22` (Android 5.1+) / `targetSdk 34` (Android 14) |
| Size | `3,449,162` bytes (~3.29 MB) |
| Signature | `RSA 2048` (`SHA256withRSA`), APK Signature Schemes **v1 + v2 + v3** |
| Cert SHA-256 | `550e72ca10316fee0c66071145c8b3102a0c696d411eeb2018933395fe08f42e` |
| APK SHA-256 | `1EF1534D4B65F4A569C386A1B8DCF7839469FA31816445266F3423CB0FD57519` |
| Offline | 100% offline — local-only storage (`localStorage`), no account or server required |

## Features

- **Redesigned Obsidian + Ember + Emerald Glassmorphic UI**
  - Dark obsidian surfaces (`#07090e`) with translucent glass cards, ember streak accents, and emerald completion highlights — matched across Android splash, window, status bar, and navigation bar to eliminate startup flash.
  - **Hero Streak Spotlight** with an animated SVG progress ring reflecting today's completion state and streak status.
  - **Streak Tier Milestones** with live progress tracking: `Spark (3d)` → `Blaze (7d)` → `Inferno (14d)` → `Titan (30d)` → `Phoenix (60d)` → `Legend (100d)`.
  - **7-Day Momentum Strip** summarizing the most recent week at a glance alongside core KPI cards (**Current Streak**, **Max Streak**, **Monthly Streak Days**, and **Monthly Completion Rate**).
  - **Native-Feeling 3-Tab Mobile Bottom Navigation** (`Today`, `Insights`, `Reminders`) with smooth glass chrome, safe-area padding, and subtle indicator states.
- **All-or-Nothing Streak Engine**
  - **Active** (ember glowing flame): today is 100% complete and locked in.
  - **Pending** (pulsing amber flame): yesterday was a streak day — finish today's remaining tasks to keep the streak alive.
  - **Broken** (muted slate flame): neither today nor yesterday hit 100%.
  - Pure, DST-safe local-timezone `YYYY-MM-DD` date math with live midnight rollover detection.
- **5-Level Glowing Heatmap & AreaChart Analytics**
  - Calendar-aligned **single-month** `Sun–Sat` grid with `Prev` / `Today` / `Next` month navigation and glowing 5-level emerald intensity styling (`0%`, `1–33%`, `34–66%`, `67–99%`, and `100% Streak Day`).
  - Interactive hover/focus popover tooltips plus a persistent mobile-friendly detail bar.
  - **Monthly Completion Trend** Recharts emerald gradient **AreaChart** with responsive axis ticks and SSR-safe mounting.
- **Daily Task Manager & Recurring Habits**
  - Quick-add form with `Enter` submit, priority levels (`Low` / `Medium` / `High`), and **Repeat Daily** toggle.
  - Live progress bar with exact completion copy and instant celebration toast + deterministic CSS confetti burst when earning a streak day.
  - Accessible checkboxes, inline edit (`Enter` to save, `Esc` to cancel), interactive `Daily` / `Once` recurring toggle, and touch-friendly delete controls.
  - Recurring templates automatically materialize into today on app load and midnight rollover without duplicating items or mutating past history.
- **Native Android Local Notifications & Smart Reminders**
  - Overhauled native scheduling powered by **`@capacitor/local-notifications`** with a **rolling 7-day schedule** (`IDs 1001–1007`, `allowWhileIdle: true`) so reminders keep firing even when the app is closed or the device is in Doze mode.
  - Exact alarm support (`SCHEDULE_EXACT_ALARM` and `USE_EXACT_ALARM`) with runtime status checks and quick Settings navigation on Android 12+.
  - Android 13+ **`POST_NOTIFICATIONS`** permission with 1-tap opt-in request and automatic permission/schedule sync when returning to the app (`@capacitor/app`).
  - **`RECEIVE_BOOT_COMPLETED`** persistence so scheduled daily reminders survive device reboots (along with `WAKE_LOCK` and `VIBRATE`).
  - Dedicated Android notification channels: **`streakforge_reminder_sound`** with custom PCM chime (`streak_chime.wav`) and **`streakforge_reminder_silent`** with a genuinely silent PCM tone (`silent_tone.wav`) so silent mode never falls back to the system ringtone.
  - Monochrome white notification icon (`ic_stat_flame`) tinted with ember accent (`#f97316`).
  - **Smart suppression** automatically skips today's reminder when today is already 100% complete while keeping upcoming days scheduled.
  - **Test Reminder** preview (`ID 9999`) fires immediately without marking today's real reminder as sent (`lastNotifiedDate` stays unchanged).
  - Clean web fallback using the **Web Notification API** (with optional Web Audio chime) and a dismissible **In-App Reminder Banner**.

## Project Structure

```text
app/
  globals.css                # Obsidian/Ember/Emerald Tailwind v4 theme tokens & glass styles
  layout.tsx                 # Root dark-mode layout and metadata
  page.tsx                   # Client dashboard assembling tabs, store, reminders, and UI
components/
  CelebrationToast.tsx       # 100% streak toast with deterministic CSS confetti burst
  InAppReminderBanner.tsx    # Dismissible reminder banner & test preview badge
  KpiHeader.tsx              # Hero streak ring, tier milestones, 7-day strip & KPI cards
  MobileNavBar.tsx           # 3-tab glassmorphic mobile bottom nav (Today/Insights/Reminders)
  MonthlyHeatmap.tsx         # Single-month 5-level glowing Sun–Sat activity heatmap
  MonthlyTrendChart.tsx      # Recharts emerald gradient AreaChart for daily completion
  ReminderSettingsModal.tsx  # Modal & inline Reminders view for schedule & permissions
  TaskManager.tsx            # Daily task list, progress bar, quick-add & inline edit
hooks/
  useDailyReminder.ts        # Native/web scheduling, permission sync, chime & test preview
  useStreakStore.ts          # Client state, localStorage hydration, midnight rollover
lib/
  nativeNotifications.ts     # Capacitor Android channels, permissions & rolling 7-day alarms
  storageRepository.ts       # Swappable StreakRepository (localStorage v1 key)
  streakEngine.ts            # Pure date, streak, heatmap, trend & reminder logic
  streakEngine.test.ts       # Vitest unit tests for core engine invariants
types/
  streak.ts                  # Shared TypeScript interfaces and union types
```

## Data Model

Core interfaces defined in [`types/streak.ts`](types/streak.ts):

- **`Task`**: `{ id, title, completed, isRecurring, priority, createdAt, templateId? }`
- **`DailyLog`**: `{ date, tasks, completedCount, totalCount, isStreakDay }` (`date` is local `YYYY-MM-DD`; `isStreakDay` is `totalCount > 0 && completedCount === totalCount`)
- **`StreakMetrics`**: `{ currentStreak, maxStreak, monthlyStreakDays, monthlyCompletionRate, lastCompletedDate, streakState, daysInSelectedMonth }`
- **`ReminderSettings`**: `{ enabled, time, soundEnabled, lastNotifiedDate }` (`time` is 24-hour `HH:MM`)

Persistence is isolated behind `StreakRepository` in [`lib/storageRepository.ts`](lib/storageRepository.ts) (using localStorage key `streak_maintainer_v1`), making it straightforward to swap in a REST API or database adapter later.

## Scripts

```bash
npm run dev          # Start the Next.js development server
npm run build        # Create a production build
npm run build:static # Build static export to out/ (for Capacitor APK)
npm run start        # Serve the production build
npm run typecheck    # Run TypeScript type checking (tsc --noEmit)
npm test             # Run Vitest unit tests (vitest run)
```

## Building the Android APK

Prerequisites: Node.js, JDK 17 (`JAVA_HOME`), and Android SDK (`ANDROID_HOME`) with `platforms;android-34` and `build-tools;34.0.0`.

> Note: `android/` is intentionally gitignored in this repository. Generate and sync it locally before building the APK.

```bash
npm install
npm run build:static
npx cap add android     # First time only (android/ is gitignored)
npx cap sync android
cd android && ./gradlew assembleRelease --no-daemon
```

The unsigned APK is emitted at `android/app/build/outputs/apk/release/app-release-unsigned.apk`. Align with `zipalign -f 4` and sign with `apksigner sign` (v1 + v2 + v3) using your release keystore.
