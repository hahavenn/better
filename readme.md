# Better

Better is a work-in-progress full-stack application built with Nuxt, Vue, Nitro, Drizzle ORM, and PostgreSQL.

## Development

Install [Git](https://git-scm.com/downloads), [Node.js](https://nodejs.org/en/download), npm, and PostgreSQL 16 or newer before starting. PostgreSQL server binaries, including `pg_config`, must be available in `PATH`. The project does not currently provide a development Docker image.

### Clone the repository

```sh
git clone https://github.com/hahavenn/better.git
cd better
```

### Install dependencies

```sh
npm install
```

### Configure the environment

The development command explicitly loads `.env.example` through Nuxt's `--dotenv` option. Keep the development defaults in this tracked file; a local `.env` file is not read by `npm run dev`.

`NUXT_APP_SECRET` configures the private `runtimeConfig.appSecret` used to derive the session sealing key. The value in `.env.example` is for local development only. In production, set a private, stable secret of at least 32 characters; generate one with `openssl rand -base64 32`. Changing this secret invalidates existing sessions.

To override a value for one launch without changing `.env.example`, pass it through the process environment. For example, enable the user action logger with `NUXT_PUBLIC_ACTION_LOGGER_ENABLED=true npm run dev`.

### Start the development database

In the first terminal, run:

```sh
npm run db:dev
```

This creates and starts the project-local PostgreSQL cluster, creates `better_dev` when needed, and applies all committed Drizzle migrations. Keep this process running while developing; press `Ctrl+C` to stop PostgreSQL.

No separate migration command is needed during the initial setup. After pulling new committed migrations while the development database is already running, apply them with:

```sh
npm run db:migrate:dev
```

### Start the application

In a second terminal, run:

```sh
npm run dev
```

The application is available at [`http://localhost:3000/`](http://localhost:3000/). Project documentation is available through the same server at [`http://localhost:3000/docs/`](http://localhost:3000/docs/), and generated OpenAPI documentation is available at [`http://localhost:3000/swagger`](http://localhost:3000/swagger).

### Run browser tests

Install the Playwright Chromium build once:

```sh
npx playwright install chromium
```

With `db:dev` still running, prepare the independent test database and then start a separate application instance connected to it:

```sh
npm run db:migrate:test
npm run dev:test
```

The test application is available at [`http://localhost:3002/`](http://localhost:3002/), while the development application and its data remain available at port `3000`.

Then run the desktop, tablet, and mobile light and dark E2E and visual tests in another terminal:

```sh
npm run test:playwright
```

The suite resets `better_test` before and after the run and executes scenario files across four workers. Update the committed Linux visual baselines only after reviewing the image diffs:

```sh
npm run test:playwright:update
```

See the [testing documentation](http://localhost:3000/docs/testing/_) for the Vitest projects, API server requirements, and Playwright conventions while the development server is running.

## FAQ

### Can it be achieved by simply running docker container?

Not yet. Development and production Docker images may be added in the future.
