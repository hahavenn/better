# AGENTS.md

Guidelines for AI coding agents working in this repository.

## Project Overview

**Better** — full-stack web app built with:

- **Nuxt 4** (Vue 3) + **Nitro** server
- **Drizzle ORM** + PostgreSQL (`pg`)
- **Pinia**, **@vueuse/core**, **@nuxtjs/i18n**, **nuxt-auth-utils**
- **Zod** for validation
- **Biome** for lint/format, **Vitest** for tests, **VitePress** for docs

## Commands

> [!IMPORTANT]
> Agents **do have terminal access** in this project. Run authorized commands from the list below yourself (build, tests, lint/format, etc.) — do not ask the user to run commands instead. Starting long-lived development services requires an explicit developer instruction; see Development services below.

```bash
npm run db:test              # start the local PostgreSQL cluster and prepare the test database
npm run dev:test             # start the dedicated test app on port 3002 (keep db:test running)
npm run typecheck            # regenerate types and check all source/test contexts sequentially
npm run test:api             # run the API test project
npm run test:nuxt            # run the Nuxt component test project
npm run test:unit            # run the unit test project
npm run test:memory          # isolated production memory regression tests
npm run test:playwright      # run Playwright E2E and visual tests
npm run test:playwright:ui   # open Playwright UI mode
npm run test:playwright:update # update visual snapshots after reviewing diffs
npm run biome                # check & fix lint/format (max 5 diagnostics shown)
npm run biome:full           # check & fix lint/format (full diagnostics shown)
```

