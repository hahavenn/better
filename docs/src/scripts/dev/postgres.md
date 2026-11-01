# scripts/dev/postgres.ts

This script manages the project-local PostgreSQL cluster in `.postgres/` and the separate `better_dev` and `better_test` databases. It locates the installed PostgreSQL tools through `pg_config`, starts the cluster on port `5433`, creates databases when needed, and applies committed Drizzle migrations.

Use `npm run db:dev` or `npm run db:test` to start the cluster and migrate the selected database. Keep that command running while using the database; stopping it also stops PostgreSQL. Because both databases share one project-local cluster, only one of these owner commands may run at a time, and starting the other while the cluster is active produces an explanatory error. Start the application separately with `npm run dev` on port `3000` for development or `npm run dev:test` on port `3002` for tests.

The `db:migrate:*` and `db:reset:*` commands may run against a cluster already owned by `db:dev` or `db:test`. When invoked without an active cluster, they start it temporarily and stop it after completing their work. To keep development and test applications running together, let `db:dev` own the cluster, prepare `better_test` with `npm run db:migrate:test`, and then start `npm run dev:test`; both databases remain available through the same PostgreSQL process. Reset commands recreate only the selected database, so API and Playwright resets of `better_test` leave `better_dev` intact. `db:stop` explicitly stops the cluster, and an active owner command then exits after detecting that PostgreSQL stopped.

PostgreSQL 16 or newer, including its server binaries and `pg_config`, must be installed locally. The cluster is development tooling and is ignored by Git.

See the [database migration guide](../../developerGuidelines/databaseMigrations.md) for normal schema changes, safe replacement of an unpublished `0000_init`, and the distinction between migrate and reset operations.

Source: [`scripts/dev/postgres.ts`](https://github.com/hahavenn/better/blob/main/scripts/dev/postgres.ts)

<<< ../../../../scripts/dev/postgres.ts
