# Tilawa

**Read. Listen. Reflect.**

Tilawa is a Quran experience designed to support reading, listening, reflection, memorization, and revision.

## Features

- Quran reading with Surah, Juz, and page navigation.
- Arabic Quran text and available translations.
- Audio recitation with multiple reciters.
- Ayah-level playback, repeat controls, and synchronization.
- Bookmarks and daily Ayah.
- Reading preferences, themes, and typography customization.
- Hifz memorization tracking and revision sessions.
- Per-Ayah notes and mistake tracking.
- Revision streaks and memorization workflows.
- Mutashabihat (similar Ayah) exploration.
- Responsive layouts for mobile, tablet, and desktop.

## Technology

- Next.js
- React
- TypeScript
- Prisma
- SQLite for local development

## Getting Started

Prerequisite: Node.js 20.9.0 or newer.

1. Copy `.env.example` to `.env` and confirm `DATABASE_URL` points to a new local
   SQLite database (the example uses `prisma/dev.db`).

2. Install dependencies and generate Prisma Client:

       npm install
       npm run db:generate

3. Initialize the local database and reference data:

       npm run setup

   `npm run setup` applies the Prisma schema, imports Quran data, and builds the
   Mutashabihat index. It writes to the database selected by `DATABASE_URL`;
   use it only with a new/disposable local database, never a production or
   user-data database.

4. Start the development server:

       npm run dev

Open http://localhost:3000.

## Available Scripts

| Command | Description |
|---|---|
| npm run dev | Start development server |
| npm run build | Build the application |
| npm start | Start production server |
| npm run lint | Run ESLint |
| npm run typecheck | Run TypeScript checks |
| npm run db:generate | Generate Prisma Client |
| npm run db:studio | Open Prisma Studio |
| npm run import:quran | Import Quran data |
| npm run build:mutashabihat-index | Build Mutashabihat index |
| npm run setup | Initialize a new local database and reference data |

## Data attribution

The local Hafs/Madani mushaf metadata snapshot was derived from
[`quran-meta` 6.0.17](https://github.com/quran-center/quran-meta), copyright
Quran-Center, and is distributed under MIT; the required notice is in
[`scripts/import-quran/QURAN-META-NOTICE.txt`](./scripts/import-quran/QURAN-META-NOTICE.txt).
Hizb boundary values were cross-checked against the Quran.com API for Madani
pages 9, 33, and 599–604, including rub numbers 4, 5, 13, 239, and 240.
Quran text and translations have separate sources and provenance, recorded by
the importer and in the database.

## Important

Tilawa is a reading, listening, memorization, and revision aid. It does not replace a qualified Quran teacher for Tajweed, Ijazah, or verification of memorization.

## Project Status

Tilawa is under active development. Some capabilities may depend on available Quran data, audio sources, and local configuration.
