# package.json scripts

Run a script with:

```sh
npm run <script_name>
```

Replace `<script_name>` with one of the script names listed below.

## Application and documentation

- `build` -> Run the project generators, build the VitePress documentation, and then build the Nuxt application for production. See the [Nuxt build documentation](https://nuxt.com/docs/4.x/api/commands/build).
- `certs:generate` -> Check the shared local certificate and issue it with mkcert when needed. Use `-- --force` to replace it. See [local HTTPS setup](./index.md#set-up-local-https).
- `dev` -> Check the certificate and run the generators, Nuxt development server, and VitePress development server. The application uses the `better_dev` database and `storage/dev/files` for originals/tus metadata unless `BETTER_FILES_DIRECTORY` is overridden. It is available at [https://localhost:3000/](https://localhost:3000/); the documentation is exposed through Nuxt at [https://localhost:3000/docs/](https://localhost:3000/docs/).
- `dev:app` -> Check the certificate and run the generators and Nuxt. Only the parent `dev` command requests VitePress. `dev` and `dev:test` use this shared internal command with their own environment settings.
- `dev:test` -> Run a separate Nuxt application at [https://localhost:3002/](https://localhost:3002/) with `DATABASE_URL` targeting `better_test`, `BETTER_FILES_DIRECTORY` set to `storage/test/files` and `.nuxt-test-server` as its build directory. It does not start a second VitePress process, so it can run alongside `dev`; API and Playwright tests use this server by default and preserve `SERVER_BASE_URL` as an explicit override. Prepare both databases with the project-local PostgreSQL cluster before starting the applications.
- `generate` -> Run the project generators, build the VitePress documentation, and then generate the Nuxt application. See the [Nuxt generate documentation](https://nuxt.com/docs/4.x/api/commands/generate).
- `preview` -> Preview the production Nuxt build. See the [Nuxt preview documentation](https://nuxt.com/docs/4.x/api/commands/preview).
- `postinstall` -> Generate the Nuxt types and prepare the application after installing dependencies. See the [Nuxt prepare documentation](https://nuxt.com/docs/4.x/api/commands/prepare).
- `docs:dev` -> Run the internal VitePress development server at [http://localhost:3001/docs/](http://localhost:3001/docs/). Normally, use `dev` to access it through Nuxt at [https://localhost:3000/docs/](https://localhost:3000/docs/).
- `docs:build` -> Build the VitePress documentation into `public/docs`. See the [VitePress build documentation](https://vitepress.dev/reference/cli#vitepress-build).
- `docs:preview` -> Preview the production VitePress build. See the [VitePress preview documentation](https://vitepress.dev/reference/cli#vitepress-preview).

### Parallel development and testing

Keep one project-local PostgreSQL cluster running, prepare its independent development and test databases, and start the two Nuxt applications in separate terminals:

```sh
# Terminal 1
npm run db:dev

# Any terminal; returns after preparing better_test
npm run db:migrate:test

# Terminal 2
npm run dev

# Terminal 3
npm run dev:test
```

`db:migrate:test` returns after preparing `better_test` and leaves an already running cluster under the ownership of `db:dev`. Source edits are visible in both applications through HMR, while application data, original files/tus metadata, Nuxt build artifacts, Vite dependency caches, ports, and API/Playwright resets remain isolated. Use [https://localhost:3000/](https://localhost:3000/) for manual prototype checks; automated API and Playwright tests use [https://localhost:3002/](https://localhost:3002/) by default. Do not override development storage with `storage/test/files`; the two databases require separate file roots so cleanup cannot collect the other environment's originals.

## Project scripts

- `scripts:generators` -> Generate the icon map, color palette data, and size types.
- `db:dev` -> Start the project-local PostgreSQL cluster, migrate the development database, and keep PostgreSQL running until the command is stopped. The same running cluster can serve an already prepared `better_test` database concurrently.
- `db:test` -> Start the project-local PostgreSQL cluster, migrate the test database, and keep PostgreSQL running until the command is stopped. The same running cluster can serve an already prepared `better_dev` database concurrently.
- `db:stop` -> Stop the project-local PostgreSQL cluster.
- `db:reset:dev` / `db:reset:test` -> Recreate and migrate the selected database. When no `db:dev` or `db:test` process owns the cluster, the command starts it temporarily and stops it afterward.
- `db:generate` -> Generate committed Drizzle migrations from schema changes.
- `db:generate:initial` -> Destructively replace the single unpublished `0000_init` migration with a new initial migration generated from the current schemas. It refuses to run after subsequent migrations exist.
- `db:migrate:dev` / `db:migrate:test` -> Apply committed migrations to the selected database. When no `db:dev` or `db:test` process owns the cluster, the command starts it temporarily and stops it afterward.

## Tests

- `test:api` -> Run the Vitest API project against `SERVER_BASE_URL`, defaulting to the separately running test application at [https://localhost:3002/](https://localhost:3002/).
- `test:nuxt` -> Run the Nuxt component project through its dedicated Vitest configuration.
- `test:unit` -> Run the Node-based Vitest `unit` and `unitBrowser` projects.
- `test:memory` -> Build and run the isolated production browser/server memory suite with its own temporary database, storage and one Chromium worker. See [memory testing](./testing/memory.md).
- `test:playwright` -> Run the Playwright end-to-end and visual tests against `SERVER_BASE_URL`, defaulting to the separately running test application at [https://localhost:3002/](https://localhost:3002/).
- `test:playwright:ui` -> Open the Playwright test runner in UI mode against the same separately running test application.
- `test:playwright:update` -> Run Playwright against the same separately running test application and update its snapshots.

Select a domain through native runner parameters: for example, `npm run test:unit -- --run --tags-filter=settings` or `npm run test:playwright -- --grep=@auth`. The same filters work with the other Vitest suites or Playwright UI/snapshot commands. Inspect selection with `npm run test:api -- list --tags-filter=spaces` or `npm run test:playwright -- --list --grep=@space/notes`. Keep commands at the suite level; there are no per-domain aliases. See [Selecting a domain](./testing/_.md#selecting-a-domain) for the canonical catalog, ownership, intersections and setup limits. The API and Playwright suites share the disposable database and must execute separately.

## Code quality

- `typecheck` -> Regenerate project sources and Nuxt types, then check all production, tooling and test TypeScript contexts sequentially. Each child has a 1536 MiB heap limit; Linux runs preserve a 2 GiB available-RAM floor and terminate only their owned process group on interruption. No application/database startup is required. See [type checking](./testing/_.md#type-checking) for context boundaries and dependency-declaration coverage.
- `biome` -> Format the project and apply Biome lint and assist fixes, showing at most five diagnostics.
- `biome:full` -> Format the project and apply Biome lint and assist fixes without limiting the displayed diagnostics.
- `biome:staged` -> Run the standard Biome checks and fixes only on staged files.
