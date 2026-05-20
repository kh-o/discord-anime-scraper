## Discord Anime Finale Notifier Bot

TypeScript Discord bot that scans AniList for anime that *just finished airing* and posts an embed to your configured server channel.

### Features

- Slash commands only: `/setup`, `/anime`, `/completed`
- Scheduler: runs every 12 hours (UTC) + once on startup
- Duplicate-safe announcements via Postgres + Prisma (`announced_anime`)

### Requirements

- Node.js 20+ (latest LTS recommended)
- Postgres database (Supabase supported)

### Setup (local)

1. Install deps:
   - `npm install`
2. Create `.env` from `.env.example`:
   - `DISCORD_TOKEN=...`
   - `CLIENT_ID=...` (Discord application client id)
   - `DATABASE_URL=...` (Supabase or local Postgres)
3. Initialize Prisma:
   - `npm run prisma:generate`
   - For local dev DB: `npx prisma migrate dev --name init`
   - For production/Supabase: `npm run prisma:migrate`
4. Register slash commands:
   - Global: `npm run register`
   - Guild-only (faster iteration): set `GUILD_ID` in `.env`, then `npm run register`
5. Run the bot:
   - Dev: `npm run dev`
   - Prod build: `npm run build && npm start`

### Usage

- `/setup channel:#anime-updates` (admin-only): sets where notifications are posted per server.
- `/anime title:<name>`: shows AniList details (TV/ONA/OVA only).
- `/completed days:<n> [genres] [mode]`: lists recently completed anime (max 15).

### Docker

- Build: `docker build -t anime-finale-bot .`
- Run: `docker run --rm --env-file .env anime-finale-bot`

For a local Postgres, use:

- `docker compose up -d`
- Set `DATABASE_URL=postgresql://postgres:postgres@postgres:5432/animebot?schema=public` in `.env`
- Run migrations (once): `docker compose run --rm bot npm run prisma:migrate`
