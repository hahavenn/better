# API validation

Treat every request value as untrusted. Validate bodies, route parameters, and query parameters before passing them to business logic.

## Schemas

Reusable Zod schemas live in [`shared/schemas/`](https://github.com/hahavenn/better/tree/main/shared/schemas) and are organized by entity. Define a field once and compose derived create, update, query, and response schemas from that definition.

Use `z.strictObject` when unexpected properties must be rejected. Entity timestamps use `z.iso.datetime({ precision: 3 })` so they accept only the project's millisecond-precision UTC representation.

Keep entity keys in the project order: identity, content, state or display, relations, and timestamps. Separate these groups with blank lines.

## Validator wrappers

Thin parsing wrappers live in [`shared/validators/`](https://github.com/hahavenn/better/tree/main/shared/validators). They accept `unknown`, call the relevant schema with `safeParse`, and return validated data or the user-facing validation error in the common `ValidatorResult` shape.

Endpoint handlers use validators rather than duplicating Zod parsing or validation messages.

## Stable response shapes

Do not make an entity key conditionally disappear when it exists only for some variants of that entity. Keep the key present and use `null` when there is no value.

The schemas must encode this contract explicitly. For example, every full workspace contains `settings`: workspace types with settings provide the settings object, while types without settings declare and return `settings: null`.

See [Entity schemas](../entitiesSchemas.md) for the wider schema organization conventions.
