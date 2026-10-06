# Frontend components

Vue components own rendering, interaction, focus, and local UI state. Domain state and server operations are delegated to stores and composables, while reusable visual behavior belongs in the shared UI component library.

[[toc]]

## Component boundaries

A `.vue` file does not export types, constants, or functions. Types owned by that component, including public props, emits, and provide/inject contracts, live in an adjacent `types.ts` or `provideInject.ts`. Trivial types used only inside one script may stay inline.

Use props for parent-owned input, emits for child events, `defineModel` for an intentional two-way component contract, and provide/inject for descendant context. Do not use provide/inject to imitate global application state.

## Shared UI components

Build feature UI from existing components under `app/components/ui/`. They centralize accessibility, loading, focus, palettes, sizing, and interaction behavior. Reuse project CSS tokens rather than embedding equivalent colors, spacing, shadows, or transitions.

Prefer VueUse composables for common browser and Vue behavior such as event listeners, click-outside handling, focus, element size, and local storage.

## Dialogs

Use `UiDialog` for custom modal content and `UiConfirmDialog` for confirmations, especially destructive operations. These components provide teleportation, focus trapping and restoration, Escape and overlay behavior, and the required dialog ARIA wiring.

Do not use `window.confirm` or implement a separate overlay for feature actions. Keep a confirmation dialog open while its async action runs, expose the action's loading state, and close it only after the desired result.

## Toasts

Toast state lives in `useToastsStore`; feature code calls the stateless `useToast()` interface. Toast types are `success`, `info`, `warning`, and `error`. Request errors should normally flow through `useSafeFetch` instead of creating ad hoc error messages in every component.

## Tests

Standalone logic belongs in unit tests. Rendered behavior, emitted events, focus, keyboard interaction, and Nuxt injections belong in the Nuxt project. Browser layout, navigation, and visual behavior belong in Playwright.

Every user-facing component must have corresponding Nuxt coverage, while end-to-end scenarios should test the feature rather than repeat every child component case. See the [testing overview](../../testing/_.md).
