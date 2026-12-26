# StreakUp — Gamified Daily Habit Tracker

StreakUp is a minimal, RPG-inspired daily habit tracker built with **React Native (Expo + TypeScript + Expo Router)** and **Node.js / Express / TypeScript / MongoDB Atlas**.

**Core Loop:** Complete your daily habits → Increase streak → Earn +10 XP → Level up & evolve your RPG hero.

---

## Download Android App (APK)

- **Direct download:** [StreakUp-v1.0.0.apk](https://github.com/0MRX0-00/StreakMaintainer/releases/download/v1.0.0/StreakUp-v1.0.0.apk)
- **All releases:** [GitHub Releases (latest)](https://github.com/0MRX0-00/StreakMaintainer/releases/latest)

| Spec | Value |
| --- | --- |
| Version | `v1.0.0` |
| Package ID | `com.streakup.app` |
| Min Android | `minSdk 24` (Android 7.0+) |
| ABIs | Universal (`arm64-v8a`, `armeabi-v7a`, `x86`, `x86_64`) |
| Size | ~`95.5 MiB` (`100,123,276` bytes) |
| Signing | SHA256withRSA (v1+v2+v3) self-signed |
| SHA-256 | `EF6EFC66CB463CAEE547819EE6B6CF195D0FF121C0F851BADCE7285F078F1B32` |

**Install & backend note:** Allow installing unknown apps on Android, install the APK, and launch **StreakUp**. This local preview APK is configured for the local Wi-Fi backend `http://10.1.42.37:5000`. To point it to another backend or LAN IP, update `mobile/.env` (`EXPO_PUBLIC_API_URL`) and rebuild with `.\gradlew.bat assembleRelease` inside `mobile/android`.

> **Upgrading from an older build?** If Android reports *"App not installed as package appears to be invalid"*, uninstall any previously installed StreakUp build (`com.streakup.app`) first before installing this re-signed APK.

---

## Project Structure

```text
.
├── backend/
│   ├── src/
│   │   ├── config/        # Environment validation & MongoDB connection
│   │   ├── controllers/   # Express route handlers (auth, habit, progress)
│   │   ├── middleware/    # JWT auth middleware & error handler
│   │   ├── models/        # Mongoose User, Habit & Progress schemas + indexes
│   │   ├── routes/        # /api/auth, /api/habit, /api/progress
│   │   ├── services/      # Auth, Habit, Progress (atomic updates) & Luxon date logic
│   │   ├── utils/         # ApiError class
│   │   ├── app.ts         # Express app setup
│   │   └── server.ts      # Entry point
│   ├── tests/             # Vitest + Supertest + mongodb-memory-server integration tests
│   ├── .env.example
│   └── package.json
│
├── mobile/
│   ├── app/               # Expo Router screens ((auth)/login, (auth)/register, (app)/index, (app)/profile, settings)
│   ├── components/        # MonthlyActivityTracker, HabitCard, PixelHudBar, PixelIcons, Theme, etc.
│   ├── services/          # API client, SecureStore token wrapper, AuthContext, inventoryService, config
│   ├── .env.example
│   ├── app.json
│   └── package.json
│
└── README.md
```

---

## Features

- **Secure Authentication:** Registration & login with normalized email unique index, `bcrypt` password hashing, JWT bearer tokens, `Expo SecureStore` persistence across restarts, and protected routes.
- **Daily Habits:** Create, edit, and delete multiple daily habits per user (up to 20) with complete user data isolation.
- **All-Tasks-Completed LeetCode Streak Engine:**
  - `+10 XP` per completed habit (deducted when uncompleted via `POST /api/progress/uncomplete`); every `100 XP` increases level by 1 (`LEVEL = floor(totalXp / 100) + 1`).
  - Your global streak increments **only** on days when **all** active habits are completed; undoing a completion re-evaluates and reverts today's streak if no longer all done.
  - Uses `luxon` with the user's IANA timezone and UTC timestamps to handle local calendar days and DST transitions accurately.
  - Uses MongoDB atomic `findOneAndUpdate` and unique completion indexes to prevent duplicate XP rewards on same-day or concurrent requests.
  - Deleting a habit never wipes prior consecutive streak days.
  - Resets `currentStreak` when a calendar day is missed while preserving `longestStreak` permanently.
- **1-Month LeetCode-Style Activity Tracker:**
  - Rendered via `mobile/components/MonthlyActivityTracker.tsx` on `mobile/app/(app)/profile.tsx` (the old standalone Calendar module has been removed).
  - Displays a 1-month daily completion grid powered by `GET /api/progress/history?month=YYYY-MM&timezone=...`.
- **Evolving RPG Hero:**
  - **Level 1–4:** Beginner
  - **Level 5–9:** Apprentice
  - **Level 10+:** Warrior
  - Includes level-up celebration animation.

---

## Setup & Running Locally

### 1. Backend Setup

1. Navigate to `backend/` and install dependencies:
   ```bash
   cd backend
   npm install
   ```
2. Create `backend/.env` from `backend/.env.example`:
   ```env
   PORT=5000
   MONGODB_URI=your_mongodb_connection_string
   JWT_SECRET=your_secure_random_secret
   JWT_EXPIRES_IN=1d
   ```
   > Use a strong random string (at least 16 characters) for `JWT_SECRET` and your MongoDB Atlas connection string for `MONGODB_URI`. Never commit `.env`.

3. Start the backend API:
   ```bash
   npm run dev
   ```
   Or build and run for production:
   ```bash
   npm run build
   npm start
   ```

4. Run backend tests & typecheck:
   ```bash
   npm run typecheck
   npm test
   ```

### 2. Mobile App Setup (Expo)

1. Navigate to `mobile/` and install dependencies:
   ```bash
   cd mobile
   npm install
   ```
2. Create `mobile/.env` from `mobile/.env.example`:
   ```env
   EXPO_PUBLIC_API_URL=http://192.168.1.100:5000
   ```
   - **Physical device (Expo Go):** Set `EXPO_PUBLIC_API_URL` to your computer's local Wi-Fi IPv4 address (e.g., `http://192.168.x.x:5000`).
   - **Android Emulator:** Set `EXPO_PUBLIC_API_URL=http://10.0.2.2:5000`.
   - Do **not** use `localhost` for Android emulator or physical device testing.

3. Start Expo:
   ```bash
   npx expo start
   ```
   Then press `a` for Android emulator, `i` for iOS simulator, or scan the QR code in Expo Go.

### 3. Build Local Android APK

Prerequisites: **JDK 17** and the **Android SDK** (`ANDROID_HOME` configured).

1. Set `EXPO_PUBLIC_API_URL` in `mobile/.env` to the backend URL your device can reach.
2. From `mobile/`, generate the native Android project:
   ```bash
   npx expo prebuild --platform android
   ```
3. Ensure `mobile/android/local.properties` points to your Android SDK (`sdk.dir=...`).
4. Build the release APK from `mobile/android/`:
   ```powershell
   .\gradlew.bat assembleRelease --no-daemon
   ```
   Output: `mobile/android/app/build/outputs/apk/release/app-release.apk`.

---

## REST API Endpoints

### Auth
- `POST /api/auth/register` — Register a new user
- `POST /api/auth/login` — Authenticate and receive JWT
- `GET /api/auth/me` — Get current authenticated user (Bearer JWT required)

### Habit (Bearer JWT required)
- `GET /api/habit` — Get user's daily habits
- `POST /api/habit` — Create a daily habit
- `PUT /api/habit/:id` — Update a daily habit
- `DELETE /api/habit/:id` — Delete a daily habit (re-syncs today's streak without wiping history)

### Progress (Bearer JWT required)
- `GET /api/progress` — Get streak, status (`completed` / `at_risk` / `inactive`), XP, level, character stage, and today's completion counts
- `POST /api/progress/complete` — Atomically mark a habit complete (+10 XP; increments streak only when all active habits are done)
- `POST /api/progress/uncomplete` — Undo today's completion for a habit (-10 XP; reverts today's streak if no longer all done)
- `GET /api/progress/history?month=YYYY-MM&timezone=...` — Get 1-month completion history and per-day activity breakdown
