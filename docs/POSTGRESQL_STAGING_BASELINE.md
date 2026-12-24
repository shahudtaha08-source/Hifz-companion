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
