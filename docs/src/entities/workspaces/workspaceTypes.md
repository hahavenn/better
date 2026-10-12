# Workspace types

A workspace type is a vertical package that supplies the type-owned schemas, persistence adapters, services, UI, localization, tests, and documentation used by the common workspace container. Core code dispatches through maps keyed by `WorkspaceType`; it does not switch on type-owned fields.

Every type has a registered identifier, full and creation contracts, a localized display name, coherent `settings` and `values` shapes, persistence or full-response adapters for owned data, and appropriate tests. Settings, initial values, duplication, content, controls, more-options content, and a dedicated icon are optional only when the type's contract explicitly supports their absence.

See [How to add a new workspace type](../../developerGuidelines/howToAddWorkspaceType.md) for the centralized cross-stack implementation guide, file map, registration points, tests, localization rules, and final checklist. The current [`notes`](./notes/_.md) implementation is the reference package for a type using every major extension point.
