# scripts/dev/rmDB.ts

This script removes a SQLite database file from the project root. Pass the database name without the `.db` extension; the name may contain only letters, numbers, underscores, and hyphens.

The package scripts use it to remove `dev.db` before recreating the development database or when running `npm run scripts:dev:db:rm`.

Source: [`scripts/dev/rmDB.ts`](https://github.com/hahavenn/better/blob/main/scripts/dev/rmDB.ts)

<<< ../../../../scripts/dev/rmDB.ts#rmDB
