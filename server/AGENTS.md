# AGENTS.md

Backend guidelines. These rules apply to the `server/` directory and complement the root `AGENTS.md` — architecture rules, cross-cutting import rules, naming, JSDoc, timestamps and the rest live there and apply here as well.

## Imports in server/db/schemas/

- Files in `server/db/schemas/` use **only relative paths** for all non-library imports — including references between schema files themselves (e.g. `./users.js`, not `~~/server/db/schemas/users.js`). The file extension is **always required** there (e.g. `../../../shared/constants/.../index.js`, `./spaces.js`) — not just for relative imports, but for every non-library import in schema files.

## JSDoc in server/db/schemas/

- Every Drizzle table declaration and every column in `server/db/schemas/` must have a JSDoc comment immediately before it. Add or maintain these comments when creating or changing a schema.
- Explain the table's responsibility and lifecycle. For columns, explain their meaning and relevant contracts: null/default semantics, supported states, ordering, units or calendar/timezone format, ownership and parent-deletion behavior. Describe application-enforced restrictions as such rather than implying that the database enforces them.
- Follow the root JSDoc format: an English summary followed by structured tags such as `@description` for extended explanation. Explain meaningful behavior instead of merely repeating a column name or SQL type.
