# Nuxt testing

Nuxt tests verify Vue rendering and application behavior in the Nuxt test environment. They cover components, pages, DOM interaction, emitted events, and integration with Nuxt-provided functionality.

Tests live in [`tests/nuxt/`](https://github.com/hahavenn/better/tree/main/tests/nuxt).

## Running Nuxt tests

Run the Nuxt Vitest project from the repository root:

```sh
npm run test:nuxt
```

The project has a dedicated `vitest.nuxt.config.ts`, runs in a separate Vitest process, and uses a process-specific system temporary build directory, so its Nuxt-aware Vite server and generated modules are isolated from the application, previous test runs, and the Node-based unit and API projects.

## Components and pages

UI component tests live in `tests/nuxt/components/ui/` and mirror component groups under `app/components/ui/`. Shared application component tests similarly live in `tests/nuxt/components/shared/` and mirror `app/components/shared/`. Page tests live in `tests/nuxt/pages/`, while application-shell behavior is covered by `tests/nuxt/app.test.ts`.

Use `mountSuspended` to mount Nuxt components. Explicitly unmount wrappers attached to `document.body`, and clean up teleported nodes so state does not leak into later tests.

Page tests should focus on orchestration such as authenticated and anonymous states, conditional page modes, store interaction, navigation, and repeated-action guards. Stub child components when their internal behavior is already tested and irrelevant to the page contract.

## Environment limitations

Nuxt tests use happy-dom. It is suitable for rendering and DOM interaction, but it does not reproduce real browser layout, computed CSS, navigation, or every browser API. Cover behavior that depends on those capabilities with [Playwright](./playwright.md).

Use fake timers for timeout, debounce, and auto-dismiss behavior, and always restore real timers after each test. Prefer focused assertions over large snapshots.

Every user-facing Vue file under `app/components/`, `app/pages/`, and `app/app.vue` must have corresponding Nuxt test coverage. Generated icon components may be covered collectively through the shared icon tests.
