# Playwright testing

Playwright tests cover complete user flows, browser-specific behavior, and visual regression in real Chromium instances. Scenario files live in [`tests/playwright/tests/`](https://github.com/hahavenn/better/tree/main/tests/playwright/tests), nested by subject area and user scenario. They use the `.test.ts` suffix. Every file contains exactly one `test()` defining one complete scenario, so its path remains a stable scenario identity and can be used to generate the scenario's unique username.

## Running Playwright tests

Playwright uses a separately started Nuxt application connected to the dedicated test database. Prepare the database and start the application first:

```sh
npm run db:test
npm run dev:test
```

Then run Playwright in another terminal:

```sh
npm run test:playwright
```

Playwright has its own command and is not invoked by any of the Vitest suite commands.

The default server URL is `http://localhost:3000`. Set `SERVER_BASE_URL` when the application is available at another address.

Use the interactive runner when developing or diagnosing a scenario:

```sh
npm run test:playwright:ui
```

## Projects and isolation

The suite runs desktop, tablet, and mobile Chromium projects in light and dark color schemes. All projects use device scale factor `1`, locale `en-US`, and the `Europe/Moscow` timezone.

Scenario files run fully parallel across four workers. Global setup resets `better_test` once before all projects and global teardown resets it afterward. Each file contains exactly one scenario and creates unique data, so workers can safely share the test database. Authenticated tests create their own user and install its session cookie in the browser context.

Do not run Playwright and the API suite simultaneously against the same `better_test` database: either suite may reset it during global setup or teardown. Concurrent suite runs require separate databases and application instances.

Each generated username combines the Playwright project abbreviation, the complete scenario path relative to `tests/playwright/tests/`, and the first eight characters of that path's SHA-256 hash. For example, desktop-light running `tests/workspaces/notes/reorder.test.ts` uses `pw_dl_workspaces_notes_reorder_c2709300`. The readable path is truncated when necessary so the username never exceeds `MAX_USERNAME_LENGTH`; the hash keeps normalized or truncated paths distinct.

Use the existing helpers from `tests/helpers/` directly for API data preparation. Add helpers to `tests/playwright/helpers/` only for genuinely browser-specific shared behavior.

## Visual tests

Committed Linux baselines live in `tests/playwright/screenshots/`, separated by Playwright project. Visual checkpoints disable animations and wait for fonts and loading regions to stabilize.

Update snapshots only after manually reviewing the visual differences:

```sh
npm run test:playwright:update
```

The automatic browser fixture hides the Nuxt DevTools frame so its nondeterministic loading state does not affect screenshots.
