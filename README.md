# StreakForge — Daily Streak Maintainer & Analytics App

A local-first, dark-mode daily habit and streak tracker built with **Next.js 15**, **React 19**, **TypeScript**, **Tailwind CSS v4**, and **Recharts**. Every day follows a strict all-or-nothing rule: complete **100%** of your tasks (with at least 1 task logged) to earn a Streak Day.

## Download Android App (APK)

Install **StreakForge** directly on Android as a standalone, **100% offline** app (all data stays in local device storage):

- **Direct APK Download:** [StreakForge-v1.0.0.apk](https://github.com/0MRX0-00/StreakMaintainer/releases/download/v1.0.0/StreakForge-v1.0.0.apk)
- **Latest Release:** [StreakMaintainer Releases (latest)](https://github.com/0MRX0-00/StreakMaintainer/releases/latest)
- **Release Page:** [v1.0.0 — StreakForge](https://github.com/0MRX0-00/StreakMaintainer/releases/tag/v1.0.0)

| Property | Value |
| --- | --- |
| Package ID | `com.streakforge.app` |
| Version | `1.0.0` (`versionCode 1`) |
| Android Compatibility | `minSdk 22` (Android 5.1+) / `targetSdk 34` (Android 14) |
| Size | `3,379,044` bytes (~3.22 MB) |
| Signature | `SHA256withRSA` (2048-bit), APK Signature Schemes **v1 + v2 + v3** |
| SHA-256 | `1692d058830af6cfa5bee90958090355918c4c0ed799880f42c1e09e4075c8da` |
| Offline | 100% offline — local-only storage (`localStorage`), no account or server required |

## Features

- **All-or-Nothing Streak Engine**
  - **Active** (orange glowing flame): today is 100% complete and locked in.
  - **Pending** (pulsing yellow flame): yesterday was a streak day, finish today's remaining tasks to keep the streak alive.
  - **Broken** (muted gray flame): neither today nor yesterday hit 100%.
  - Tracks **Current Streak**, **Max Streak**, **Monthly Streak Days**, and **Monthly Completion Rate**.
  - Pure, DST-safe local-timezone `YYYY-MM-DD` date math with live midnight rollover detection.
- **Single-Month LeetCode Heatmap & Trend Analytics**
  - Calendar-aligned **single-month** `Sun–Sat` grid with `Prev` / `Today` / `Next` month navigation.
  - 5-level emerald intensity scale: `0%` (`#1c2128`), `1–33%` (`#0e4429`), `34–66%` (`#006d32`), `67–99%` (`#26a641`), and `100%` Streak Day (`#39d353`).
  - Interactive hover/focus popover tooltips plus a persistent mobile-friendly detail bar.
  - **Monthly Completion Trend** bar chart powered by Recharts with per-bar intensity coloring and SSR-safe mounting.
- **Daily Task Manager & Recurring Habits**
  - Quick-add form with `Enter` submit, priority levels (`Low` / `Medium` / `High`), and **Repeat Daily** toggle.
  - Live progress bar with exact 0 / partial / 100% completion copy and instant celebration toast + deterministic CSS confetti burst when earning a streak day.
  - Accessible checkboxes, inline edit (`Enter` to save, `Esc` to cancel), interactive `Daily` / `Once` recurring toggle, and touch-friendly delete controls.
  - Recurring templates automatically materialize into today on app load and midnight rollover without duplicating items or mutating past history.
- **Custom Daily Streak Reminders (Smart Suppression & Fallbacks)**
  - Configurable reminder time (`<input type="time">` with 12-hour preview), enable/disable switch, and gentle Web Audio chime toggle.
  - Explicit opt-in **Web Notification API** permission request (never prompted automatically on page load).
  - Always falls back cleanly to a dismissible **In-App Reminder Banner** and includes a **Test Reminder** preview button.
  - Silently suppressed if today is already 100% complete and fires at most once per day.
- **Two-Month Demo Seed & Safe Reset**
  - One-click **Load Demo Data** / **Reload Demo** populates the previous month plus current month up to today with realistic task variety, all 5 heatmap intensities, a 9-day active run ending yesterday, and 2 of 4 tasks completed today (`Pending` state).
  - Two-click inline **Reset** clears all stored data without native browser alerts.

## Project Structure

```text
app/
  globals.css                # Tailwind v4 theme tokens, animations, dark scrollbars
  layout.tsx                 # Root dark-mode layout and metadata
  page.tsx                   # Client dashboard assembling store, reminders, and UI
components/
  CelebrationToast.tsx       # 100% streak toast with deterministic CSS confetti burst
  InAppReminderBanner.tsx    # Dismissible reminder banner & test preview badge
  KpiHeader.tsx              # Brand top bar, reminder badge, demo/reset, 4 KPI cards
  MonthlyHeatmap.tsx         # Single-month 5-level Sun–Sat activity heatmap
  MonthlyTrendChart.tsx      # Recharts daily completion bar chart
  ReminderSettingsModal.tsx  # Accessible modal for reminder schedule & permissions
  TaskManager.tsx            # Daily task list, progress bar, quick-add & inline edit
hooks/
  useDailyReminder.ts        # Timer check, Web Notification API, audio chime & banner
  useStreakStore.ts          # Client state, localStorage hydration, midnight rollover
lib/
  demoData.ts                # Deterministic 2-month demo dataset generator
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

```bash
npm install
npm run build:static
npx cap add android     # First time only (android/ is gitignored)
npx cap sync android
cd android && ./gradlew assembleRelease --no-daemon
```

The unsigned APK is emitted at `android/app/build/outputs/apk/release/app-release-unsigned.apk`. Align with `zipalign -f -P 16 4` and sign with `apksigner sign` (v1 + v2 + v3) using your release keystore.
