# API testing

File integration tests use the separately running `npm run dev:test` application and its dedicated `storage/test/files` directory. Successful database resets before/after a project and watch rerun also remove that disposable directory. API and Playwright runs must be sequential because their database and original files are shared; development and production storage are never cleared. File helpers reserve, bind, transfer and publish valid originals through HTTP, while invalid requests are expressed directly in the scenario. Cleanup integration tests exercise the actual database, file storage and reference reconciliation with only Nitro bootstrap dependencies mocked.

API tests send real HTTP requests to the running Nitro server and verify endpoint behavior across validation, guards, services, repositories, and the database. Tests live in [`tests/api/`](https://github.com/hahavenn/better/tree/main/tests/api).

## Running API tests

Complete [local HTTPS setup](../index.md#set-up-local-https) first. The test command passes the mkcert root to Node through `NODE_EXTRA_CA_CERTS`. For failures, assert the numeric status and `response.statusMessage` from `ApiHelper.fetch`. This reads the Nitro JSON error without consuming the response body. HTTP/2 does not provide a reason phrase. Responses without a JSON error message, including HEAD responses, have a null `statusMessage`.

The Vitest API project does not start the database or application. With no project-local PostgreSQL cluster running, start its test owner in one terminal:

```sh
npm run db:test
```

If `db:dev` already owns the cluster for an active development session, keep it running and prepare the test database with `npm run db:migrate:test` instead. Then start the test application in another terminal:

```sh
npm run dev:test
```

`dev:test` listens on port `3002` and uses a dedicated `.nuxt-test-server` build directory and Vite cache, so it can coexist with the ordinary development server on port `3000` and with Nuxt component tests, which use their own temporary build directory.

Then run the API project in another terminal:

```sh
npm run test:api
```

Requests use `https://localhost:3002` by default. Set `SERVER_BASE_URL` to target another local HTTPS address.

Unit, Nuxt, API, and Playwright suites have separate commands; there is no aggregate test command.

## File structure

API tests mirror the structure under `server/api/`. For example, tests for space note creation belong in `tests/api/spaces/notes/create.test.ts`.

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

Authentication failures belong in an `auth` group. Include the cases relevant to the endpoint, such as a missing cookie, access to another user's space, or a related entity from another space.

## Database lifecycle

The `test:api` command selects two Vitest projects against `better_test`. `apiStorage` runs `tests/api/admin/storage.test.ts` first with `sequence.groupOrder: 0`; these tests temporarily change the global storage policy and require empty file storage. The `api` project excludes that file and runs the remaining API files in parallel afterward with `sequence.groupOrder: 1`. Both projects use the common database/storage reset hooks before execution, after execution, and before watch-mode reruns. This ordering keeps quota changes from affecting unrelated upload scenarios while preserving parallel execution of ordinary API tests. Keep both projects selected when running the complete API suite.

Tests must generate unique data where required, avoid depending on execution order, and verify their own effects.

Do not run the API and Playwright suites simultaneously against the same `better_test` database: either suite may reset it during global setup or teardown. Concurrent suite runs require separate databases and application instances.

## Custom matchers

The API project loads custom Vitest matchers from `tests/setup/customMatchers.ts`:

- `_toBeISODate()` verifies an ISO date string that round-trips through `Date#toISOString()`.
- `_toBeUUIDv4()` verifies a UUID v4 string.

Prefer these matchers for API response values instead of duplicating format checks in individual tests.
