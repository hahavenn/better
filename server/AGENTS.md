# AGENTS.md

Backend guidelines. These rules apply to the `server/` directory and complement the root `AGENTS.md` — architecture rules, cross-cutting import rules, naming, JSDoc, timestamps and the rest live there and apply here as well.

## Imports in server/db/schemas/

- Files in `server/db/schemas/` use **only relative paths** for all non-library imports — including references between schema files themselves (e.g. `./users.js`, not `~~/server/db/schemas/users.js`). The file extension is **always required** there (e.g. `../../../shared/constants/.../index.js`, `./workspaces.js`) — not just for relative imports, but for every non-library import in schema files.
