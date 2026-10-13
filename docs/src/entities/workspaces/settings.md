# Workspace settings

Workspace configuration has two levels: `baseSettings` belongs to the core workspace and is shared by all types, while `settings` belongs to a specific type. Both are logically part of a workspace but are persisted in dedicated one-to-one tables.

[[toc]]

## Base settings

`baseSettings` is always present in list and full representations. Its schema is [`WorkspaceBaseSettingsSchema`](https://github.com/hahavenn/better/blob/main/shared/schemas/workspaces/baseSettings/_.ts), and its default is declared in [`DEFAULT_BASE_SETTINGS`](https://github.com/hahavenn/better/blob/main/shared/constants/workspaces/baseSettings.ts).

| Setting | Default | Meaning |
| --- | --- | --- |
| `pinned` | `false` | Places the workspace before unpinned workspaces in the tab list. |

`workspace_base_settings` uses `workspaceId` as its primary key and a foreign key with `ON DELETE CASCADE`. The row is created in the same transaction as the workspace, so its absence means inconsistent data rather than optional settings. Base settings are read and mutated by the common workspace services.

## Type-specific settings

The `settings` key exists in full representations and creation or update data, but not in list responses. A type with settings owns a strict schema and a one-to-one settings table. A type without settings returns `settings: null` and has no settings-registry entry; the key is never conditionally absent from a full entity.

Settings rows have no timestamps. They share the workspace lifecycle, and changing them updates `workspaces.updatedAt` in the same transaction.

## Server registry

[`server/repositories/workspaces/settings/_.ts`](https://github.com/hahavenn/better/blob/main/server/repositories/workspaces/settings/_.ts) maps each applicable type to a repository providing reads and transaction methods for creation and partial update. Settings rows are deleted through their `ON DELETE CASCADE` ownership foreign keys.

Workspace services select the adapter by `type` and pass its method into the common repository transaction. The workspace repository never imports a type-specific settings repository. The internal `workspaceId` column is removed before settings reach an API response.

## Validation and frontend

Creation requires the complete settings object declared by the type. Update accepts a partial settings object through that type's `__toUpdateMap` entry. Omitting `settings` leaves it unchanged; sending it for a type without settings is an error.

The shared default registry in [`shared/constants/workspaces/settings/_.ts`](https://github.com/hahavenn/better/blob/main/shared/constants/workspaces/settings/_.ts) supplies creation defaults, while [`app/components/workspaces/settings/_.ts`](https://github.com/hahavenn/better/blob/main/app/components/workspaces/settings/_.ts) selects the type-owned creation UI. Active-workspace settings may also appear through the type's `more` component. Common components know neither the fields nor their labels.

## Notes settings

| Setting | Default | Meaning |
| --- | --- | --- |
| `progressBar` | `false` | Shows progress calculated from completed values in completable notes. |
| `defaultExpanded` | `true` | Starts note-value accordions expanded on desktop; mobile starts collapsed. |
| `deleteWithoutConfirm` | `false` | Deletes notes and note values without a confirmation dialog. |

These fields live in `workspace_notes_settings`. See [Notes workspace](./notes/_.md) for their behavior.

## Adding a setting

1. Add the non-null column and migration to the type's settings table.
2. Add the field to the type's Zod settings schema and update schema.
3. Add its default to the shared type settings constant.
4. Add its control and localized strings to type-owned UI.
5. Update affected validator, repository, service, API, frontend, and test coverage.

The common workspace services and repository do not need structural changes when an already registered type gains a field.
