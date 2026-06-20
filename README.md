# Habit Tracker

A full-stack habit tracking application with reminders, analytics, and dark mode.

## Quick Start

```bash
npm install
cd server && npm install && cd ../client && npm install && cd ..
docker compose up -d
npm run seed
npm run dev
```

Open http://localhost:5173 — login with `alex@habits.com` / `habit123`

## Tech Stack

- **Frontend:** React 19, Vite, Tailwind CSS v4, Recharts, Lucide React
- **Backend:** Node.js, Express, Mongoose
- **Database:** MongoDB 7 (Docker)
- **Auth:** JWT with bcryptjs

## Documentation

See `SETUP.txt` for full setup guide.