Development and test servers require [local HTTPS setup](readme.md#set-up-local-https). Keep certificate validation enabled for Node and Chromium.

Project docs (run with `npm run dev`) are available through Nuxt at `https://localhost:3000/docs/`. Port `3001` is the internal direct VitePress server used by `docs:dev`.

Keep Nuxt build directories separate. Use `npm run dev` or `npm run dev:app` for ordinary development (`.nuxt-dev`) and `npm run dev:test` for the test server (`.nuxt-test-server`). Run `npm run typecheck` sequentially, one invocation at a time. It uses `.nuxt` for generated types and project references. Keep running servers out of `.nuxt` because Nuxt preparation can clear that directory when the server PID is invisible to the checker, forcing a full reload and retaining old module graphs.

Agents must start the required test services themselves with `npm run db:test` and `npm run dev:test` before API or Playwright checks when those services are not already running. Keep both processes running for the checks; do not ask the developer to start them and do not substitute a temporary database merely because `.postgres/` is ignored. These commands are explicitly authorized to manage their local test infrastructure and generated runtime files, including the PostgreSQL cluster under `.postgres/`. Manual changes to cluster files and local environment files remain prohibited.

Domain selection uses native tags from `tests/tags.ts`: `admin`, `profile`, `settings`, `auth`, `spaces`, `files`, `error-reports` and `space/<type>` (currently `space/notes` and `space/passwords`). Vitest commands accept `-- --tags-filter=settings`; Playwright commands accept `-- --grep=@settings`. New and changed tests for a cataloged domain must carry the corresponding tags, directly or by inheritance; follow `tests/AGENTS.md` for ownership and intersections. Keep package.json commands at the suite level rather than adding per-domain aliases. See [Selecting a domain](docs/src/testing/_.md#selecting-a-domain) for the catalog, examples, listing and setup requirements; the verification scope rules below still apply.

## Project Structure

- `app/` — frontend: `components/`, `pages/`, `composables/`, `stores/`, `constants/`, `utils/`, `assets/` (see `app/AGENTS.md`)
- `server/` — Nitro backend: `api/`, `guards/`, `services/`, `repositories/`, `db/` (Drizzle schemas in `db/schemas/`), `constants/`, `types/`, `utils/` (see `server/AGENTS.md`). Generic file services/repositories own authenticated resumable upload infrastructure; registered consumer adapters own feature-specific bindings and lifecycle. Anonymous error reports own synchronous attachment metadata/liveness and use generic one-shot byte storage in a separate private namespace (see `docs/src/entities/files.md`)
- `shared/` — code shared between client and server: `schemas/` (Zod), `validators/`, `types/`, `constants/`, `helpers/`, `apiResponses/`
- `tests/` — Vitest tests, Playwright E2E/visual tests in `tests/playwright/`, and isolated production memory tests in `tests/memory/` (see `tests/AGENTS.md`)
- `scripts/` — dev/generator scripts
- `docs/` — VitePress documentation
- `docs/src/developerGuidelines/workflow/` — canonical task workflow for forming and evaluating an idea, executing its plan, and reviewing the result
- `storage/` — ignored runtime file data when `BETTER_FILES_DIRECTORY` uses its development default; production should select a persistent private volume (see `docs/src/entities/spaces/notes/files.md`)
- `i18n/` — global locale messages (`en.json` is the default/fallback locale); component-owned messages live in `<Component>.locales.json` beside their Vue SFC according to [`docs/src/developerGuidelines/frontend/localization.md`](docs/src/developerGuidelines/frontend/localization.md)
- The list of supported locales is defined by `i18n.locales` in `nuxt.config.ts` — it is the single source of truth. Every locale from that list must be covered everywhere: a global messages file in `i18n/locales/` per locale, and every `<Component>.locales.json` must declare strings for every configured locale with the same message structure. When adding a new locale, update `nuxt.config.ts` and translate the strings in all of these places in the same task
- When forming an idea for a new space type, review the [capability decision catalog](docs/src/developerGuidelines/howToAddSpaceType.md#space-capability-catalog), record applicable decisions including tutorial necessity, and verify related registrations. Adding or changing a common capability must update that catalog, all existing types’ support decisions, owning adapters and UI/API behavior in the same task.
- When adding a space type, follow the centralized localization ownership and registration rules in [`docs/src/developerGuidelines/howToAddSpaceType.md`](docs/src/developerGuidelines/howToAddSpaceType.md#_10-add-localization)

Subdirectory guidelines live in nested `AGENTS.md` files: `app/AGENTS.md` (frontend), `app/components/ui/AGENTS.md` (UI components), `server/AGENTS.md` (backend), and `tests/AGENTS.md` (testing). Read every applicable file for the area you work in, in addition to this file.

When adding a new top-level directory or materially changing the responsibility of an existing architectural directory, update this section and the overview in `docs/src/projectStructure/_.md`. Internal implementation folders do not need their own project-structure documentation page.

When changing behavior, architecture, public contracts or development conventions already described in `docs/src/` or an applicable `AGENTS.md`, update those documents in the same task. Before finishing, check whether the changed area is documented and keep that documentation consistent with the implementation. Do not document incidental implementation details that are not useful as durable project guidance.

When adding or changing an administration function, document its access requirements, settings and defaults, behavior, validation, failure handling and recovery in `docs/src/administration/`, and register new pages in the documentation navigation. Keep this documentation aligned with the final implementation in the same task, following the source-review checkpoint of the two-phase workflow below.

## Task Workflow

### Starting a new task

When a new request or idea implies file changes, do not begin implementation and do not create `/plan.md` immediately.

First, perform only enough read-only investigation to understand the request. Then ask the developer, in the current conversation language, whether to proceed directly with implementation or to form and agree on the idea first.

Until the developer explicitly chooses an option, do not modify files, run mutating commands, create `/plan.md`, prepare an implementation plan, or begin implementation.

- Choosing direct implementation authorizes creating the required `/plan.md` working record and executing the task without a separate idea-approval round.
- Choosing idea formation starts the idea workflow. Do not prepare an implementation plan or modify project files until the idea is approved.
- If the developer already explicitly requests immediate implementation or refers to an approved plan, do not ask again.

The canonical task workflow lives in [`docs/src/developerGuidelines/workflow/`](docs/src/developerGuidelines/workflow/_.md) and applies to both developers and AI agents:

- When the developer chooses idea formation, follow the [discussion iterations](docs/src/developerGuidelines/workflow/idea.md#discussion-iterations) in the conversation language. Discuss one topic per numbered round, illustrate UI decisions with text mockups, give a reasoned recommendation, and wait for the developer's answers. Reconcile feedback and summarize decisions before asking the next focused questions. Finish with a consolidated idea for explicit approval. Preserve agreed examples in the subsequent plan.
- When preparing and executing an approved implementation plan, follow [`plan.md`](docs/src/developerGuidelines/workflow/plan.md). Before implementation begins, create the task's local working record at the repository root as `/plan.md`; keep decisions, progress, findings, deviations and verification results there instead of relying on scattered chat messages. Keep it until every required part of the task is complete, including implementation, remediation, verification, documentation and any explicitly requested final actions. Never delete `/plan.md` automatically, including after task completion; delete it only when the developer removes it or explicitly instructs the agent to do so. When a new task needs a working record and the existing `/plan.md` belongs to a completed task, ask the developer whether the file may be overwritten before changing it. Do not overwrite or append the new task without explicit approval, even when the developer already requested direct implementation.
- Before declaring an implementation complete, follow [`review.md`](docs/src/developerGuidelines/workflow/review.md).
- Scale the depth of each stage to the task's complexity and risk. The checklists are completeness guides rather than questionnaires that require asking every item separately.
- If planning, implementation or review uncovers a decision that materially changes the product contract, architecture or scope, return to the idea stage and explicitly reconcile the change before continuing.

### Two-phase implementation

Source-code implementation tasks use two phases by default:

1. **Source code and developer review.** Implement all application source code required by the approved idea, including schemas, migrations, configuration, localization and source-owned API metadata where applicable. Do not create or update tests, test fixtures, visual baselines or project documentation during this phase. Present the working result, explain how to inspect it, record deferred verification in `/plan.md`, and stop for the developer's review and corrections.
2. **Tests, documentation and final verification.** Begin only after the developer explicitly approves the source-code result. Add or update tests and documentation, run the required checks, fix findings and complete the final review.

Approval of an idea or plan, a request for direct implementation, and feedback containing corrections do not by themselves authorize phase 2. Incorporate corrections into phase 1 and wait for explicit approval of the resulting source code. The developer may explicitly request a different phase order or authorize both phases together; record that instruction in `/plan.md`.

Source-code formatting and source-level diagnostics may support phase 1; running the app requires explicit authorization under Development services below. Do not edit tests to clear diagnostics before phase 2; record any pending test-context failures. Requirements to add tests and documentation in the same task apply across both phases, and the task is not complete after phase 1. Each implementation plan must separate the phases and record the developer-approval checkpoint. A planning-only request authorizes neither phase. Tasks that only change documentation or planning records have no source-code approval checkpoint and follow their requested scope and applicable verification requirements.

### Development services

Do not start long-lived development services (`npm run dev`, `npm run dev:app`, `npm run docs:dev`, `npm run db:dev`, or equivalents) without an explicit developer instruction authorizing that service. Implementation, verification, preparing a result for review and permission to run terminal commands do not by themselves authorize starting these services. Do not start them merely to make the result convenient to inspect. Use authorized checks and report which behavior still needs inspection instead of introducing an unnecessary launch-approval request.

Authorization to regenerate a migration or reinitialize/migrate a database covers that command and any transient start/stop it manages internally; it does not authorize leaving a separate development database or application running. Record service-specific authorization in `/plan.md`. Do not stop or restart developer-owned services without explicit instruction; clean up services started by the agent when their authorized lifetime ends.

The documented test-infrastructure requirements remain in force: agents must start `db:test` and `dev:test` when required for authorized API or Playwright checks. This exception authorizes the dedicated test services, not ordinary development services.

## Architecture Rules

- Space types are vertical feature packages. The common space layer owns the stable space envelope, cross-type lifecycle and generic contracts; it may transport type-specific `settings` and `values` as opaque discriminated data and select registered schemas, adapters or UI components by `SpaceType`. Construction, inspection, invariants and operations for a concrete type stay in that type's area. Composition roots may import concrete implementations only to register them — they must not implement type-specific behavior or branch directly on a concrete type. Add a generic adapter contract and registry before making a new capability cross-type; follow [`docs/src/developerGuidelines/howToAddSpaceType.md`](docs/src/developerGuidelines/howToAddSpaceType.md) for the complete ownership rules.
- Production API endpoint flow: `server/api/` → validators (from `shared/validators/`) → guards (`server/guards/`) → services (`server/services/`) → repositories (`server/repositories/`) → db. Repositories are the only production application layer touching the database directly. Development-only `.dev.ts` endpoints under `server/api/dev/` are isolated tooling and may perform narrowly scoped database or application operations directly in the handler; do not create production services or repositories solely to support a dev endpoint.
- Layer dependencies are strictly one-way: a repository never imports a service (or anything from a higher layer) — `noImportCycles` enforces this. When a repository must run higher-layer work inside its transaction (type-specific preparation, creating related entities through their services, etc.), it accepts an optional `run<Something>Transaction` callback and the service builds and passes it. Type registries that need service logic live in `server/services/`, not `server/repositories/`.
- Every foreign key must explicitly choose its parent-deletion behavior. A child record that has no independent lifecycle and cannot exist without its parent must use `ON DELETE CASCADE`, including transitively user-owned data. Ordering links, shared entities, cross-references, and relationships requiring data transformation must instead use the appropriate `RESTRICT`/`NO ACTION`, `SET NULL`, or explicit transaction logic. Add or update deletion tests in the same task so no owned data can be orphaned.
- Zod schemas live in `shared/schemas/`, thin wrappers using them live in `shared/validators/`.
- API response shapes are described in `shared/apiResponses/`.
- No key flickering: an object property that can be absent for _some_ entities of a type but present for others is never optional or conditionally absent — it is always present, `null` when there is nothing to put in it. Declare the property as `z.null()` in the per-entity/per-type schemas (types with a value override it with the real schema, types without declare `z.null()` themselves). Example: space settings always travel under the `settings` key of full space objects — an object of the type's settings for types that have them, `null` for types without.
- Every endpoint defines OpenAPI metadata via `defineRouteMeta({ openAPI: { ... } })` — description, summary, tags, request/response examples, status codes (see any file in `server/api/` for the pattern).
- Protected endpoints start with `ensureAuth(event)` from `server/guards/` (returns `userId` or throws 401); ownership checks use guards like `ensureUserOwnSpace` (throws 404).

### Resource lifecycle

- Every long-lived listener, subscription, observer, timer, media resource, background operation and cache has an explicit owner, lifetime and release boundary. Cleanup covers success, failure, cancellation and late completion; caches are bounded and session reset prevents stale results from restoring private state. Follow [Resource lifecycle](docs/src/developerGuidelines/resourceLifecycle.md). Add focused release tests when changing ownership; run `npm run test:memory` for routing/page-transition, preview, upload/session lifetime and Nuxt/Vue dependency changes, alongside the applicable focused functional tests.

### Where to put types

- `server/types/` — types used **only on the server**: they reference server-side types/values, or describe entities used in server code.
- `shared/types/` — types usable on **both client and server**: server response bodies, business entities shared across the stack, or types derived from Zod schemas (e.g. an entity from `server/db/schemas/` re-declared as a Zod schema, with the type built via `z.output`).

When a type is needed by the client in any way, it belongs in `shared/types/` — not `server/types/`.

## Imports

- Auto-imports are **disabled** (`imports.autoImport: false`) — always write explicit imports.
- No barrel files / re-export-all (`noBarrelFile`, `noReExportAll` lint rules).
- Prefer alias paths over relative ones: resolve imports through aliases (`~~/`, `#imports`) whenever possible; fall back to a relative import only when an alias is not applicable (e.g. a sibling file in the same folder). Relative imports use the `.js` extension: `from "./__create.js"` — not `from "./__create"`.
- Use the `~~/` alias for cross-root imports (e.g. `~~/shared/constants/...`) and `#imports` for Nuxt auto-import helpers (`defineEventHandler`, `readBody`, `createError`, etc.).

## Code Style

Formatting/linting is enforced by **Biome** (`biome.json`) — it is the single source of truth for style rules. Agents run `npm run biome` themselves and fix the reported lint/format errors.

Code comments are written in **English** (regardless of the conversation language).

Markdown prose is written as one logical line per paragraph or list item. Do not manually wrap or truncate Markdown lines to a maximum width; preserve the surrounding file's unwrapped style.

### Utility modules

- A cohesive utility exposing several operations through one object uses its own folder: `index.ts` assembles a named object from imported `__<operation>.ts` implementations and exports it by default. Keep operation bodies out of `index.ts`; it is an assembly module, not a barrel of re-exports.
- When operations share dependencies or state, put their initialization in an internal module such as `__context.ts`. Operations import it directly, never through their own `index.ts`, to avoid cycles and duplicate instances. Preserve the state's lifecycle; request- or session-owned state must not become a module singleton.
- Keep a small standalone utility function in one file; this convention does not require splitting every helper or refactoring unrelated utilities. See [code style and module conventions](docs/src/developerGuidelines/codeStyle.md#utility-modules).

### User action logging

- Every new key user action must expose a stable semantic `<entity>.<action>` target. Put `data-action-log` on the feature-level interactive element when one concrete DOM click represents the action; use `betterActionLogger.add(target)` in the feature handler when the important result has no suitable single click path, such as a keyboard-capable select result. Do not add feature semantics inside generic UI primitives.
- Do not log every dropdown opening. Log it only when opening the menu, mode, or hidden-action panel is diagnostically meaningful. For ordinary selects, filters, sorting, and settings, log an accepted change instead of opening the list. Never put a target on a dropdown/select container that also contains options or other actions.
- Action targets never depend on localized labels, user-entered text, entity names, DOM structure or CSS classes.
- Never put user IDs, entity IDs, usernames, input values or other user content in action-log targets or context. The global logger adds the current route, space type and serialized space settings automatically.
- Do not import logger code into a feature component solely to supply context. For a programmatic result, call the existing global logger after no-op/pending/invalid guards and before navigation or another contextual state change; do not also mark option clicks for the same action.

### JSDoc

- JSDoc comments must use proper JSDoc tags (`@description`, `@param`, `@return`, `@template`, etc.) instead of plain unstructured text — e.g. `@description` for the body, `@param <name> - <description>` per parameter, `@return` for the return value, `@template <Name> - <description>` per generic parameter
- The short summary sentence stays above the tags; everything else goes under the corresponding tag
- Use multiline JSDoc blocks: put `/**` and `*/` on their own lines, align each `*` one space after the containing declaration's indentation, and leave a blank `*` line between the summary and tag sections. Put extended `@description` text on the following lines and wrap prose at about 80 columns, including indentation; keep tag continuations readable rather than stretching comments into long single lines.
- Every plugin in `server/plugins/` and `app/plugins/`, including client-only and server-only Nuxt plugins, must have a JSDoc comment immediately before its plugin definition explaining why the plugin is needed and which application behavior it initializes or maintains. Explain relevant execution timing and resource cleanup when applicable; do not merely restate the filename or the plugin API call. Follow the same requirement when adding or changing a plugin.
- Every route middleware in `app/middleware/`, including global and named middleware, must have a JSDoc comment immediately before its middleware definition explaining why it is needed and which navigation behavior or constraint it enforces. Explain relevant checks, redirects and execution conditions when applicable; do not merely restate the filename or the middleware API call. Follow the same requirement when adding or changing middleware.
- Every Web Worker entry file (`*.worker.ts`) must start with a multiline English JSDoc comment before any imports or executable code. Explain why the worker is needed, which application behavior it supports and what work it performs off the main thread. Describe relevant messages and cleanup when applicable. Keep this comment up to date when adding or changing a worker.

### Timestamps

- Entity timestamps (`createdAt` / `updatedAt`) are always ISO strings in the exact `new Date().toISOString()` format — `YYYY-MM-DDTHH:mm:ss.SSSZ`, always with milliseconds, always UTC (`Z`). No offset forms, no second-precision strings
- Entity timestamp columns are stored as PostgreSQL `timestamp(3) with time zone` through the shared Drizzle custom type in `server/db/customTypes/timestamp.ts`; application, service, repository and API types remain ISO strings rather than `Date`
- Zod schemas must declare them via `z.iso.datetime({ precision: 3 }, ...)` — never without `precision: 3`
- For format checks in tests use the shared constants from `shared/constants/regexes.ts` (`ISO_DATETIME_REGEX`, `UUID_V4_REGEX`) — do not declare local regex literals for these formats

### Entity key ordering

Keys of entity objects (Drizzle table columns in `server/db/schemas/`, Zod schemas in `shared/schemas/`, entity maps/types) are grouped by meaning in this order:

1. **Identity** — `id` (and other unique identifiers)
2. **Content** — `name`, `description`, `value`, `type` (what the entity _is_)
3. **State / display** — `complete`, `canBeComplete`, `progressBar`, and similar flags
4. **Relations** — foreign keys (`userId`, `spaceId`, `noteId`, ...) and ordering references (`afterId`)
5. **Timestamps** — `createdAt`, `updatedAt` (in this order)

Rules:

- Keys of the same group go consecutively, one under another with no blank lines between them
- A blank line separates each group from the next
- Keys inside a group keep alphabetical order
- JSDoc comments move together with their keys
- Derived schemas (`toCreate`, `toUpdate`, `pick`/`omit`/spread wrappers) don't need manual sorting — they inherit key order from the base schema

### Naming

- Files/folders: `camelCase`
- Module-private helpers (not part of the public module surface) are prefixed with `__` (e.g. `server/services/spaces/__create.ts`, `tests/helpers/spaces/__create.ts`) — follow this pattern
- A single `_` prefix in entity folders denotes the entity's internal description (e.g. `shared/schemas/spaces/_.ts` — the base space schema, `shared/schemas/spaces/_id.ts` — its id schema); core/private functionality inside those folders uses the double `__` prefix (e.g. `shared/schemas/spaces/__fullMap.ts`, `__toCreateMap.ts`)
- Exported functions are as a rule anonymous and exported via `export default` — their name comes from the file name
- Constants are named in `SNAKE_UPPER_CASE`

## Mandatory final code review checklist

Review the full task diff, including staged changes and new untracked files. Apply every relevant check to each affected area. Review source before handing phase 1 to the developer. Review tests and documentation in their authorized phase. Fix and recheck findings within scope. Preserve unrelated work. Follow written rules over conflicting examples.

### 1. Naming

- Use descriptive `camelCase` variables and verb-led functions.
- Prefer `is`, `has`, `can`, `should` or `was` for booleans where natural. Use plural collections and singular items. Avoid obscure abbreviations and ambiguous short names. Keep domain terms consistent across layers.
- Check `SNAKE_UPPER_CASE` constants, `PascalCase` types and components, `Ui*` primitives, `useX` composables and `useXStore` stores. Check `_` and `__` against [Naming](#naming). Ordinary local `const` variables use `camelCase`.

### 2. Files and structure

- Compare similar modules for directory, file and folder casing and exceptions, declaration order, imports and dependencies. Keep each responsibility with its owner. Check utility layout and type placement against the rules above.
- Reuse existing helpers, schemas, constants and components. Remove unjustified wrappers, splits and abstractions.

### 3. Imports and exports

- Verify explicit imports, aliases, relative extensions, Drizzle exceptions, type-only imports/exports and `biome.json` grouping and spacing.
- Prefer anonymous default function exports. Expose only required contracts. Exclude barrels, wildcard or redundant re-exports, exports from Vue SFCs, cycles and reverse dependencies.

### 4. JSDoc and comments

- Require meaningful English JSDoc for public functions and methods, composables and non-obvious functions.
- Check mandatory JSDoc sites including props, plugins, middleware, Web Worker file headers, manual preview pages, Drizzle tables and columns.
- Check [JSDoc](#jsdoc) formatting and tags against actual parameters, results, generics, defaults, units, nullability, constraints and side effects.
- Explain unusual decisions, ordering, workarounds and edge cases in English. Update stale comments and remove obvious restatements.

### 5. Spacing and readability

- Separate independent steps and declarations with one blank line. Keep related statements together.
- Separate early exits and final returns from substantial logic where helpful. Keep comments adjacent to their targets.
- Check indentation and [entity group spacing](#entity-key-ordering). Remove repeated and block-edge blank lines. Simplify nesting, complex conditions and long expressions where possible.

### 6. Architecture and consistency

- Trace layer boundaries and ownership. Match existing function, dependency, error and result patterns. Compare DB, Zod, types, API and consumers for consistent fields, ordering, timestamps and stable keys.
- Remove unjustified casts, `any` and non-null assertions.
- Verify handling of failure, cancellation, repeated actions, partial completion and resource ownership and cleanup.
- Extract meaningful repeated values and magic numbers. Keep changes minimal.

### 7. Area rules

- [Frontend](app/AGENTS.md) and [UI](app/components/ui/AGENTS.md) — check reuse of components, composables and VueUse, reactivity, Pinia ownership, component contracts against types, README and callers.
- Check CSS tokens and nesting, responsive layouts, themes, motion, semantics, keyboard access, focus, ARIA, all locales, request helpers, loading, errors, cancellation, duplicate submissions, and privacy-safe action logging.
- [Backend](server/AGENTS.md) — check validation, authentication, ownership, transactions, foreign keys and OpenAPI.
- [Tests](tests/AGENTS.md) — check placement, naming, tags, helpers and coverage.
- Verify documentation and examples against current behavior and contracts.

### 8. Final diff

- Reread every task file and its changes against the request and applicable instructions.
- Search for old names, obsolete paths, dead code, debug output, placeholders, commented-out code and temporary TODOs and FIXMEs.
- Verify consumers, registrations, configuration, migrations and generated files.

## Verification

- Before final verification, complete the [manual checklist](#mandatory-final-code-review-checklist). Then run `npm run biome` followed by `npm run typecheck` yourself for every task, including documentation-only and non-test tasks. Inspect automatic edits. Fix diagnostics, repeat affected checks and rerun both commands after manual fixes. A skipped mandatory check blocks completion even if both commands pass.
- Report a brief status for each of the eight groups and both commands. Distinguish passed, inapplicable, deferred and blocked checks. Explain findings, limitations and any checks left undone.
- `npm run typecheck` generates project sources and Nuxt configuration, checks server declarations before their client/tooling consumers, and checks all test/script contexts sequentially with a bounded heap. Keep static Nuxt types separate from Vitest's runtime mock aliases. Dependency declaration checking follows Nuxt's `skipLibCheck` default; all strict source checks remain enabled. See [type checking](docs/src/testing/_.md#type-checking).
- During phase 2, run only the specific test files that you modify so their failures can be caught and fixed immediately. Do not run broader test suites after each individual task or step. Run the complete `test:unit`, `test:nuxt`, `test:api`, and `test:playwright` suites only once the whole work is fully finished and the developer explicitly asks for them, then fix any failures they report

## Important Restrictions

- **Do not install new dependencies** without explicit user confirmation.
- Do not modify local environment files such as `.env`, `.env.local`, or any other ignored `.env*` files. The tracked `.env.example` is the exception: update it whenever environment variables are added, renamed, or removed so that it remains the complete configuration template.
- Do not manually modify the project-local `.postgres/` cluster or files ignored by `.gitignore`. Running the documented test-service and verification commands is allowed and required; in particular, `npm run db:test` may initialize/start the cluster and prepare the test database, and `npm run dev:test` may create its generated runtime files.
- Do not run `git commit` / `git push` or other git mutations unless explicitly asked.
- Make minimal changes; follow existing code style and patterns in neighboring files.
- Do not disable lint rules or tsconfig strictness to make code pass — fix the code instead.
- When creating files, do not print their contents in the chat — write them to the file system and summarize what was added and why, not the code itself.
- When a file needs multiple changes, apply all of them in a single edit instead of several consecutive ones.
