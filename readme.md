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

### Set up local HTTPS

Install [mkcert](https://github.com/FiloSottile/mkcert#installation). On Linux, install the NSS tools first (`libnss3-tools` on Debian and Ubuntu) so mkcert can configure Chromium trust. Run the following once as the same user who launches the application and Playwright, then restart your browsers.

```sh
mkcert -install
```

Development and test servers require HTTPS. On startup they check the shared certificate and key in the ignored `.certs/` directory. Issuance covers `localhost`, `127.0.0.1`, `::1` and private IPv4 addresses on active interfaces. Restart after changing networks. Missing or invalid files, a different signing CA, a new address or less than 30 days of remaining validity trigger renewal. Simultaneous launches wait for the same generator. If a lock remains after an interrupted launch, confirm that no generator is running before removing the empty `.certs/generate.lock` directory.

Use `npm run certs:generate` to check the pair manually or `npm run certs:generate -- --force` to replace it. Restart running servers after replacement. These commands do not install trust or change production settings.

#### Connect a phone

Use a trusted network shared by the development computer and phone. Transfer only the public `rootCA.pem` from the directory printed by `mkcert -CAROOT` over a trusted channel. Keep `rootCA-key.pem` and the server private key on the computer. Installing the CA lets the device trust certificates issued by that CA, so remove it after testing.

On Android, install the file as a CA certificate in the device security settings. On iOS or iPadOS, install the profile and [enable full trust for the root certificate](https://support.apple.com/en-us/102390). Open the HTTPS network URL printed by Nuxt, for example `https://192.168.1.10:3000/`. Use port `3002` for the test application. Make sure the local firewall allows access from your device.

### Configure the environment

The development command explicitly loads `.env.example` through Nuxt's `--dotenv` option. Keep the development defaults in this tracked file; a local `.env` file is not read by `npm run dev`.

`NUXT_APP_SECRET` configures the private `runtimeConfig.appSecret` used to derive the session sealing key. The value in `.env.example` is for local development only. In production, set a private, stable secret of at least 32 characters; generate one with `openssl rand -base64 32`. Changing this secret invalidates existing sessions.

To override a value for one launch without changing `.env.example`, pass it through the process environment. For example, set the initial user action logger default before the first administrative save with `NUXT_PUBLIC_ACTION_LOGGER_ENABLED=true npm run dev`.

#### Password space keys

Account-managed Passwords spaces use the private `BETTER_PASSWORDS_KEK_RING` and `BETTER_PASSWORDS_ACTIVE_KEK_ID` variables. The tracked development key is public. Provision independent server keys and retain old key IDs before deploying. See [Password protection and deployment](https://github.com/hahavenn/better/blob/main/docs/src/entities/spaces/passwords/security.md) for recovery, HTTPS and schema requirements.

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

The application is available at [`https://localhost:3000/`](https://localhost:3000/). Project documentation is available through the same server at [`https://localhost:3000/docs/`](https://localhost:3000/docs/), and generated OpenAPI documentation is available at [`https://localhost:3000/swagger`](https://localhost:3000/swagger).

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

The test application is available at [`https://localhost:3002/`](https://localhost:3002/), while the development application and its data remain available at port `3000`.

Then run the desktop, tablet, and mobile light and dark E2E and visual tests in another terminal:

```sh
npm run test:playwright
```

The suite resets `better_test` before and after the run and executes scenario files across four workers. Update the committed Linux visual baselines only after reviewing the image diffs:

```sh
npm run test:playwright:update
```

See the [testing documentation](https://localhost:3000/docs/testing/_) for the Vitest projects, API server requirements, and Playwright conventions while the development server is running.

## FAQ

### Can it be achieved by simply running docker container?

Not yet. Development and production Docker images may be added in the future.
