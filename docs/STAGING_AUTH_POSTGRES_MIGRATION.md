# Staging Authentication and PostgreSQL Migration Plan

Status: implementation branch only; no production changes.

## Current baseline

- Application: Next.js 14.2.5, React 18.3.1, Prisma 5.19.1.
- Prisma datasource currently uses SQLite.
- `src/lib/auth.ts` resolves every visitor to the single `hifz-student@local.dev` user.
- `src/features/hifz-tracking/actions.ts` is the identified server-side write path for Hifz status and relies on that resolver.
- Bookmarks are stored in browser localStorage; they are not account-synced.
- The Prisma schema already separates immutable Quran reference data from user-owned records.
- Neon Managed Better Auth is enabled on the Neon `staging` branch. Its Auth URL is stored only in the Neon project configuration; do not commit it or any cookie secret.

## Compatibility decision

Use the current `@neon/auth` SDK with the Next.js App Router integration. The official Neon guide explicitly says that `proxy.ts` replaces `middleware.ts` only in Next.js 16; earlier versions must use `middleware.ts`. Therefore this app's Next.js 14 baseline does not, by itself, require a framework upgrade. Preserve Next.js 14 unless an actual package/runtime compatibility test proves otherwise.

Official reference: https://neon.com/docs/auth/quick-start/nextjs-api-only

## Required implementation

1. Add the Neon Auth SDK with a reproducible lockfile update.
2. Add server auth initialization, the `/api/auth/[...path]` handler, and Next.js 14 `middleware.ts` route protection.
3. Add sign-up, sign-in, sign-out and session-aware UI. Do not expose auth secrets to client bundles.
4. Replace the fixed demo resolver with a verified server-side session lookup.
5. Map the verified Neon Auth user ID to an internal application `User` row. Make the mapping unique and deterministic; never accept a client-supplied user ID. The branch now adds nullable unique `User.authUserId`; existing demo rows remain unlinked.
6. Ensure every user-data query and mutation scopes ownership by the resolved internal user ID. Add two-account isolation tests.
7. Keep public Quran reference reads available without login where intended; require a valid session for personal progress writes and reads.

## PostgreSQL staging migration

1. Change the Prisma datasource to PostgreSQL on this isolated branch only.
2. Switch the datasource provider and Prisma migration lock to `postgresql`, then generate and review the initial PostgreSQL migration from the complete schema. The currently committed `20261224160000_add_user_auth_subject` migration is an additive SQL migration authored while the schema provider is still SQLite; do not run `prisma migrate deploy` against Neon until the provider switch and full PostgreSQL migration review are complete. The SQL uses `TEXT` and a nullable unique index, but that alone is not a substitute for a PostgreSQL-generated baseline.
3. Apply it only to the empty Neon staging application schema; do not modify `neon_auth`.
4. Import Quran reference data and verify expected Surah/Ayah counts, global ayah ordering, dataset checksum and Mutashabihat relationships.
5. Validate CRUD and ownership constraints with two distinct test accounts.
6. Keep SQLite local development available through a deliberate provider strategy or a separate local schema workflow; do not silently point a SQLite Prisma client at PostgreSQL.
7. Add backup/rollback instructions before any production migration.

## Release gates

- Auth API, cookie/session persistence, logout and protected-route tests pass.
- A user cannot read, update or delete another user's records by changing request IDs.
- Quran reference dataset integrity checks pass.
- Prisma validation, typecheck, build and CI pass.
- Production environment variables, production Neon Auth, production database and Render deployment remain untouched until separately approved.

## Explicitly out of scope for this branch

- Production deployment or production environment changes.
- Production database migration, reset, drop or data writes.
- Enabling Auth on the production Neon branch.
- Migrating browser bookmarks into account storage before authentication and database ownership tests pass.
