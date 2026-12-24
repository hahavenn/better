# Space schemas and data shapes

Space schemas are split between a common base and maps of type-specific schemas. This keeps the core contract independent of fields owned by types while still producing concrete runtime validation and TypeScript unions.

[[toc]]

## Base and list shapes

[`SpaceBaseSchema`](https://github.com/hahavenn/better/blob/main/shared/schemas/spaces/_.ts) is a strict Zod object containing `id`, `type`, `name`, `description`, `archivedAt`, `baseSettings`, `userId`, `createdAt`, and `updatedAt`. `name` and `description` are nullable and length-constrained, IDs are UUID v4 strings, and timestamps require millisecond-precision UTC values through `z.iso.datetime({ precision: 3 })`.

The base schema intentionally does not declare `settings` or `values`; their shapes depend on `type`. `GET /api/spaces` returns `SpaceBase[]`, including `baseSettings` but excluding both type-specific keys. Its optional `type` query filter is validated by [`SpacesGetQuerySchema`](https://github.com/hahavenn/better/blob/main/shared/schemas/spaces/getQuery.ts).

## Full shape

The full schema map in [`shared/schemas/spaces/__fullMap/`](https://github.com/hahavenn/better/tree/main/shared/schemas/spaces/__fullMap) associates every supported type with a concrete response schema. Each schema spreads the common shape, narrows `type` to a literal, and explicitly declares `settings` and `values`.

The `SpaceFull` shared type is derived from the outputs of this map and can be discriminated by `type`. Full representations follow the no-key-flickering rule: a type with settings returns its object, while a type without settings declares and returns `settings: null`.

## Creation shape

[`SpaceToCreateSchema`](https://github.com/hahavenn/better/blob/main/shared/schemas/spaces/toCreate.ts) validates common creation fields. Creation rejects `archivedAt`. New spaces and duplicates start with `archivedAt: null`. `id` must be `null`; `createdAt` and `updatedAt` may be `null` so a synchronization client can omit them; and optional `tempId` correlates an input item with its batch result.

The map in [`shared/schemas/spaces/__toCreateMap/`](https://github.com/hahavenn/better/tree/main/shared/schemas/spaces/__toCreateMap) validates the required type-specific `type`, `settings`, and `values`. The validator parses the base and type-specific parts separately and combines them. Creation fails with `Unsupported space type` when no type schema is registered, and a supplied `updatedAt` requires `createdAt`.

`POST /api/spaces` accepts an array. Its result separates generated IDs in `success` from per-item reasons in `failed` and returns `tempId` in either branch when supplied.

## Update shape

[`SpaceToUpdateSchema`](https://github.com/hahavenn/better/blob/main/shared/schemas/spaces/toUpdate.ts) permits partial changes to mutable common fields. It excludes identity, ownership, type, creation time, and base settings. The validator parses partial `baseSettings` separately and parses optional `settings` with the schema registered for the existing space type.

Both list and full objects always include `archivedAt`. A UTC timestamp with exactly three fractional digits marks an archived space. A PATCH with `archivedAt: null` restores the space. Omission preserves its current state. Send pinning and archive changes separately.

An empty update is rejected. A type without a settings schema may update common fields and `baseSettings`, but sending `settings` is an error. The space type itself cannot be changed by the patch endpoint.

## Types and validators

Shared space types live in [`shared/types/spaces/`](https://github.com/hahavenn/better/tree/main/shared/types/spaces) and are derived from Zod outputs. API response aliases live in [`shared/apiResponses/spaces/`](https://github.com/hahavenn/better/tree/main/shared/apiResponses/spaces), and thin validation wrappers live in [`shared/validators/spaces/`](https://github.com/hahavenn/better/tree/main/shared/validators/spaces).

See the [entity schema guide](../../developerGuidelines/entitiesSchemas.md) for project-wide schema organization and stable-shape rules.

## Sensitive values

[Passwords](./passwords/_.md) declares null settings. Its creation values identify a fresh context and either client or server protection. Full values are limited to a summary. Dedicated command schemas under `shared/schemas/spaces/values/passwords/` validate access, projections, versions and batches. The common layer transports these shapes without inspecting entries.
