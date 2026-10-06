# Better

Better is a work-in-progress full-stack application built with Nuxt, Vue, Nitro, Drizzle ORM, and SQLite.

## Development

Install [Node.js](https://nodejs.org/en/download) and npm before starting. The project does not currently provide a development Docker image.

### Install dependencies

```sh
npm install
```

### Configure the environment

The development command explicitly loads `.env.example` through Nuxt's `--dotenv` option. Keep the development defaults in this tracked file; a local `.env` file is not read by `npm run dev`.

To override a value for one launch without changing `.env.example`, pass it through the process environment. For example, enable the user action logger with `NUXT_PUBLIC_ACTION_LOGGER_ENABLED=true npm run dev`.

### Initialize the development database

```sh
npm run scripts:dev:db:init
```

Confirm the Drizzle prompt to apply the current schema. This command reinitializes the development SQLite database, so do not use it to preserve existing local data.

### Start the application

```sh
npm run dev
```

The application is available at [`http://localhost:3000/`](http://localhost:3000/). Project documentation is available through the same server at [`http://localhost:3000/docs/`](http://localhost:3000/docs/), and generated OpenAPI documentation is available at [`http://localhost:3000/swagger`](http://localhost:3000/swagger).

### Run browser tests

Install the Playwright Chromium build once:

```sh
npx playwright install chromium
```

Keep the development server running, then run the desktop, tablet, and mobile light and dark E2E and visual tests in another terminal:

```sh
npm run test:playwright
```

The tests reset `dev.db` before every scenario and run sequentially. Update the committed Linux visual baselines only after reviewing the image diffs:

```sh
npm run test:playwright:update
```

See the [testing documentation](http://localhost:3000/docs/testing/_) for the Vitest projects, API server requirements, and Playwright conventions while the development server is running.

## FAQ

### Can it be achieved by simply running docker container?

Not yet. Development and production Docker images may be added in the future.
