# PostgreSQL staging baseline

The application currently keeps its root Prisma schema and migration history on SQLite for local development.

The staging PostgreSQL schema is generated into `prisma/postgresql/` by
`.github/workflows/staging-postgres-preview.yml`. It has an independent
migration lock and initial migration history; do not mix it with
`prisma/migrations`.

The generated initial migration represents the complete current Prisma data
model, including the nullable unique `User.authUserId` provider-subject field.
It creates a fresh schema from empty. It does not migrate existing SQLite
records, import Quran data, or alter Neon Auth's managed `neon_auth` schema.

Before applying it, verify the Neon staging branch/database identity and take
a staging backup/snapshot where supported. Apply only to the intended empty
staging application schema. Never run this baseline against production or an
existing database with data.

For a staging deployment, generate Prisma Client with
`--schema prisma/postgresql/schema.prisma` and run
`prisma migrate deploy --schema prisma/postgresql/schema.prisma` only after
the target environment has been explicitly verified.


## Current Neon staging state (2026-12-24)

The reviewed baseline has been applied to Neon project `old-boat-46891233`,
branch `staging` (`br-divine-feather-biebtqp2`), database
`hifz_companion`.

Post-application verification found:

- 15 application base tables in `public`.
- 9 managed authentication base tables in `neon_auth`; this schema was preserved.
- All 15 application tables were empty immediately after baseline creation.
- `public._prisma_migrations` did not exist.

The baseline DDL was applied by the Neon migration workflow, not by Prisma CLI.
Therefore, the schema exists but Prisma's migration history has not yet been
recorded. This is a deliberate stop point: **do not run `prisma migrate deploy`
yet**, because Prisma could attempt to create the already-existing tables.

## Reconcile Prisma migration history

Run this from a trusted environment with the staging-only PostgreSQL URL set
as `DATABASE_URL`. Do not use a production URL.

```bash
npx prisma migrate resolve --applied 20261224170000_postgresql_baseline --schema prisma/postgresql/schema.prisma
npx prisma migrate status --schema prisma/postgresql/schema.prisma
```

The first command records the already-applied baseline in Prisma's migration
ledger without re-running its DDL. Prisma CLI computes and stores the migration
checksum from the committed SQL file. The second command should report the
baseline as applied and no pending migrations.

Do not manually insert a row into `_prisma_migrations` or fabricate its
checksum. If the staging connection URL is not available in a trusted
environment, stop and obtain it from the Neon Console; do not expose it in
chat, source control, workflow logs, or shell history.

Only after the history is reconciled and independently verified should a
staging-only `prisma migrate deploy` be considered. This does not authorize
production changes or deployment.
