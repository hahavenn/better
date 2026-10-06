# Workspace schemas and data shapes

Workspace schemas are split between a common base and maps of type-specific schemas. This keeps the core contract independent of fields owned by types while still producing concrete runtime validation and TypeScript unions.

[[toc]]

## Base and list shapes

[`WorkspaceBaseSchema`](https://github.com/hahavenn/better/blob/main/shared/schemas/workspaces/_.ts) is a strict Zod object containing `id`, `type`, `name`, `description`, `baseSettings`, `userId`, `createdAt`, and `updatedAt`. `name` and `description` are nullable and length-constrained, IDs are UUID v4 strings, and timestamps require millisecond-precision UTC values through `z.iso.datetime({ precision: 3 })`.

The base schema intentionally does not declare `settings` or `values`; their shapes depend on `type`. `GET /api/workspaces` returns `WorkspaceBase[]`, including `baseSettings` but excluding both type-specific keys. Its optional `type` query filter is validated by [`WorkspacesGetQuerySchema`](https://github.com/hahavenn/better/blob/main/shared/schemas/workspaces/getQuery.ts).

## Full shape

The full schema map in [`shared/schemas/workspaces/__fullMap/`](https://github.com/hahavenn/better/tree/main/shared/schemas/workspaces/__fullMap) associates every supported type with a concrete response schema. Each schema spreads the common shape, narrows `type` to a literal, and explicitly declares `settings` and `values`.

The `WorkspaceFull` shared type is derived from the outputs of this map and can be discriminated by `type`. Full representations follow the no-key-flickering rule: a type with settings returns its object, while a type without settings declares and returns `settings: null`.

## Creation shape

[`WorkspaceToCreateSchema`](https://github.com/hahavenn/better/blob/main/shared/schemas/workspaces/toCreate.ts) validates common creation fields. `id` must be `null`; `createdAt` and `updatedAt` may be `null` so a synchronization client can omit them; and optional `tempId` correlates an input item with its batch result.

The map in [`shared/schemas/workspaces/__toCreateMap/`](https://github.com/hahavenn/better/tree/main/shared/schemas/workspaces/__toCreateMap) validates the required type-specific `type`, `settings`, and `values`. The validator parses the base and type-specific parts separately and combines them. Creation fails with `Unsupported workspace type` when no type schema is registered, and a supplied `updatedAt` requires `createdAt`.

`POST /api/workspaces` accepts an array. Its result separates generated IDs in `success` from per-item reasons in `failed` and returns `tempId` in either branch when supplied.

## Update shape

[`WorkspaceToUpdateSchema`](https://github.com/hahavenn/better/blob/main/shared/schemas/workspaces/toUpdate.ts) permits partial changes to mutable common fields. It excludes identity, ownership, type, creation time, and base settings. The validator parses partial `baseSettings` separately and parses optional `settings` with the schema registered for the existing workspace type.

An empty update is rejected. A type without a settings schema may update common fields and `baseSettings`, but sending `settings` is an error. The workspace type itself cannot be changed by the patch endpoint.

## Notes shape

The current Notes full schema adds this type-owned shape to the workspace base:

```ts
{
  type: "notes";
  settings: {
    progressBar: boolean;
    defaultExpanded: boolean;
    deleteWithoutConfirm: boolean;
  };
  values: NoteBaseWithValues[];
}
```

Each note in `values` contains its own `values` array of note values. See [Notes workspace](./notes/_.md), [Note](./notes/note.md), and [Note value](./notes/noteValue.md).

## Types and validators

Shared workspace types live in [`shared/types/workspaces/`](https://github.com/hahavenn/better/tree/main/shared/types/workspaces) and are derived from Zod outputs. API response aliases live in [`shared/apiResponses/workspaces/`](https://github.com/hahavenn/better/tree/main/shared/apiResponses/workspaces), and thin validation wrappers live in [`shared/validators/workspaces/`](https://github.com/hahavenn/better/tree/main/shared/validators/workspaces).

See the [entity schema guide](../../developerGuidelines/entitiesSchemas.md) for project-wide schema organization and stable-shape rules.
