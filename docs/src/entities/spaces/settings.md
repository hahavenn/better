# Space settings

Space configuration has two levels: `baseSettings` belongs to the core space and is shared by all types, while `settings` belongs to a specific type. Both are logically part of a space but are persisted in dedicated one-to-one tables.

[[toc]]

## Base settings

`baseSettings` is always present in list and full representations. Its schema is [`SpaceBaseSettingsSchema`](https://github.com/hahavenn/better/blob/main/shared/schemas/spaces/baseSettings/_.ts), and its default is declared in [`DEFAULT_BASE_SETTINGS`](https://github.com/hahavenn/better/blob/main/shared/constants/spaces/baseSettings.ts).

| Setting                  | Default | Meaning                                                                                                       |
| ------------------------ | ------- | ------------------------------------------------------------------------------------------------------------- |
| `deleteRequiresPassword` | `false` | Requires the owner's current password before the space can be deleted or deletion protection can be disabled. |
| `pinned`                 | `false` | Places the space before unpinned spaces in the tab list.                                                      |

`space_base_settings` uses `spaceId` as its primary key and a foreign key with `ON DELETE CASCADE`. The row is created in the same transaction as the space, so its absence means inconsistent data rather than optional settings. Base settings are read and mutated by the common space services.

## Type-specific settings

The `settings` key exists in full representations and creation or update data, but not in list responses. A type with settings owns a strict schema and a one-to-one settings table. A type without settings returns `settings: null` and has no settings-registry entry; the key is never conditionally absent from a full entity.

Settings rows have no timestamps. They share the space lifecycle, and changing them updates `spaces.updatedAt` in the same transaction.

## Server registry

[`server/repositories/spaces/settings/_.ts`](https://github.com/hahavenn/better/blob/main/server/repositories/spaces/settings/_.ts) maps each applicable type to a repository providing reads and transaction methods for creation and partial update. Settings rows are deleted through their `ON DELETE CASCADE` ownership foreign keys.

Space services select the adapter by `type` and pass its method into the common repository transaction. The space repository never imports a type-specific settings repository. The internal `spaceId` column is removed before settings reach an API response.

## Validation and frontend

Creation requires the complete settings object declared by the type. Update accepts a partial settings object through that type's `__toUpdateMap` entry. Omitting `settings` leaves it unchanged; sending it for a type without settings is an error.

The shared default registry in [`shared/constants/spaces/settings/_.ts`](https://github.com/hahavenn/better/blob/main/shared/constants/spaces/settings/_.ts) supplies type-specific creation defaults, while [`app/components/spaces/settings/_.ts`](https://github.com/hahavenn/better/blob/main/app/components/spaces/settings/_.ts) selects the type-owned creation UI. Active-space settings may also appear through the type's `more` component. Common components know neither the fields nor their labels.

Base settings use a separate shared default. `pinned` remains mutable through the general space update contract. Deletion protection is security-sensitive: creation may set its initial value, but an existing space changes it only through `PATCH /api/spaces/:spaceId/deletion-protection`. Enabling needs no password; disabling submits and verifies the owner's current password in the same atomic operation. The general space update validator rejects `deleteRequiresPassword` so a caller cannot bypass that rule.

## Adding a setting

1. Add the non-null column and migration to the type's settings table.
2. Add the field to the type's Zod settings schema and update schema.
3. Add its default to the shared type settings constant.
4. Add its control and localized strings to type-owned UI.
5. Update affected validator, repository, service, API, frontend, and test coverage.

The common space services and repository do not need structural changes when an already registered type gains a field.

## Creation policy and Passwords

`REQUIRE_CREATION_PROTECTION` requires account-password deletion protection for a new Passwords space. The standard endpoint can disable it later with the account password. The optional master password controls entry access independently. The creation panel produces initial protection values with `settings: null`. There is no per-type settings row or settings update adapter. See [Password protection](./passwords/security.md).
