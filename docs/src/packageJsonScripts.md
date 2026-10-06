# package.json scripts

Run a script with:

```sh
npm run <script_name>
```

Replace `<script_name>` with one of the script names listed below.

## Application and documentation

- `build` -> Run the project generators, build the VitePress documentation, and then build the Nuxt application for production. See the [Nuxt build documentation](https://nuxt.com/docs/4.x/api/commands/build).
- `dev` -> Run the generators, Nuxt development server, and VitePress development server. The application is available at [http://localhost:3000/](http://localhost:3000/), and the documentation is exposed through Nuxt at [http://localhost:3000/docs/](http://localhost:3000/docs/).
- `generate` -> Run the project generators, build the VitePress documentation, and then generate the Nuxt application. See the [Nuxt generate documentation](https://nuxt.com/docs/4.x/api/commands/generate).
- `preview` -> Preview the production Nuxt build. See the [Nuxt preview documentation](https://nuxt.com/docs/4.x/api/commands/preview).
- `postinstall` -> Generate the Nuxt types and prepare the application after installing dependencies. See the [Nuxt prepare documentation](https://nuxt.com/docs/4.x/api/commands/prepare).
- `docs:dev` -> Run the internal VitePress development server at [http://localhost:3001/docs/](http://localhost:3001/docs/). Normally, use `dev` to access it through Nuxt at [http://localhost:3000/docs/](http://localhost:3000/docs/).
- `docs:build` -> Build the VitePress documentation into `public/docs`. See the [VitePress build documentation](https://vitepress.dev/reference/cli#vitepress-build).
- `docs:preview` -> Preview the production VitePress build. See the [VitePress preview documentation](https://vitepress.dev/reference/cli#vitepress-preview).

## Project scripts

- `scripts:generators` -> Generate the icon map, color palette data, size types, and editor snippets.
- `scripts:dev:db:init` -> Reinitialize the development SQLite database and apply the current Drizzle schema.
- `scripts:dev:db:rm` -> Remove the development SQLite database.

## Tests

- `test` -> Run all Vitest projects. Playwright is run separately with `test:playwright`.
- `test:debug` -> Run all Vitest projects without a test timeout.
- `test:project:api` -> Run only the Vitest `api` project.
- `test:project:nuxt` -> Run only the Vitest `nuxt` component project.
- `test:project:unit` -> Run only the Vitest `unit` project.
- `test:playwright` -> Run the Playwright end-to-end and visual tests.
- `test:playwright:ui` -> Open the Playwright test runner in UI mode.
- `test:playwright:update` -> Run Playwright and update its snapshots.

## Code quality

- `biome` -> Format the project and apply Biome lint and assist fixes, showing at most five diagnostics.
- `biome:full` -> Format the project and apply Biome lint and assist fixes without limiting the displayed diagnostics.
- `biome:staged` -> Run the standard Biome checks and fixes only on staged files.
