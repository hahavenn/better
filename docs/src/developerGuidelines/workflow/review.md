# Reviewing the result

## Purpose

This document is a guide for developers and AI agents when reviewing an implementation after executing [`plan.md`](./plan.md).

The purpose of this stage is to establish from evidence that the implementation matches the approved idea and plan, preserves architectural and product contracts, is sufficiently tested and documented, and contains no unexplained changes or risks.

This guide describes final review after phase 2 of [two-phase execution](./plan.md#two-phase-execution). The developer's source-code inspection after phase 1 is an earlier approval checkpoint: it does not establish test coverage, documentation completeness or task completion. Check that the source-code approval was recorded before phase 2 began, unless the developer explicitly authorized another order or both phases together. Documentation-only and planning-only tasks use the applicable checks without a source-code checkpoint.

Review covers more than changed-code quality. It connects the original problem, acceptance criteria, actual diff, runtime behavior, data, tests, and documentation into one body of evidence that the task is ready.

## Working principles

- Start from the approved idea and actual result, not only the reported list of completed steps.
- Verify observable behavior and important internal invariants independently: a successful UI does not prove correct data, permissions, or transactions.
- Treat the plan as a guide and decision record, but verify the implementation through code, diff, tests, and documentation.
- Do not treat an absence of test failures as proof of completeness.
- Look for missing consumers, registrations, migrations, deletion paths, locales, tests, and documentation updates, not only defects in added code.
- Separate required defects from improvements and new ideas; do not expand review scope implicitly.
- Give every finding evidence, consequences, and a required action.
- Do not claim a check ran when its command was not executed or its outcome could not be observed.
- Do not weaken assertions, lint rules, types, or acceptance criteria to obtain a successful result.
- Preserve user changes in the worktree and do not attribute unrelated diff to the task.
- Scale review depth to risk, irreversibility, and change size while retaining every applicable contract check.

## 1. Inputs and review boundaries

Before review, collect:

- the final idea document or approved description;
- scope, non-goals, and acceptance criteria;
- critical user scenarios;
- the approved and actually updated plan;
- the current root `/plan.md` working record with progress, findings, deviations, and verification results;
- the implementation summary;
- the reported files created, changed, moved, or deleted;
- migration, generated-artifact, and registration information;
- results of tests and checks already run;
- reported deviations, constraints, residual risks, and follow-up tasks;
- applicable `AGENTS.md` files and documentation pages.

Use root `/plan.md` to reconstruct what actually happened during implementation, but verify its claims against the diff, code, tests, and documentation. Missing or stale working-record entries are review findings when they prevent reliable traceability; the record itself is not proof that a change is correct.

Determine the actual change boundaries:

- inspect worktree state;
- obtain the complete task diff, including untracked files;
- separate user changes and parallel tasks;
- find changes missing from the summary;
- find reported changes absent from the worktree;
- identify the base state used for comparison.

When task changes cannot be separated reliably from unrelated work, do not claim a complete implementation inventory without stating that limitation.

## 2. Tracing idea, plan, and implementation

Build this relationship for every material requirement:

```text
Problem or scenario
→ product contract
→ acceptance criterion
→ plan step
→ actual files and behavior
→ automated or manual verification
→ documentation
```

Check:

- Is every required behavior implemented?
- Does every acceptance criterion have observable evidence?
- Is every critical scenario connected to sufficient tests?
- Is every required plan step complete or explicitly and reasonably changed?
- Are deviations approved and represented in the final result?
- Were non-goals or unapproved improvements implemented?
- Is there code that satisfies no approved requirement?
- Did a technical simplification drop an important idea property?
- Did a public contract change implicitly?

For material requirements, a compact matrix can help:

| Requirement                     | Implementation                | Verification            | Status                         |
| ------------------------------- | ----------------------------- | ----------------------- | ------------------------------ |
| Scenario or criterion reference | Files and observable behavior | Test or manual evidence | Complete / defect / unverified |

Do not create a matrix row for every line of code.

## 3. Verifying the file structure

Compare the preliminary and refined file maps with the actual structure:

- Were all required files created or changed?
- Are unplanned files justified?
- Does every new file match its stated responsibility?
- Did obsolete files remain after a move or replacement?
- Were all imports and consumers of removed or renamed contracts updated?
- Are schemas, helpers, components, or business rules duplicated?
- Was an unnecessary barrel file or public surface introduced?
- Are independent responsibilities mixed?
- Was one responsibility split without practical need?
- Were generated artifacts produced from the correct source of truth?
- Are new documentation pages registered in navigation?

When the actual structure improves on the plan without changing the idea, verify and record the rationale. When it changes architectural ownership, return the decision to the idea or planning stage.

## 4. Architecture and dependencies

Verify applicable rules and real import and call paths:

- Is `api → validators → guards → services → repositories → db` preserved?
- Does only the allowed production layer access the database?
- Does a repository import a service or another higher layer?
- Do business rules, transactions, validation, and request guards live at the correct level?
- Is logic duplicated across endpoint, service, repository, and frontend?
- Were import cycles introduced?
- Are `shared/types/`, `server/types/`, `app/types/`, and component-local types used correctly?
- Are alias, relative-import, and extension rules followed?
- Do registries, maps, and extension points live in the layer that owns their behavior?
- For a new space type or common capability, were applicable decisions from the [space capability catalog](../howToAddSpaceType.md#space-capability-catalog) resolved and implemented? Do shared support, schemas/defaults/settings persistence, initial-data adapters and independent UI registrations agree? Is tutorial presence or absence explicit, and was the catalog updated for new actions?
- Does common space code limit itself to opaque type data and generic dispatch, with concrete behavior implemented by type-owned adapters rather than branches or inline logic in registries?
- Does a shared abstraction have genuinely justified consumers?
- Does a new abstraction make a local change unnecessarily complex?
- Are transaction boundaries and atomicity preserved?
- Was hidden state introduced with the wrong lifecycle?

Inspect close consumers as well as changed files, because boundary violations often appear outside the immediate diff.

## 5. Shared contracts

Compare runtime schemas, TypeScript types, persistence, and public representations:

- Do Zod schemas, validators, and derived types agree?
- Was a schema shape manually duplicated in a divergent interface?
- Are create, update, query, projection, and response shapes consistent?
- Does omission of an input key have its approved meaning?
- Is `null` used for missing values in stable entity representations?
- Is key flickering absent across entities of one type and variants of one representation?
- Are entity key order and naming conventions preserved?
- Do timestamps use millisecond precision, UTC, and a trailing `Z`?
- Are constants, defaults, enums, tuples, and completeness tests synchronized?
- Are all required variants registered in maps and registries?
- Does serialization match the public contract without exposing internal fields?
- Are endpoint constants, API response aliases, and consumers updated?
- Was unexpected backward incompatibility introduced?

A compile-time type that disagrees with runtime validation or serialized output is a contract defect.

## 6. Database and data lifecycle

When data changes, verify:

- Does the Drizzle schema match the approved data model?
- Are columns, primary keys, unique constraints, defaults, nullable rules, and indexes correct?
- Does every foreign key explicitly choose parent-deletion behavior?
- Do owned records have an unbroken cascade path to the space or user?
- Is cascade avoided for ordering links, shared entities, and relations requiring another behavior?
- Are ownership and parent-child invariants preserved?
- Do ordering and cross-reference operations behave correctly during deletion or movement?
- Is the shared timestamp type used, with one timestamp per operation?
- Are required parent timestamps updated?
- Are related writes atomic?
- Can orphan records or partial graphs remain?
- Does the migration match the schema change without accidental operations?
- Are existing data, defaults, backfill, and rollback limitations addressed?
- Were generated migration artifacts handled according to project workflow?
- Do space and account deletion remove only the intended data while preserving other users' data?

When existing data must be preserved, do not validate migration behavior only against an empty database.

## 7. Backend and API

For new and changed endpoints, verify:

- Do method, route, params, query, body, and response match the approved contract?
- Are complete OpenAPI metadata, statuses, and examples defined?
- Does a protected endpoint begin with `ensureAuth(event)`?
- Do validation, ownership, and relationship guards run in the correct order?
- Do ownership checks hide another user's resource when required?
- Is every nested resource verified against its route parent?
- Does the endpoint delegate business logic to a service?
- Does production handler code avoid direct database access?
- Does the service coordinate repositories and sibling services correctly?
- Does a repository avoid importing a higher layer?
- Are transaction callbacks supplied from the correct layer?
- Are expected repository and service failures mapped explicitly?
- Is `503` reserved for retryable infrastructure failures and `500` for unexpected failures?
- Is `401` reserved for a missing or invalid session?
- Are success and error responses stable?
- Are repeated requests and retries safe?
- Are pagination, filtering, sorting, batching, and partial results correct where applicable?
- Did an existing endpoint change without documentation?

Review development-only `.dev.ts` endpoints under their explicit exception without extending it to production API code.

## 8. Frontend

Verify observable behavior and module responsibilities:

- Are page orchestration, feature components, UI primitives, stores, composables, and utilities separated correctly?
- Is shared mutable state in Pinia and invocation-local state in the appropriate owner?
- Is there a module-level reactive singleton that can leak between SSR requests?
- Is session-owned store state reset on logout and centralized session termination?
- Do server-rendered and hydrated states agree?
- Are existing UI components and design tokens reused?
- Does any `.vue` file export types, constants, or functions?
- Do component implementation, `types.ts`, props, models, emits, slots, and provide/inject contracts agree?
- Are API requests made through `safeFetch`, with both result branches handled?
- Does feature code avoid competing handling of session-ending `401` responses?
- Does the appropriate control or region show loading state?
- Are repeated requests and navigation prevented?
- Is authoritative state refreshed or rolled back correctly after mutation?
- Are empty, loading, success, validation, permission, not-found, and error states clear?
- Is user input retained after a correctable failure when required?
- Does the feature work on mobile, tablet, and desktop?
- Are light/dark schemes, stacking layers, and layout constraints correct?
- Are reduced motion and the user's animation setting respected?
- Do controls have correct semantics and accessible names?
- Are all actions keyboard-operable?
- Is focus managed after opening, closing, creating, and deleting dynamic content?
- Are loading, validation errors, and dynamic results announced to assistive technologies?
- Do key actions have stable, privacy-safe targets through a concrete feature-level `data-action-log` attribute or the documented programmatic result path when no suitable single DOM click exists?

Do not consider browser-only behavior verified by a happy-dom test or by reading CSS without an appropriate browser test.

## 9. Localization

Verify:

- Are global and component or space-type messages owned at the correct level?
- Does every locale from `i18n.locales` exist in each affected message file?
- Are type names and other centralized registrations updated?
- Are there inline user-facing strings that should be localized?
- Are interpolation, pluralization, numbers, dates, and time correct?
- Is a sentence assembled from translated fragments that cannot be reordered naturally?
- Are meaning, tone, accessible names, and error guidance preserved in every locale?
- Is localized or user-entered text used as a technical identifier, action target, or test selector?
- Do locale-completeness tests pass?

When translation quality cannot be evaluated confidently, record that limitation separately from technical locale completeness.

## 10. Security, privacy, and observability

Verify trust boundaries and negative scenarios:

- Are all untrusted params, query, body, and external data validated?
- Are authentication, ownership, and nested relationships enforced on the server?
- Can a user read or modify another user's data through a direct request?
- Can the change elevate privileges or bypass a business invariant?
- Does the API return only necessary data?
- Can credentials, IDs, input values, or other user content enter logs, action targets, telemetry, or error reports?
- Can status, message, or timing disclose a protected resource's existence?
- Are operation size, count, frequency, and cost bounded where necessary?
- Was a new abuse path or unbounded expensive query introduced?
- Are secrets and environment variables handled safely?
- Can diagnostics distinguish validation, access, retryable infrastructure, and internal failures?
- Was redundant logging added around automatic error capture?
- Do negative tests prove access denial and absence of data leakage?

The absence of a known attack does not replace review of every new access path and sensitive-data flow.

## 11. Performance and reliability

Verify applicable risks and failure modes:

- Were N+1 queries, extra round trips, or repeated loads introduced?
- Do indexes match expected query patterns?
- Are response size and large collections bounded?
- Are pagination, batching, debounce, or caching needed and correct?
- Does frontend code cause excessive deep reactivity or rendering?
- Did initial load, SSR, hydration, or client bundle cost worsen without justification?
- Are concurrent operations, retries, and repeated actions safe?
- Can lost updates, deadlocks, or long transactions occur?
- Are timeout, cancellation, and cleanup correct?
- Does every long-lived resource have a clear owner and release boundary, including failure, cancellation and late results? Are caches bounded and session resets complete? Follow [Resource lifecycle](../resourceLifecycle.md).
- Do changed resource owners have release tests? For routing/transitions, previews, upload/session lifetime or Nuxt/Vue updates, did the production memory suite run with unchanged logical state and meaningful post-warmup budgets?
- What happens on network failure, partial outage, process restart, navigation, or page close?
- Is consistent state restored after partial failure?
- Is fallback, retry, or graceful degradation clear?
- Can slowdown and failure be diagnosed from existing signals?

Do not require a synthetic performance test for every change, but validate critical assumptions with measurement or a suitable scenario rather than intuition alone.

## 12. Tests

### 12.1. Completeness and correct level

Compare tests with contracts and risks:

- Does every new function or method in a covered area have the required unit test?
- Were tests updated for changed behavior, signatures, and errors?
- Do API tests cover valid data, validation, auth, ownership, missing resources, and relevant error mapping?
- Do Nuxt tests cover observable component and page behavior, loading, events, keyboard interaction, and focus?
- Do Playwright tests cover critical end-to-end user scenarios and browser-only behavior?
- Are data invariants verified through API or database assertions rather than only through UI?
- Is there a regression test that reproduces a fixed defect?
- Is one contract duplicated at multiple levels without reason?
- Are tests coupled to incidental DOM structure, Vue internals, or implementation details?
- Are any tests skipped, focused, or order-dependent?
- Are existing helpers used for valid setup and raw requests for invalid cases?
- Is isolation preserved, including cleanup of mounted and teleported state?
- Is a snapshot substituting for focused assertions?

### 12.2. Critical scenarios

For every critical scenario, confirm:

- Playwright covers the complete path when it depends on UI, navigation, and backend;
- permissions and data invariants are covered at a reliable lower level;
- failure does not leave corrupted or indeterminate state;
- repeated action, retry, or interruption is covered when it is a material risk;
- the test fails when the critical property is broken;
- the test does not verify only a success indicator while ignoring data state.

### 12.3. Running checks

During review:

- run specific changed test files and tests required by identified risks;
- run both `npm run biome` and `npm run typecheck` for every task, including documentation-only tasks, and resolve every diagnostic before a positive conclusion;
- run an additional build command when bundling, documentation navigation, or generated output is affected;
- run full `test:unit`, `test:nuxt`, `test:api`, and `test:playwright` suites only when the developer explicitly requests them;
- do not report a full suite as passed when only a focused subset ran;
- do not update visual snapshots before manually reviewing changed images;
- record exact commands, results, and environment limitations.

Investigate a test failure first. Do not change the expected result merely because implementation differs.

## 13. Documentation

Compare documentation with the actual implementation:

- Were pages describing changed behavior, architecture, or public contracts updated?
- Do examples match the current API?
- Do component README, implementation, `types.ts`, and tests agree?
- Are OpenAPI metadata, statuses, and examples complete?
- Was `AGENTS.md` updated when a convention or area responsibility changed?
- Were project-structure pages updated when top-level structure or directory responsibility changed?
- Are new pages registered in sidebar navigation?
- Were `.env.example` and generator documentation updated when required?
- Does documentation claim unsupported or unimplemented behavior?
- Does a new page duplicate an existing source of truth?
- Does documentation expose incidental implementation detail without durable value?
- Does the documentation build pass after route and link changes?

When documentation did not change, verify the reason rather than accepting an empty diff automatically.

## 14. Incomplete-work search

Search the repository and changed files for:

- task-added TODO, FIXME, temporary fallback, or placeholder markers;
- commented-out production code;
- debug logging;
- temporary feature flags without a lifecycle plan;
- unused files, imports, exports, or routes;
- partial registrations;
- compatibility layers without removal conditions;
- tests that freeze current implementation without verifying a contract;
- documentation promising an unimplemented feature;
- old names remaining after a rename;
- missing migrations or generated output;
- local environment assumptions absent from `.env.example` or documentation.

Every intentional follow-up needs a reason, boundary, and effect on current readiness.

## 15. Finding classification

Every finding should include:

- severity;
- a concise description of the violated contract or risk;
- an exact file and location;
- a reproduction scenario or logical proof;
- consequences for users, data, security, or maintenance;
- required remediation or decision;
- the check that will confirm resolution.

Use these levels.

### Blocking

The implementation cannot be considered ready: data loss or corruption, a security violation, an unimplemented key scenario, an incompatible migration, a broken build, or another critical contract failure.

### Significant

Behavior is incomplete or unreliable, a required architectural rule is violated, or an important check or documentation update is missing. Fix it before completion.

### Minor

A localized quality or maintenance problem with limited impact. Fix it in the current task when it belongs to scope and requires no new product decision.

### Suggestion

A possible improvement that is not required by the approved idea. It does not block completion and must not expand scope implicitly.

Do not inflate severity for a style preference or reduce it because the diff is small. Consequences determine severity.

## 16. Remediation after review

For blocking, significant, and applicable minor findings:

1. Confirm the finding and violated requirement.
2. Determine whether remediation belongs to approved scope.
3. Return to the appropriate [`plan.md`](./plan.md) step or add an explicitly justified corrective step.
4. Update implementation, tests, and documentation consistently.
5. Rerun focused checks for affected behavior.
6. Recheck the original finding and adjacent contracts.
7. Update the factual implementation summary.

Return to [`idea.md`](./idea.md) when remediation changes acceptance criteria, product behavior, scope, architecture, data lifecycle, or acceptance of a material new risk.

Do not remediate a finding by weakening the contract without approval. Do not close it based only on a code edit without repeated verification.

## 17. Final review report

The result should contain:

1. A readiness decision.
2. Reviewed scope and known review limitations.
3. Conformance between idea, acceptance criteria, and implementation.
4. Findings ordered by severity.
5. Remediation status of required findings.
6. Verified critical user scenarios.
7. Commands run and their results.
8. Checks not run and the reasons.
9. Migration, generated-artifact, and documentation status.
10. Residual risks and accepted follow-up tasks.

When no findings exist, state that explicitly while still listing checks and limitations. “Everything looks good” without evidence is insufficient.

## 18. Review decisions

### Ready

- the idea and acceptance criteria are implemented;
- required contracts and invariants hold;
- no blocking or significant findings remain;
- applicable checks pass;
- documentation is current;
- residual risks are explicit, accepted, and do not prevent use of the feature.

This decision does not authorize deletion of root `/plan.md`. Keep the working file after review and task completion unless the developer removes it or explicitly instructs the agent to delete it. If a later task needs its own working record, ask the developer for explicit permission before overwriting the completed plan; do not append the new task to it.

### Changes required

- blocking or significant findings exist;
- an acceptance criterion is not implemented or verified;
- tests, migration, or documentation are insufficient;
- an unexplained plan deviation exists;
- the result cannot safely be considered complete.

After remediation, repeat review for the findings and affected neighboring contracts.

### Review blocked

- a required product decision or authority is missing;
- task diff cannot be separated from conflicting changes;
- a required environment or external state is unavailable;
- a migration or critical scenario cannot be verified with available means;
- required inputs are missing and a conclusion would be speculative.

State the exact missing condition and the safe checks already completed.

## 19. Task completion criteria

A task may be declared complete when:

- review concludes “Ready”;
- every required acceptance criterion has evidence;
- critical user scenarios are verified at suitable levels;
- code, contracts, data model, tests, and documentation agree;
- applicable focused checks, `npm run biome`, and `npm run typecheck` pass;
- build or documentation build was checked where affected;
- migrations and generated artifacts are verified and included;
- no blocking or significant findings remain;
- unrun full suites are stated honestly and not presented as passed;
- residual risks, limitations, and follow-up tasks are explicit;
- every other completion criterion and explicitly requested final action has been satisfied;
- every durable item from root `/plan.md` has been transferred to its permanent destination;
- the final report lets another participant understand exactly what was checked and how.

After all criteria above are satisfied and no required work remains, the task may be declared fully complete while root `/plan.md` remains in place. Never delete the file automatically; deletion requires the developer to remove it or give an explicit instruction. A later task requires separate explicit permission before this completed record is overwritten, and its plan must not be appended without that permission. Task completion does not authorize `git commit`, `git push`, deployment, or another external action unless requested separately.
