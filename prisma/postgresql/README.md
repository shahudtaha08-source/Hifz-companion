# PostgreSQL schema and migrations

This directory is the PostgreSQL deployment schema. The root
`prisma/schema.prisma` and `prisma/migrations` remain SQLite for
local development and are intentionally not mixed with this history.

## Separate Prisma clients

The SQLite client remains generated at the default `@prisma/client` path.
The PostgreSQL schema generates a separate client under
`src/generated/postgresql`; that generated directory is ignored by Git.

Use the explicit scripts from the repository root:

```sh
npm run db:validate:sqlite
npm run db:validate:postgresql
npm run db:generate:sqlite
npm run db:generate:postgresql
npm run db:generate:all
```

Generating the PostgreSQL client does **not** switch the running app to
PostgreSQL. The application runtime still uses the SQLite/default client
until a separately reviewed runtime adapter and deployment build path are
implemented and tested.

## Migration history

Check the staging migration state with:

```sh
npx prisma migrate status --schema prisma/postgresql/schema.prisma
```

The staging baseline was applied through the Neon branch migration workflow
and then reconciled with Prisma using `migrate resolve --applied`.
Do not run `migrate deploy` against the already-baselined staging database
unless a new, reviewed migration is pending.

Do not point these commands at production or an existing database
without a separately reviewed data migration plan. The initial
migration creates the full current schema from empty; it is not a
migration of existing SQLite data.
