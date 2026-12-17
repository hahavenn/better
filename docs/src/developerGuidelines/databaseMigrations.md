# Database migrations

Drizzle table definitions in [`server/db/schemas/`](https://github.com/hahavenn/better/tree/main/server/db/schemas) describe the current desired PostgreSQL schema. The committed [`drizzle/`](https://github.com/hahavenn/better/tree/main/drizzle) directory records how a database reaches that schema over time.

[[toc]]

## Migration files

Each numbered SQL file is an ordered database change. The initial `0000_init.sql` creates the complete starting schema. Files under `drizzle/meta/` are Drizzle Kit metadata: `_journal.json` records migration order, while each numbered snapshot describes the schema after the corresponding migration. Do not edit metadata manually.

Every database separately records applied migrations in `drizzle.__drizzle_migrations`. Consequently, migration files committed to the repository describe the available history, while the database table records how far one particular database has progressed.

## Normal schema changes

After changing a table definition, generate the next migration:

```sh
npm run db:generate
```

Review the generated SQL and metadata before applying them. In particular, check column types and nullability, defaults, indexes, unique constraints, foreign keys, deletion behavior, and any destructive statements. A rename must use `RENAME`; an incorrect drop-and-add sequence loses the old column data.

Apply committed migrations without deleting existing data:

```sh
npm run db:migrate:dev
npm run db:migrate:test
```

Commit the table definitions, generated SQL, snapshot, journal update, and related application changes together. Treat every migration that may have reached a persistent or shared database as immutable; correct it with another migration rather than rewriting history.

## Replacing the initial migration during early development

While `0000_init` is the sole migration and every database using it can be discarded, regenerate it from the current table definitions with:

```sh
npm run db:generate:initial
```

The generator also appends the required administrator-group seed using `USER_GROUP_IDS.ADMIN`; this data insert is not part of the structural Drizzle snapshot. Regenerating the initial migration preserves the same system-group UUID.

This command is intentionally destructive only to the committed migration files. It validates that `drizzle/` contains exactly the expected single initial migration and refuses to remove a longer history or unexpected files. It does not alter either PostgreSQL database.

Review the newly generated `drizzle/0000_init.sql`, then explicitly recreate the local databases that should use it:

```sh
npm run db:reset:dev
npm run db:reset:test
```

Both reset commands delete all data in the selected database before applying the complete migration history. A database that must retain its data marks the end of the initial-migration replacement phase, even if the application has not received a formal version number or release.

## Adding a required column to existing data

Adding `NOT NULL` directly can fail when the table already contains rows. Use a safe migration sequence: add a nullable column or a suitable default, populate existing rows, and only then set `NOT NULL`. Drizzle-generated SQL may be edited before it is applied or shared when a data backfill or a more precise transition is required.

## Choosing between migrate and reset

Use `db:migrate:*` for the normal forward-only update that preserves data. Use `db:reset:*` only when deliberately recreating a disposable local database, such as after replacing `0000_init`. Never edit the ignored `.postgres/` cluster files directly.
