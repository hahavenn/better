# package.json scripts

These scripts can be run by this command:

```
npm run <script_name>
```

where `<script_name>` is name of script, listed below

List of written `package.json` scripts:

- `build` -> Please see [Nuxt docs](https://nuxt.com/docs/4.x/api/commands/build) about ``build` script
- `dev` -> Start development process with running project and Vitepress docs
- `generate` -> Please see [Nuxt docs](https://nuxt.com/docs/4.x/api/commands/generate) about `generate` script
- `preview` -> Please see [Nuxt docs](https://nuxt.com/docs/4.x/api/commands/preview) about `preview` script
- `postinstall` -> Please see [Nuxt docs](https://nuxt.com/docs/4.x/api/commands/prepare) about `postinstall` script
- `docs:dev` -> Runs the internal VitePress instance on [http://localhost:3001/docs/](http://localhost:3001/docs/); the combined `dev` script exposes it through Nuxt at [http://localhost:3000/docs/](http://localhost:3000/docs/)
- `docs:build` -> Please see [Vitepress docs](https://vitepress.dev/reference/cli#vitepress-build) about `build` script
- `docs:preview` -> Please see [Vitepress docs](https://vitepress.dev/reference/cli#vitepress-preview) about `preview` script
- `scripts:generators` -> Run generators for files/variables/types and etc.
- `scripts:dev:db:init` -> Re-int SQLite dev database
- `scripts:dev:db:rm"` -> Remove dev database
- `scripts:other:statistic` -> Show statistics about project
- `test` -> Run test process with Vitest
- `test:debug` -> Run test process with Vitest with unset timeout for requests. Good for debug working instance of application
- `test:project:api` -> Run tests only inside [`tests/api/`](https://github.com/hahavenn/better/tree/main/tests/api)
