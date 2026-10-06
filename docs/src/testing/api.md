# API testing

API tests send real HTTP requests to the running Nitro server and verify endpoint behavior across validation, guards, services, repositories, and the database. Tests live in [`tests/api/`](https://github.com/hahavenn/better/tree/main/tests/api).

## Running API tests

The Vitest API project does not start the application. Start the development server from the repository root:

```sh
npm run dev
```

Then run the API project in another terminal:

```sh
npm run test:project:api
```

Requests use `http://localhost:3000` by default. Set `SERVER_BASE_URL` to target another local address.

Use the project-specific command while developing API tests. The general `npm run test` command runs the unit, Nuxt, and API Vitest projects. It does not run Playwright.

## File structure

API tests mirror the structure under `server/api/`. For example, tests for workspace note creation belong in `tests/api/workspaces/notes/create.test.ts`.

Each file has a top-level `describe` for the endpoint. Within it, group tests by the field or behavior they verify:

- Field groups follow entity key order: identity, content, state, relations, and then `createdAt & updatedAt`.
- `auth` covers missing authorization, forbidden access, and access to another user's entity.
- `combined` covers interactions between several fields.
- `other` covers happy paths without a field focus, malformed bodies, unexpected properties, route parameters, and not-found responses.

Do not add empty groups. Files with only one test do not need a nested group.

## Helpers

Reusable test helpers live in [`tests/helpers/`](https://github.com/hahavenn/better/tree/main/tests/helpers). Entity helpers prepare valid data, call endpoints, query the database, and verify response shapes. Check the relevant helper directory before writing raw setup code or creating another helper.

Helpers may call the functionality under test when the data is valid. Invalid and error cases must call the raw endpoint through `ApiHelper.fetch`, because typed entity helpers accept only valid input and throw on non-success responses.

Use preparation and verification helpers such as `createBaseData`, `getByIdFromDb`, `ensureNotInDb`, and `expectToMatch` whenever they fit the scenario.

## Authentication

Protected endpoint tests register a user through `UsersHelper` and pass the returned `Cookie` header with subsequent requests. Shared users and cookies may be created in a top-level `beforeAll` hook.

Authentication failures belong in an `auth` group. Include the cases relevant to the endpoint, such as a missing cookie, access to another user's workspace, or a related entity from another workspace.

## Database lifecycle

The API Vitest project runs with `fileParallelism: false` because tests share `dev.db`. Its global setup resets the database before the project, after the project, and before watch-mode reruns.

Tests must generate unique data where required and verify their own effects. Do not enable file-level parallelism while the suite uses the shared database.

## Custom matchers

The API project loads custom Vitest matchers from `tests/setup/customMatchers.ts`:

- `_toBeISODate()` verifies an ISO date string that round-trips through `Date#toISOString()`.
- `_toBeUUIDv4()` verifies a UUID v4 string.

Prefer these matchers for API response values instead of duplicating format checks in individual tests.
