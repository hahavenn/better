# Space types

A space type is a vertical package that supplies the type-owned schemas, persistence adapters, services, UI, localization, tests, and documentation used by the common space container. Core code dispatches through maps keyed by `SpaceType`; it does not switch on type-owned fields.

Every type has a registered identifier, full and creation contracts, a localized display name, coherent `settings` and `values` shapes, persistence or full-response adapters for owned data, and appropriate tests. Settings, initial values, duplication, content, controls, more-options content, and a dedicated icon are optional only when the type's contract explicitly supports their absence.

Static common operation support is declared for every type in [`SPACE_TYPE_CAPABILITIES`](https://github.com/hahavenn/better/blob/main/shared/constants/spaces/capabilities.ts), currently with an explicit `duplicate` boolean. The server adapter map requires an implementation for `true` and `null` for `false`; the client and server use the same declaration. This describes type support, separately from authorization and the current state of an entity.

Settings applicability is derived from full schemas, without a separate flag: object settings require compatible schemas, defaults, update contracts and repositories; types declaring `settings: null` omit those registrations. Full/create schema maps and full-values getters are complete; accepted nonempty initial values require a transaction adapter. Independent optional component registries remain the source of UI extension presence. Type-only contracts in `shared/types/spaces/registrations.ts` and `server/types/spaces/registrations.ts` enforce these links while concrete behavior stays in its owning package.

During idea formation, review the centralized [capability decision catalog](../../developerGuidelines/howToAddSpaceType.md#space-capability-catalog), including inherited common actions, child/bulk operations, files, lifecycle and onboarding. Tutorial implementation is optional after an explicit decision; technical and user documentation are mandatory. New common capabilities update the catalog and all existing types in the same task.

See [How to add a new space type](../../developerGuidelines/howToAddSpaceType.md) for the centralized cross-stack implementation guide, file map, registration points, tests, localization rules, and final checklist. The current [`notes`](./notes/_.md) implementation is the reference package for a type using every major extension point.

[Passwords](./passwords/_.md) demonstrates a null-settings type with a creation panel, a safe full-space summary and a read-only information component. Its entry commands own data access. Whole-space duplication is disabled. Notes remains responsible for its own empty initial collection and item ordering.
