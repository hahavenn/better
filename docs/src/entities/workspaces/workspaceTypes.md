# Workspace types

A workspace type is a vertical package supplying the schemas, persistence adapters, services, UI, localization, and tests that turn the common container into a concrete feature. Core code dispatches through maps keyed by `WorkspaceType`; it does not switch on type-owned fields.

[[toc]]

## Identity and shared schemas

[`WORKSPACE_TYPES`](https://github.com/hahavenn/better/blob/main/shared/constants/workspaces/types.ts) contains supported values. `WORKSPACE_TYPES_TUPLE` repeats them as a literal tuple for Zod and Drizzle, with a unit test keeping both declarations aligned.

Every type also has a localized display name in `app/constants/workspaces/typeNames/`; this registry is complete for every `WorkspaceType`. A type may register an icon in `app/constants/workspaces/typeIcons.ts`.

Each type declares runtime shapes in these maps:

| Registration | Responsibility |
| --- | --- |
| `__fullMap/` | Full response with literal `type`, `settings`, and `values`. |
| `__toCreateMap/` | Required type-specific creation data. |
| `__toUpdateMap/` | Partial settings accepted during update. |

Full schemas declare stable keys explicitly. A type without settings uses `settings: z.null()`, and a type without initial values still declares its `values` contract. Shared TypeScript unions are derived from these maps.

## Server adapters

Server extension points are separated by capability:

- The settings repository map loads and mutates type settings.
- The values getter builds `values` for a full workspace.
- The values creation map prepares and inserts initial values.
- The values deletion map removes type-owned data.
- The duplicate adapter converts a full entity into fresh creation data.

The service chooses adapters and passes transaction callbacks to the common repository. A type owns child services and repositories below `server/services/workspaces/values/<type>/` and `server/repositories/workspaces/values/<type>/`; its API routes live below `/api/workspaces/:workspaceId/`.

## Frontend package

The frontend exposes four optional component registries under `app/components/workspaces/`:

| Registry | Responsibility |
| --- | --- |
| `content/_.ts` | Main active-workspace content. |
| `controls/_.ts` | Type controls in the workspace header. |
| `more/_.ts` | Type entries in the common options dropdown. |
| `settings/_.ts` | Settings used while creating a workspace. |

Absence from one component registry is valid. Type components own their UI strings in adjacent locale JSON files and use local i18n scope. Common workspace components and stores must not embed knowledge of type-owned fields.

## Required and optional capabilities

Every type requires a registered identifier, full and creation schemas, localized display name, coherent `settings` and `values` shapes, persistence/full-response adapters for owned data, and appropriate tests. Settings, initial values, duplication, content, controls, more-options content, and a dedicated icon may be omitted only when the type's contract explicitly supports their absence.

## Adding a type

1. Register the identifier in `WORKSPACE_TYPES` and `WORKSPACE_TYPES_TUPLE`.
2. Add full and create schemas and, when applicable, settings and update schemas.
3. Add shared derived types, defaults, and helpers.
4. Add tables and migrations for settings and child entities.
5. Add repositories and services and register every supported adapter.
6. Add endpoints for type-owned child operations.
7. Add localized names, an optional icon, and applicable UI components.
8. Add local translations for every supported locale.
9. Add helpers and tests mirroring the source structure.
10. Add `docs/src/entities/workspaces/<type>/` with an overview and child-entity pages.

The current [`notes`](./notes/_.md) implementation is the reference package for a type using every major extension point.
