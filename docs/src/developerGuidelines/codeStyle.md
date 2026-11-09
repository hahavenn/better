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

## Comments and JSDoc

Write code comments in English. Comments should explain a contract, constraint, or non-obvious decision rather than restating the next line.

A JSDoc summary sentence comes first. Put extended explanation and structured information under proper tags:

- `@description` for extended behavior or context.
- `@param <name> - <description>` for every documented parameter.
- `@return` for the result contract.
- `@template <Name> - <description>` for a generic parameter.

Keep comments together with the field or member they document when reordering entity definitions.

## Markdown

Write each prose paragraph or list item as one logical source line. Do not manually wrap Markdown to a fixed width. File links use GitHub `blob` URLs, while directory links use `tree` URLs.

Use VitePress source includes for definitions that already contain useful comments and would otherwise be duplicated, such as Drizzle table regions. Link to the source of truth for large or generated type lists instead of copying them into prose.
