# Code style and module conventions

Biome is the source of truth for formatting and lint rules. This page documents the project conventions that determine module boundaries, imports, naming, comments, and type placement beyond automatic formatting.

[[toc]]

## Imports

Nuxt auto-imports are disabled. Import every helper, component, type, and project value explicitly.

- Use `~~/` for imports that cross project roots, such as code under `shared/` or `server/`.
- Use `~/` for frontend modules rooted in `app/`.
- Import Nuxt and Nitro helpers such as `defineEventHandler`, `createError`, and `useI18n` explicitly from `#imports`.
- Prefer an alias over a long relative path. Relative imports are appropriate for siblings in the same package.
- Relative project imports include the `.js` extension in TypeScript source so emitted module resolution remains explicit.
- Import the exact module required by the consumer. Do not create barrel files or use `export *`.

Files under `server/db/schemas/` are an exception to the alias preference: every non-library import in a Drizzle schema is relative and includes its file extension, including imports from other schema files and from `shared/`.

## Type placement

| Location               | Use                                                                                                 |
| ---------------------- | --------------------------------------------------------------------------------------------------- |
| Adjacent `types.ts`    | Public props, emits, models, unions, and provide/inject contracts owned by one component.           |
| `app/types/`           | Frontend-only types shared by multiple modules and not owned by one component.                      |
| `server/types/`        | Types that reference server-only values or describe server-internal entities.                       |
| `shared/types/`        | Business and entity types used by both client and server, normally derived from shared Zod schemas. |
| `shared/apiResponses/` | Successful API response-body types mirroring route structure.                                       |

If any client code needs a type, it cannot live in `server/types/`.

## Naming

- Files and directories use `camelCase`.
- Constants use `SNAKE_UPPER_CASE`.
- Exported functions normally use an anonymous `export default`; the file supplies the public name.
- Module-private helpers use the `__` prefix, for example `server/services/spaces/__create.ts`.
- In entity schema folders, `_.ts` contains the base description and reusable property schemas use a single prefix such as `_id.ts`.
- Private schema machinery and maps use the `__` prefix, such as `__fullMap/` and `__toCreateMap/`.

Follow the [entity schema guide](./entitiesSchemas.md) for entity field ordering, derived schemas, timestamps, and stable shapes.

## Utility modules

When a cohesive utility exposes several operations through one object, give it a dedicated folder. Its `index.ts` imports implementations from `__<operation>.ts` files, assembles a named object and exports that object by default. Keep operation bodies in their implementation files. This assembly module defines the utility interface; it does not re-export the folder's files as a barrel.

If operations share dependencies or state, initialize them in an internal module such as `__context.ts`. Implementations import that module directly rather than their own `index.ts`, preventing import cycles and duplicate instances. Preserve the intended lifecycle: module-owned infrastructure can share one context, while request- or session-owned state must remain scoped to its owner.

For example, `server/utils/files/storage/` assembles disk operations in `index.ts` and initializes its tus store and locker in `__context.ts`. The common private root is resolved separately in `server/utils/files/__filesContext.ts`, which both resumable storage and one-shot attachments import directly without coupling their implementations. The parent `server/utils/files/index.ts` assembles the named `FilesUtils` object without initializing storage. The tus endpoint and all resumable storage operations must use the same locker to coordinate writes, publication and cancellation within the process.

Keep a small standalone function in a single file. This convention applies to utilities with several distinct operations behind a common interface; it does not require a folder for every helper or a bulk refactor of existing utilities.

## Comments and JSDoc

Write code comments in English. Comments should explain a contract, constraint, or non-obvious decision rather than restating the next line.

A JSDoc summary sentence comes first. Put extended explanation and structured information under proper tags:

- `@description` for extended behavior or context.
- `@param <name> - <description>` for every documented parameter.
- `@return` for the result contract.
- `@template <Name> - <description>` for a generic parameter.

Keep comments together with the field or member they document when reordering entity definitions.

Use multiline JSDoc blocks with `/**` and `*/` on their own lines. Align each `*` one space after the containing declaration's indentation, separate the summary and tag sections with a blank `*` line, and put extended `@description` text on the following lines. Wrap comment prose at about 80 columns, including indentation, with readable continuation lines for long tags. This applies to code comments; Markdown paragraphs keep the unwrapped format described below.

Every plugin under `server/plugins/` or `app/plugins/`, including client-only and server-only Nuxt plugins, needs a JSDoc comment immediately before its definition. Explain why the plugin is needed and which application behavior it initializes or maintains; include relevant execution timing and resource cleanup when applicable. A filename or a statement that the code registers a plugin does not explain its purpose. Add or maintain this comment whenever a plugin is added or changed.

Every route middleware under `app/middleware/`, including global and named middleware, needs a JSDoc comment immediately before its definition. Explain why it is needed and which navigation behavior or constraint it enforces; include relevant checks, redirects and execution conditions when applicable. A filename or a statement that the code registers middleware does not explain its purpose. Add or maintain this comment whenever middleware is added or changed.

Every Drizzle table declaration and every column under `server/db/schemas/` must have a JSDoc comment immediately before it. Explain the table's responsibility and lifecycle, and each column's meaning and relevant contracts: null/default semantics, supported states, ordering, units or calendar/timezone format, ownership and parent-deletion behavior. Distinguish application-enforced restrictions from database constraints. Add or maintain these comments when creating or changing a schema; follow the same English summary and structured-tag format. See [`server/AGENTS.md`](https://github.com/hahavenn/better/blob/main/server/AGENTS.md) for the backend-specific rule.

## Markdown

Write each prose paragraph or list item as one logical source line. Do not manually wrap Markdown to a fixed width. File links use GitHub `blob` URLs, while directory links use `tree` URLs.

Use VitePress source includes for definitions that already contain useful comments and would otherwise be duplicated, such as Drizzle table regions. Link to the source of truth for large or generated type lists instead of copying them into prose.
