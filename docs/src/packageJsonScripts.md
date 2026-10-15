# package.json scripts

Run a script with:

```sh
npm run <script_name>
```

Replace `<script_name>` with one of the script names listed below.

## Application and documentation

- `build` -> Run the project generators, build the VitePress documentation, and then build the Nuxt application for production. See the [Nuxt build documentation](https://nuxt.com/docs/4.x/api/commands/build).
- `dev` -> Run the generators, Nuxt development server, and VitePress development server. The application is available at [http://localhost:3000/](http://localhost:3000/), and the documentation is exposed through Nuxt at [http://localhost:3000/docs/](http://localhost:3000/docs/).
- `dev:test` -> Run the application and documentation with `DATABASE_URL` targeting the dedicated test database. It uses `.nuxt-test-server` as its Nuxt build directory so the running server does not conflict with Nuxt component tests. Prepare the database with `db:test` first.
- `generate` -> Run the project generators, build the VitePress documentation, and then generate the Nuxt application. See the [Nuxt generate documentation](https://nuxt.com/docs/4.x/api/commands/generate).
- `preview` -> Preview the production Nuxt build. See the [Nuxt preview documentation](https://nuxt.com/docs/4.x/api/commands/preview).
- `postinstall` -> Generate the Nuxt types and prepare the application after installing dependencies. See the [Nuxt prepare documentation](https://nuxt.com/docs/4.x/api/commands/prepare).
- `docs:dev` -> Run the internal VitePress development server at [http://localhost:3001/docs/](http://localhost:3001/docs/). Normally, use `dev` to access it through Nuxt at [http://localhost:3000/docs/](http://localhost:3000/docs/).
- `docs:build` -> Build the VitePress documentation into `public/docs`. See the [VitePress build documentation](https://vitepress.dev/reference/cli#vitepress-build).
- `docs:preview` -> Preview the production VitePress build. See the [VitePress preview documentation](https://vitepress.dev/reference/cli#vitepress-preview).

## Project scripts

- `scripts:generators` -> Generate the icon map, color palette data, size types, and editor snippets.
- `db:dev` -> Start the project-local PostgreSQL cluster, migrate the development database, and keep PostgreSQL running until the command is stopped.
- `db:test` -> Start the project-local PostgreSQL cluster, migrate the test database, and keep PostgreSQL running until the command is stopped.
- `db:stop` -> Stop the project-local PostgreSQL cluster.
- `db:reset:dev` / `db:reset:test` -> Recreate and migrate the selected database. When no `db:dev` or `db:test` process owns the cluster, the command starts it temporarily and stops it afterward.
- `db:generate` -> Generate committed Drizzle migrations from schema changes.
- `db:generate:initial` -> Destructively replace the single unpublished `0000_init` migration with a new initial migration generated from the current schemas. It refuses to run after subsequent migrations exist.
- `db:migrate:dev` / `db:migrate:test` -> Apply committed migrations to the selected database. When no `db:dev` or `db:test` process owns the cluster, the command starts it temporarily and stops it afterward.

## Tests

- `test:api` -> Run the Vitest API project.
- `test:nuxt` -> Run the Nuxt component project through its dedicated Vitest configuration.
- `test:unit` -> Run the Vitest unit project.
- `test:playwright` -> Run the Playwright end-to-end and visual tests.
- `test:playwright:ui` -> Open the Playwright test runner in UI mode.
- `test:playwright:update` -> Run Playwright and update its snapshots.

## Code quality

- `biome` -> Format the project and apply Biome lint and assist fixes, showing at most five diagnostics.
- `biome:full` -> Format the project and apply Biome lint and assist fixes without limiting the displayed diagnostics.
- `biome:staged` -> Run the standard Biome checks and fixes only on staged files.
