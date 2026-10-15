# Playwright testing

Playwright tests cover complete user flows, browser-specific behavior, and visual regression in real Chromium instances. Scenario files live in [`tests/playwright/tests/`](https://github.com/hahavenn/better/tree/main/tests/playwright/tests), nested by subject area and user scenario. They use the `.test.ts` suffix. Every file contains exactly one `test()` defining one complete scenario, so its path remains a stable scenario identity and can be used to generate the scenario's unique username.

## Running Playwright tests

Playwright uses a separately started Nuxt application. Start it first:

```sh
npm run dev
```

Then run Playwright in another terminal:

```sh
npm run test:playwright
```

Playwright is intentionally not included in `npm run test`; run the browser suite separately with this command.

The default server URL is `http://localhost:3000`. Set `SERVER_BASE_URL` when the application is available at another address.

Use the interactive runner when developing or diagnosing a scenario:

```sh
npm run test:playwright:ui
```

## Projects and isolation

The suite runs desktop, tablet, and mobile Chromium projects in light and dark color schemes. All projects use device scale factor `1`, locale `en-US`, and the `Europe/Moscow` timezone.

Tests run with one worker and must not be made parallel because they share `dev.db`. An automatic fixture resets the database before every test. Authenticated tests create their own user and install its session cookie in the browser context.

Each generated username combines the Playwright project abbreviation, the complete scenario path relative to `tests/playwright/tests/`, and the first eight characters of that path's SHA-256 hash. For example, desktop-light running `tests/workspaces/notes/reorder.test.ts` uses `pw_dl_workspaces_notes_reorder_c2709300`. The readable path is truncated when necessary so the username never exceeds `MAX_USERNAME_LENGTH`; the hash keeps normalized or truncated paths distinct.

Use the existing helpers from `tests/helpers/` directly for API data preparation. Add helpers to `tests/playwright/helpers/` only for genuinely browser-specific shared behavior.

## Visual tests

Committed Linux baselines live in `tests/playwright/screenshots/`, separated by Playwright project. Visual checkpoints disable animations and wait for fonts and loading regions to stabilize.

Update snapshots only after manually reviewing the visual differences:

```sh
npm run test:playwright:update
```

The automatic browser fixture hides the Nuxt DevTools frame so its nondeterministic loading state does not affect screenshots.
