# StreakUp — Gamified Daily Habit Tracker

StreakUp is a minimal, RPG-inspired daily habit tracker built with **React Native (Expo + TypeScript + Expo Router)** and **Node.js / Express / TypeScript / MongoDB Atlas**.

**Core Loop:** Complete your daily habit → Increase streak → Earn +10 XP → Level up & evolve your RPG hero.

---

## Project Structure

```text
.
├── backend/
│   ├── src/
│   │   ├── config/        # Environment validation & MongoDB connection
│   │   ├── controllers/   # Express route handlers
│   │   ├── middleware/    # JWT auth middleware & error handler
│   │   ├── models/        # Mongoose User & Progress schemas + indexes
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
│   ├── app/               # Expo Router screens ((auth)/login, (auth)/register, (app)/index)
│   ├── components/        # RpgCharacter, XpProgressBar, HabitCard, LevelUpBanner, Theme
│   ├── services/          # API client, SecureStore token wrapper, AuthContext, config
│   ├── .env.example
│   ├── app.json
│   └── package.json
│
└── README.md
```

---

## Features

- **Secure Authentication:** Registration & login with normalized email unique index, `bcrypt` password hashing, JWT bearer tokens, `Expo SecureStore` persistence across restarts, and protected routes.
- **One Daily Habit:** Create, edit, and delete one daily habit per user with complete user data isolation.
- **Atomic Streak & XP Engine:**
  - `+10 XP` per completed day; every `100 XP` increases level by 1 (`LEVEL = floor(totalXp / 100) + 1`).
  - Uses `luxon` with the user's IANA timezone and UTC timestamps to handle local calendar days and DST transitions accurately.
  - Uses MongoDB atomic `findOneAndUpdate` to prevent duplicate XP rewards on same-day or concurrent requests.
  - Resets `currentStreak` when a calendar day is missed while preserving `longestStreak` permanently.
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

---

## REST API Endpoints

### Auth
- `POST /api/auth/register` — Register a new user
- `POST /api/auth/login` — Authenticate and receive JWT
- `GET /api/auth/me` — Get current authenticated user (Bearer JWT required)

### Habit (Bearer JWT required)
- `GET /api/habit` — Get user's daily habit
- `POST /api/habit` — Create user's single daily habit
- `PUT /api/habit` — Update user's daily habit
- `DELETE /api/habit` — Delete user's daily habit

### Progress (Bearer JWT required)
- `GET /api/progress` — Get streak, XP, level, character stage, and completion status
- `POST /api/progress/complete` — Atomically mark today's habit complete (+10 XP)
