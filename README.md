# 🏴‍☠️ Onepiecedle

Onepiecedle is a daily guessing game where players try to identify characters from the One Piece universe, inspired by Wordle. Each guess is evaluated on the server and returns color-coded feedback and directional hints until you find the character of the day.

![Onepiecedle](onepiecedle-view.png)

## 🚀 Stack & Highlights

- **Framework:** Next.js (App Router, Server Components, TypeScript) + Tailwind CSS
- **Database:** PostgreSQL on Neon with Prisma ORM (`@prisma/adapter-neon` + `@neondatabase/serverless`)
- **Serverless Daily Rotation:** On-demand challenge generation in `America/Sao_Paulo` timezone (no external cron required), with 30-day non-repetition and `P2002` concurrency safety
- **Anti-Cheat API:** The daily answer and locked hints never leak to the client; all guesses and hint thresholds (`5` and `8` distinct active characters) are validated server-side with Zod
- **UX & Persistence:** Debounced keyboard search, Framer Motion 3D cell flip on new guesses only, versioned `localStorage` persistence with automatic rollover cleanup, and spoiler-free result sharing
- **Wiki Importer:** Idempotent MediaWiki Action API CLI (`scripts/import-characters/`) that imports ~238 canonical characters from East Blue through Egghead/Elbaf with local thumbnails and a strict quality gate

## 💫 Getting Started

### 1. Environment variables

Copy `.env.example` to `.env` and fill in your Neon PostgreSQL connection strings:

```dotenv
DATABASE_URL="postgresql://USER:PASSWORD@HOST-pooler.REGION.aws.neon.tech/DBNAME?sslmode=require"
DIRECT_URL="postgresql://USER:PASSWORD@HOST.REGION.aws.neon.tech/DBNAME?sslmode=require"
```

### 2. Install & run migrations

```bash
npm install
npx prisma generate
npm run db:migrate
```

### 3. Import characters from the One Piece Wiki

```bash
# Preview without writing to the database or downloading images
npm run import:characters -- --dry-run

# Import all curated characters and download thumbnails to public/characters/
npm run import:characters
```

Optional flags: `--only="Monkey D. Luffy,Roronoa Zoro"`, `--refresh-images`.

### 4. Run locally & test

```bash
npm run dev
npm test
npm run typecheck
npm run lint
npm run build
```

## ☁️ Deploying to Vercel

1. Set `DATABASE_URL` (Neon pooled URL) and `DIRECT_URL` (Neon direct URL) in Vercel Environment Variables.
2. Build command: `npm run build` (runs `prisma generate && next build`).
3. Ensure database migrations (`npm run db:deploy`) and character import have been run against the target Neon database.
