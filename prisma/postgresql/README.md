# PostgreSQL schema and migrations

This directory is the PostgreSQL deployment schema. The root
`prisma/schema.prisma` and `prisma/migrations` remain SQLite for
local development and are intentionally not mixed with this history.

Validate and generate the PostgreSQL client with:

```sh
DATABASE_URL="$DATABASE_URL" npx prisma validate --schema prisma/postgresql/schema.prisma
DATABASE_URL="$DATABASE_URL" npx prisma generate --schema prisma/postgresql/schema.prisma
```

Apply this migration history only to a newly provisioned staging
PostgreSQL database after explicit environment review:

```sh
DATABASE_URL="$DATABASE_URL" npx prisma migrate deploy --schema prisma/postgresql/schema.prisma
```

Do not point these commands at production or an existing database
without a separately reviewed data migration plan. The initial
migration creates the full current schema from empty; it is not a
migration of existing SQLite data.
