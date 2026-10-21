# AGENTS.md

UI component guidelines. These rules apply to `app/components/ui/` and
complement the root `AGENTS.md` and `app/AGENTS.md` files.

## Localization

- Internal default text owned only by one UI component lives in `<Component>.locales.json` beside that component and follows the local-catalog contract in `app/AGENTS.md`.
- Text supplied by consumers remains a prop/slot/model value rather than becoming a UI-component translation. Messages shared by multiple primitives or exposed as a stable application-wide default remain global.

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

## Component testing

- Every UI component must have Nuxt component tests in
  `tests/nuxt/components/ui/` covering its public observable behavior. Add
  tests for a new component in the same task; update existing tests whenever
  its public behavior changes.
- Cover the applicable parts of the component contract: props and defaults,
  models, emitted events, slots and slot props, exposed methods, loading /
  disabled / validation states, keyboard interaction, focus management,
  accessibility roles and attributes, Teleport behavior, and provide/inject
  or Pinia integration.
- Test representative variants when several variants share the same logic;
  do not duplicate equivalent scenarios solely to increase coverage numbers.
- Assert behavior visible to a consumer. Do not couple tests to Vue internals,
  incidental DOM structure or scoped CSS implementation, and do not use large
  snapshots as a substitute for focused assertions.
- Behavior that requires real layout, computed CSS, browser navigation or
  another browser-only capability belongs in Playwright tests rather than a
  happy-dom approximation.
- Every UI bug fix must include a regression test that fails without the fix.
