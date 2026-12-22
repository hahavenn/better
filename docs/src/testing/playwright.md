# Playwright testing

File scenarios under `spaces/notes/files/` cover attachment selection, native drop/paste, media previews/downloads, paused/manual recovery, automatic upload continuation after a complete browser restart, native microphone/camera/display capture, audio checkpoint recovery and separate text/PNG clipboard actions. Audio restart coverage reauthenticates the same owner because ordinary session cookies can expire on browser shutdown; restored drafts require no new microphone grant until the user continues recording. Restart scenarios use a disposable persistent Chromium profile and verify acknowledged tus offsets and original contents after reopening; ordinary context storage state alone does not preserve OPFS. Small generated media originals live in `tests/fixtures/files/`. API and Playwright runs share their disposable database and `storage/test/files`, reset before/after each project run, and must not run concurrently.

Playwright tests cover complete user flows, browser-specific behavior, and visual regression in real Chromium instances. Scenario files live in [`tests/playwright/tests/`](https://github.com/hahavenn/better/tree/main/tests/playwright/tests), nested by subject area and user scenario. They use the `.test.ts` suffix. Every file contains exactly one `test()` defining one complete scenario, so its path remains a stable scenario identity and can be used to generate the scenario's unique username.

## Running Playwright tests

Playwright uses a separately started Nuxt application connected to the dedicated test database. With no project-local PostgreSQL cluster running, start its test owner in one terminal:

```sh
npm run db:test
```

If `db:dev` already owns the cluster for an active development session, keep it running and prepare the test database with `npm run db:migrate:test` instead. Then start the test application in another terminal:

```sh
npm run dev:test
```

Then run Playwright in another terminal:

```sh
npm run test:playwright
```

Playwright has its own command and is not invoked by any of the Vitest suite commands.

Complete [local HTTPS setup](../index.md#set-up-local-https) before running the suite. The npm commands set `NODE_EXTRA_CA_CERTS` for Node helpers. Chromium checks the certificate independently. On Linux, if Chromium reports `ERR_CERT_AUTHORITY_INVALID`, check that `certutil` is available, rerun `mkcert -install` as the test user and restart Chromium.

The default server URL is `https://localhost:3002`. The ordinary development application can remain active at `https://localhost:3000`; its database, build artifacts, Vite cache, and browser session are not used by Playwright. Set `SERVER_BASE_URL` when the test application is available at another address.

Use the interactive runner when developing or diagnosing a scenario:

```sh
npm run test:playwright:ui
```

## Projects and isolation

The suite runs desktop, tablet, and mobile Chromium projects in light and dark color schemes. All projects use device scale factor `1`, locale `en-US`, and the `Europe/Moscow` timezone.

Tests run sequentially in one worker by default to limit memory consumption. Global setup resets `better_test` once before all projects and global teardown resets it afterward. Each file contains exactly one scenario and creates unique data, so tests can safely share the test database. Authenticated tests create their own user and install its session cookie in the browser context.

Do not run Playwright and the API suite simultaneously against the same `better_test` database: either suite may reset it during global setup or teardown. Concurrent suite runs require separate databases and application instances.

Each generated username combines the Playwright project abbreviation, the complete scenario path relative to `tests/playwright/tests/`, and the first eight characters of that path's SHA-256 hash. For example, desktop-light running `tests/spaces/notes/reorder.test.ts` uses `pw_dl_spaces_notes_reorder_c2709300`. The readable path is truncated when necessary so the username never exceeds `MAX_USERNAME_LENGTH`; the hash keeps normalized or truncated paths distinct.

Use the existing helpers from `tests/helpers/` directly for API data preparation. Add helpers to `tests/playwright/helpers/` only for genuinely browser-specific shared behavior.

## Memory regressions

Use the separate [production memory suite](./memory.md) for repeated actions in one long-lived document. Ordinary E2E scenarios start fresh browser contexts and verify behavior/appearance; they do not establish that resources remain bounded across repeated navigation or session changes.

## Visual tests

Committed Linux baselines live in `tests/playwright/screenshots/`, separated by Playwright project. Visual checkpoints disable animations and wait for fonts and loading regions to stabilize.

The shared `capture(page, name, options)` helper captures the full document by default. Pass `{ fullPage: false }` when checking fixed UI such as modal overlays, upload panels or toasts, so the checkpoint matches the visible viewport. On a scrollable page, a full-document screenshot can include content below the viewport: a fixed backdrop can appear too short, or a correctly bottom-anchored panel can appear raised. Verify viewport bounds and edge offsets independently, including while scrolling, rather than changing production positioning to fit the screenshot.

Visual checkpoints created through `capture()` record screenshot mismatches as soft assertions so the scenario can reach its remaining checkpoints and collect every image for review. A mismatch still fails the test; functional assertions and visual-readiness checks remain blocking. Review the generated actual and diff images before running `npm run test:playwright:update` for the affected files.

Update snapshots only after manually reviewing the visual differences:

```sh
npm run test:playwright:update
```

The automatic browser fixture hides the Nuxt DevTools frame, installation prompt and embedded dock (`nuxt-devtools-frame`, `devframes-onboard` and `devframes-dock-embedded`) so they do not affect document dimensions or screenshots. For video checkpoints, pause playback, seek to a fixed nonzero position and wait for requestVideoFrameCallback to report that frame before capturing; seeking to the startup frame can reuse a stale autoplay surface in Chromium.

Before immediately interacting with server-rendered controls after navigation, use the existing `waitForNuxtHydration(page)` helper from `tests/playwright/helpers/settings.ts`. An absent loading indicator alone does not guarantee that client-side handlers are ready.

## Thematic palettes

The settings scenarios cover fixed preference persistence and server rendering, random-color lifetime and hydration without flicker, keyboard selection/focus, failed-save rollback with the 2px gradient, and real BroadcastChannel delivery between two pages in one authenticated browser context. Random mode never requires a different color after reload: only the preference is persisted, and each document keeps its own candidate. Native theme assertions run in all six viewport/color-scheme projects.

`settings/thematicNavigation.test.ts` and `spaces/notes/thematicControls.test.ts` exercise actual navigation and Notes controls, shared field surfaces, semantic exceptions, alert borders, foreground inheritance, loading states, scrollbar colors and scrolling. `ui/paletteTokens.test.ts` checks public token relationships without freezing hex values; `ui/toastAppearance.test.ts` checks semantic card/close colors and interaction states under an unrelated theme. Checkbox deselection regressions extend the existing Notes selection journeys. The private manual palette gallery is not used as an end-to-end fixture.

Use `tests/helpers/userSettings/index.ts` for valid persisted setup. The browser-only `tests/playwright/helpers/colors.ts` normalizes named CSS color tokens with the actual browser parser and rejects missing tokens; it does not determine application palettes or reproduce component state resolution. Compare computed properties on the element that owns them: field surfaces belong to wrappers, page background to `#__better`, and the header surface to its UiContainer.
