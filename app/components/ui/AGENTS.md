# AGENTS.md

UI component guidelines. These rules apply to `app/components/ui/` and
complement the root `AGENTS.md` and `app/AGENTS.md` files.

## Component documentation

- Every UI component group has a `readme.md` next to its component files. A
  directory that contains multiple closely related components may document
  them together in one README (for example, `Icon/UiIcon.vue` and
  `Icon/UiIconText.vue`).
- Update the README in the same task whenever a component's public contract or
  user-visible behavior changes.
- Document every applicable part of the public contract: props and defaults,
  models, emitted events, slots and their slot props, exposed methods, and
  provide/inject APIs intended for consumers.
- Document behavior that affects correct usage, including loading and disabled
  states, validation, keyboard interaction, focus management, accessibility,
  responsive behavior and layout constraints.
- Keep implementation details out of the README unless a consumer must know
  them to use the component correctly.
- Examples must match the current component API and use Vue template naming:
  kebab-case props and listeners (for example, `is-loading` and
  `@btn-click`). Use valid palette names, size tokens and other project values.
- Link to the actual source of truth for complex or generated types instead of
  duplicating an exhaustive list that can become stale.

## Public API changes

- Before finishing a change, compare the component implementation, its
  `types.ts` and its README so that props, defaults, models, events, slots and
  exposed methods agree.
- When renaming or removing public API, update all component usages and README
  examples in the same task.
