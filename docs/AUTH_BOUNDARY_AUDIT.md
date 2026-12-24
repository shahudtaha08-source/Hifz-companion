# Authentication Boundary Audit

Status: read-only audit on `feat/staging-neon-auth-postgres`. No runtime code or database was changed by this audit.

## Confirmed identity and data paths

| Surface | Current behavior | Authentication implication |
|---|---|---|
| `src/lib/auth.ts` | Every request resolves to one cached/upserted `hifz-student@local.dev` user. | Not authentication. All visitors share the same identity and progress. |
| `src/app/page.tsx` | Dashboard calls `getCurrentUserId()` before loading overall progress and weak ayahs. | Dashboard progress is shared across visitors today. |
| `src/app/hifz/page.tsx` | Loads progress using `getCurrentUserId()`. | My Hifz is not private today. |
| `src/features/hifz-tracking/actions.ts` | `setAyahStatus` resolves the same fixed user and writes/deletes `AyahStatus`. | The only identified server action write path is shared-user scoped, not session scoped. |
| `src/services/hifzProgressService.ts` | Read functions accept an internal `userId` and filter user-owned `AyahStatus` rows by it. | Service shape is reusable, but callers must supply a trusted server-derived ID only. |
| `src/features/quran-reader/bookmarks.ts` | Bookmarks are stored in browser localStorage. | Device/browser-local, not account-synced; no cross-account backend exposure. |

## Public API routes reviewed

- `GET /api/ayahs/[id]`: retrieves a Quran reference ayah.
- `GET /api/mutashabihat/[ayahId]`: retrieves Quran reference text and precomputed similarity matches.
- `GET /api/search?q=...`: searches Quran reference text.

These routes expose reference content, not user-owned progress, and currently have no personal-data writes. Keep public reference browsing available without sign-in unless a separate abuse/rate-limit decision changes that policy.

## Schema findings

- `User.email` is unique, but the current schema has no unique external-auth subject field.
- Mapping by email alone is not a robust identity key: email can change and must not be treated as the immutable auth subject.
- Add a nullable unique `authUserId` (or equivalent provider subject field) to `User` before enabling account mapping. Backfill/linking of the legacy demo user must be an explicit migration decision; do not silently attach its progress to the first person who signs in.
- All personal models already carry an internal `userId` directly or through a parent relation. The collection-item model is owned through `MutashabihatCollection.userId`; enforce that ownership in every future collection mutation.

## Required implementation order

1. Add and lock the supported Neon Auth SDK in a reproducible install environment.
2. Implement server-only Neon Auth initialization and Next.js 14 App Router auth handler.
3. Implement a verified server session helper; reject missing/invalid sessions for personal data.
4. Add unique `User.authUserId` mapping and a safe migration policy for the legacy demo account.
5. Replace the fixed resolver. Do not accept `userId` from form data, query parameters, route params, or client props as proof of identity.
6. Protect `/hifz`, dashboard personal progress sections, and all future personal-data routes/actions. Public Quran reference routes remain public.
7. Add two-account isolation tests for reads, updates, deletes, and collection ownership.
8. Add explicit sign-in/sign-up/sign-out UI and session persistence tests.

## Current blockers / not done

- No auth SDK dependency or lockfile change has been made.
- No auth API route, middleware, login UI, or session resolver has been implemented.
- No `authUserId` schema migration has been generated or applied.
- No PostgreSQL app-schema migration or Quran dataset import has been run on Neon.
- No user data has been migrated, merged, or reassigned.
- No production environment, database, Auth configuration, or Render deployment has been changed.

## Safety rule

Until the real session resolver and ownership tests are implemented, do not describe this application as multi-user/private. Do not deploy this branch to production. The legacy shared demo user must not be silently repurposed as a real account.
