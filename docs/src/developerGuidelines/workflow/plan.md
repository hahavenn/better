# Creating and executing a plan

## Purpose

This document is a guide for developers and AI agents when preparing and executing an implementation plan for an approved idea.

The purpose of this stage is to turn an agreed product and architectural design into a sequence of verifiable changes, implement them without implicitly changing scope, and prepare the result for independent review through [`review.md`](./review.md).

A plan is a working route, not a formal file list. It should explain what changes, why it is needed, what it depends on, how to verify it, and what proves that each step is complete.

## Working principles

- Use the approved result of [`idea.md`](./idea.md) as the source of the product contract, scope, acceptance criteria, architectural decisions, and risks.
- Do not begin implementation while an open question can materially change the product contract, architecture, migration strategy, or task size.
- Do not repeat idea-stage investigation unnecessarily, but confirm that relevant code, documentation, and worktree state have not changed.
- Order the plan by dependencies and observable outcomes, not by an arbitrary directory or file order.
- Keep steps small enough to verify and cohesive enough to produce a meaningful result.
- For every change, state the reason, expected effect, and verification method. Do not add a file or layer merely for symmetry.
- Implement only approved scope. Evaluate adjacent improvements discovered during work separately.
- Preserve architectural boundaries and follow the root and every applicable nested `AGENTS.md`.
- Do not treat successful file editing as proof of correctness. Every completed step needs proportionate verification.
- Record deviations, new decisions, risks, and impossible steps explicitly.
- Scale plan detail to task complexity and risk. A small local change may use a short plan if it still preserves every applicable contract and check.

## Two-phase execution

By default, source-code implementation tasks have two execution phases separated by explicit developer approval. Represent both phases and their checkpoint in root `/plan.md` before implementation. Approval of the idea or plan and choosing direct implementation authorize source-code work, but do not authorize phase 2. A planning-only request authorizes neither phase.

### Phase 1: source code and developer review

Implement the complete application source code needed for the approved behavior. This includes applicable shared schemas and types, backend and frontend code, configuration, generated migrations, localized product strings and source-owned OpenAPI metadata. Preserve the existing architectural and lifecycle rules.

Do not create or modify tests, test fixtures, visual baselines or project documentation yet. Source-code formatting and source-level diagnostics may support inspection; running the app requires explicit authorization under Development-service authorization below. Do not edit tests to resolve test-context failures during this phase. Record deferred checks and any failures honestly rather than declaring the task verified.

Hand off a concrete result: describe the implemented behavior, changed source files, how the developer can inspect it, and pending tests, documentation and verification. Update root `/plan.md` to show that source code awaits developer review, then stop. Incorporate requested corrections into this phase and present the revised result. Corrections alone do not authorize phase 2.

### Phase 2: tests, documentation and final verification

Start only after the developer explicitly approves the resulting source code. Record that approval in root `/plan.md`. Add or update the required tests, fixtures, visual baselines and documentation, run applicable focused checks and mandatory verification, remediate findings, and perform the final review through [`review.md`](./review.md).

The task remains incomplete between phases. Requirements to update tests and documentation in the same task apply across both phases; they do not require or authorize doing that work before source approval. Keep deferred work visible until completed. If verification requires material source changes, follow the existing plan-change and idea-reconciliation rules rather than silently changing the approved contract.

The developer may explicitly request another order or authorize both phases together; record the instruction and follow it without asking again. Tasks limited to documentation or planning have no source-code checkpoint and complete their requested scope with applicable checks.

## Development-service authorization

Do not start long-lived ordinary development services, including `npm run dev`, `npm run dev:app`, `npm run docs:dev` and `npm run db:dev`, unless the developer explicitly instructs you to start that service. Neither implementation approval nor the need to inspect or hand off a working result implies that authorization. Source-code handoff may provide inspection instructions without starting the environment. Do not request launch permission merely for convenience when authorized checks can continue without it.

Keep command scopes distinct: permission to regenerate migrations or reinitialize/migrate a database authorizes that command and its internally managed transient startup/shutdown, but not a separate service kept running afterward. Record explicit service authorization, ownership and release conditions in root `/plan.md`. Preserve developer-owned processes unless instructed to stop or restart them, and clean up agent-owned services at the end of their authorized lifetime.

Dedicated test infrastructure remains separately authorized by the repository's testing rules: start `db:test` and `dev:test` when needed for authorized API or Playwright checks. Do not substitute ordinary development services for this test infrastructure.

## 1. Inputs and idea readiness

Before planning, collect or confirm:

- a concise problem statement and desired result;
- approved user scenarios;
- scope and non-goals;
- product rules and acceptance criteria;
- the selected approach and rejected meaningful alternatives;
- the latest agreed examples from [discussion iterations](./idea.md#discussion-iterations), including interface sketches and corrections;
- established facts, accepted decisions, and explicit assumptions;
- known risks and mitigations;
- the affected-area map;
- the preliminary file structure;
- critical user scenarios and their expected verification levels;
- documentation, migration, compatibility, and rollout requirements where applicable.

Check whether the inputs are current:

- Have relevant code, schemas, public contracts, or documentation changed since the idea was formed?
- Are there new user changes in the worktree that overlap planned files?
- Have all decisions required before planning been made?
- Do acceptance criteria, scope, and the selected architecture agree?
- Can every material acceptance criterion be verified?

The idea result may be supplied in a task or discussion rather than a separate document, but it must answer the applicable questions above. Do not infer material product decisions solely from the apparent code structure.

## 2. Implementation constraints

Before detailing steps, record constraints that affect how work is ordered and performed:

- applicable `AGENTS.md` files and `docs/src/` pages;
- forbidden actions or actions requiring separate approval;
- whether new dependencies are allowed;
- environment, database, and external-service constraints;
- backward-compatibility requirements;
- whether existing data must be preserved;
- transaction, retry, and rollback requirements;
- available verification commands and required running services;
- CI, test-environment, and browser-environment limits;
- files with existing user changes;
- destructive or difficult-to-reverse actions.

Connect each constraint to a plan decision. For example, a prohibition on new dependencies requires an existing utility or a local implementation, while preserved data requires a migration rather than a reset.

## 3. Refining the change structure

Turn the idea's preliminary file structure into a verified implementation map. Find exact existing paths, neighboring patterns, consumers, and tests.

For every file to be created, changed, moved, or deleted, record:

- the change type;
- current responsibility, when the file exists;
- responsibility after the change;
- why it is needed;
- expected content or changed public contract;
- dependencies and significant direct or indirect consumers;
- related registries, maps, generated artifacts, or navigation entries;
- corresponding tests and documentation;
- applicable `AGENTS.md`;
- the plan step that changes it.

Validate the structure:

- Does logic live in its owning layer?
- Does the change introduce an upward dependency or import cycle?
- Does it duplicate a schema, type, helper, UI component, or service rule?
- Does it create a barrel file or unnecessary public export?
- Does one file mix independent responsibilities?
- Is one cohesive responsibility split across unnecessary files?
- Have all consumers of renamed, moved, or removed contracts been found?
- Are generated files changed through their source of truth rather than manually?

The map may evolve when new dependencies are confirmed, but a material architectural deviation must follow the plan-change procedure.

## 4. Selecting an implementation strategy

Choose a decomposition that matches the dependencies.

### Vertical slices

Prefer vertical slices when one part of a feature can be completed and verified across all necessary layers independently. A slice may include a shared contract, persistence, API, frontend, and tests for one observable scenario.

### Layered implementation

Use a layered order when a lower-level contract must exist before every consumer: for example, migration and schema, repository and service, then endpoint and frontend. Do not call an intermediate state complete when it cannot work without later layers.

### Preparatory change and primary feature

Use this structure when a safe refactor, extension point, or removal of a technical blocker is required first. The preparatory change needs its own justification, should avoid unrelated behavior changes, and must be verified before the feature is added.

### Migration and transition period

Use this strategy when old and new contracts must coexist temporarily. Explicitly plan schema change, backfill, consumer migration, compatibility-layer removal, and safe rollback conditions.

The selected strategy should minimize broken intermediate states, repeated editing of the same files, and late discovery of architectural problems.

## 5. Dependencies and step order

Map dependencies before numbering steps:

- Which contracts must exist before their consumers?
- Which database changes precede repository operations?
- Which services or adapters are required by endpoints and frontend code?
- Which registries must change with the implementation?
- Which test helpers are needed before scenario tests?
- Which changes are independent?
- Which steps touch the same files and must not run in parallel?
- Where is a checkpoint needed before a difficult-to-reverse change?

Order steps within their authorized execution phase so that:

- every step has its prerequisites;
- a public contract and its consumers diverge for as little time as possible;
- schemas, types, runtime validation, and response shapes change together;
- migrations and application code are compatible in the required order;
- during phase 2, focused tests run as their coverage is added or updated;
- documentation changes with the finalized contract;
- destructive or risky operations run only after their exact target and preconditions are verified.

## 6. Plan-step format

Each step should contain the applicable elements below.

### Goal

State the verifiable outcome and which part of the idea it implements.

### Changes

- exact files or areas;
- change type;
- changed contracts, behavior, or data flow;
- important implementation constraints;
- consumers and registrations that must change together.

### Preconditions and dependencies

- required previous steps;
- required decisions or external conditions;
- assumed existing data or state.

### Verification

- focused tests or diagnostic commands;
- expected observable result;
- covered acceptance criteria;
- manual checks only where automation is insufficient or impossible;
- signs of regression or incorrect implementation.

### Documentation

List pages, component README files, OpenAPI metadata, examples, or `AGENTS.md` files that must change with the behavior.

### Risks and recovery

State what can fail, how to detect it, and how to restore a consistent state safely.

### Completion condition

Give concrete evidence that allows work to proceed. Phrases such as “implement backend” without an observable outcome are insufficient.

## 7. Detail by affected area

Use this section as a completeness check rather than creating one step for every bullet.

### Shared contracts

- schemas, validators, and derived types;
- create, update, query, projection, and response shapes;
- stable keys, nullable values, and no key flickering;
- constants, defaults, endpoint paths, tuples, and registries;
- serialization, helpers, and error contracts;
- frontend and backend consumers;
- synchronization and completeness tests.

### Database

- Drizzle schemas, columns, constraints, indexes, and foreign keys;
- parent-deletion behavior for every new relation;
- ownership graphs and cascade paths;
- migration and possible backfill;
- transaction boundaries, ordering links, and timestamp propagation;
- existing-data compatibility and rollback;
- space and account deletion coverage.

### Backend and API

- route, method, params, query, body, and response;
- validation, authentication, ownership, and relationship guards;
- service orchestration and business invariants;
- repository operations, transactions, and database-error mapping;
- response types and stable errors;
- OpenAPI metadata, statuses, and examples;
- service unit tests, API tests, and applicable repository-error tests.

### Frontend

- page, feature-component, and shared-UI boundaries;
- state ownership and lifecycle;
- SSR, hydration, and session reset;
- requests through `safeFetch`, loading, duplicate-action prevention, and error recovery;
- refresh or rollback of authoritative state;
- empty, loading, success, and error states;
- responsive, light/dark, and reduced-motion behavior;
- semantics, keyboard interaction, focus management, and announcements;
- localization and privacy-safe action logging;
- component README, unit, Nuxt, and Playwright tests.

### Documentation and tooling

- durable behavior and contracts under `docs/src/`;
- component public APIs in adjacent `readme.md` files;
- OpenAPI metadata;
- project structure and `AGENTS.md` when responsibilities or conventions change;
- `.env.example` when configuration changes;
- generators when their sources of truth change;
- documentation navigation for new pages.

## 8. Testing plan

Connect verification to acceptance criteria, risks, and critical scenarios rather than only to files.

For each material behavior, determine:

- the fastest reliable test level;
- whether an existing test must change;
- whether a new test is required;
- applicable valid, invalid, permission, and failure cases;
- the regression test that should fail without a defect fix;
- data invariants requiring database assertions;
- browser-only properties that happy-dom cannot verify reliably;
- critical end-to-end user scenarios requiring Playwright;
- internal invariants of those scenarios that unit, Nuxt, or API tests verify more reliably;
- whether a visual checkpoint is required and how changed snapshots will be reviewed.

Distribute checks throughout implementation:

- during phase 1, use source-level diagnostics and app inspection as needed and record tests and final verification as deferred;
- during phase 2, run only changed test files or the narrowest suitable command during a step;
- do not defer focused tests until the end;
- run both `npm run biome` and `npm run typecheck` after every complete task, including documentation-only tasks, and resolve every diagnostic;
- run full `test:unit`, `test:nuxt`, `test:api`, and `test:playwright` suites only when the developer explicitly requests them;
- do not update visual snapshots before manually reviewing the differences.

Do not duplicate one contract at every level without reason. Each level verifies its own responsibility, while critical scenarios connect the layers into a user path.

## 9. Documentation plan

For every changed behavior or contract, determine:

- where it is currently documented;
- which page is the source of truth;
- whether an existing page changes or a new page is needed;
- which links and sidebar entries change;
- whether a UI component public API and `readme.md` change;
- whether OpenAPI metadata and examples change;
- whether development conventions or directory responsibilities change;
- whether the absence of documentation changes must be recorded and why.

Plan documentation in the same step that finalizes the contract, or in an immediately dependent step. Do not leave it as optional post-implementation work.

## 10. Risks, checkpoints, and rollback

Attach relevant idea-stage risks to concrete steps and add risks introduced by the implementation strategy.

For every material risk, identify:

- the step where it arises;
- a detection signal;
- a preventive check;
- a way to limit consequences;
- a rollback or recovery procedure;
- a condition that stops execution.

Add checkpoints before applicable operations:

- migration or transformation of existing data;
- deletion, movement, or bulk renaming of files;
- public-contract changes;
- authentication, ownership, or deletion-behavior changes;
- visual-snapshot updates;
- destructive commands or external-state mutations;
- changes after which old and new code become incompatible.

Rollback does not necessarily mean an automatic reverse migration. It must realistically explain how to restore a consistent state after data and consumers have changed.

## 11. Reviewing the plan before execution

Before implementation, check:

- Is every acceptance criterion connected to a step and a verification method?
- Is every definitely affected file included or explicitly excluded with a reason?
- Does every new file have a clear responsibility, content, and consumers?
- Have usages of renamed, moved, and removed contracts been found?
- Is dependency direction preserved?
- Are registrations and completeness maps included?
- Do schemas, types, validation, persistence, and API responses remain consistent?
- Are migration, existing data, and parent-deletion behavior covered?
- Are loading, errors, repeated actions, accessibility, and localization covered?
- Do critical scenarios have sufficient verification levels?
- Is documentation part of the plan?
- Do risky actions have checkpoints and recovery strategies?
- Are hidden product decisions absent from implementation steps?
- Does the plan exclude non-goals and unapproved improvements?
- Can the result be reviewed without redesigning the idea?

## 12. Executing the plan

### 12.1. Creating the task working record

Before the first implementation change, create `/plan.md` at the repository root and transfer the approved implementation plan into it. The workflow page you are reading defines the durable planning method; root `/plan.md` is the local working record for one concrete task and is ignored by Git by default.

At minimum, root `/plan.md` should contain:

- the task title, goal, and desired observable result;
- the approved product contract, scope, and non-goals needed during implementation;
- agreed examples and text mockups alongside the steps and acceptance checks they illustrate, or in a linked section of the same plan. Preserve the latest labels, action order, relevant mobile and failure states, and any fallback the developer asked to retain. Mark fallback designs separately so they do not become extra implementation requirements. Resolve contradictions between an earlier example and a later decision before handoff;
- accepted architectural decisions and implementation constraints;
- numbered implementation steps with their dependencies, completion conditions, and verification methods;
- separate source-code and tests/documentation phases, the developer-approval checkpoint, and its current authorization status;
- the file map, including each file's purpose and expected change;
- the testing and documentation plan;
- known risks, blockers, checkpoints, and recovery conditions;
- sections for findings, plan deviations, command results, and the final implementation summary.

Use the file as the source of truth for execution state:

- update step statuses as work progresses;
- record newly discovered dependencies, risks, and missing work immediately;
- record decisions and their rationale rather than leaving them only in chat history;
- record failed checks, their causes, and the resulting corrective work;
- record exact verification commands and outcomes;
- keep the actual file map and later steps synchronized with approved plan changes;
- preserve unresolved review findings until they are fixed or explicitly accepted.

Chat updates may summarize progress, but they do not replace the working record. Do not store secrets, credentials, personal data, or unnecessary user content in `/plan.md`.

If `/plan.md` already exists, verify that it belongs to the current task before changing it. Do not overwrite another active task's record. If it belongs to a completed task and the current task needs a new working record, ask the developer whether `/plan.md` may be overwritten and wait for explicit approval before changing the file. Do not append the new task to the completed record as a workaround, and do not treat a direct implementation request as permission to overwrite it. Keep the file while any required work remains, including implementation, review, remediation, focused or explicitly requested full verification, documentation, migration work, generated artifacts, and explicitly requested final actions. Transfer every durable decision, convention, limitation, and follow-up item to the appropriate project documentation or tracker when required, but do not delete root `/plan.md` automatically when the task or review is complete. Delete it only when the developer removes it or explicitly instructs the agent to do so.

### 12.2. Preparation

Before the first change:

- read the root and every applicable nested `AGENTS.md`;
- inspect the worktree and preserve user changes;
- reread neighboring implementation and tests for the first step;
- confirm exact targets of destructive actions;
- verify required local services and commands;
- record any initial state needed for comparison or rollback.

### 12.3. Executing a step

For every step:

1. Confirm its preconditions and continued relevance.
2. Inspect exact files and consumers before editing.
3. Make the smallest coherent set of changes.
4. During phase 2, update related tests and documentation; during phase 1, record this work as deferred.
5. Run checks appropriate to the current phase.
6. Resolve discovered problems before continuing.
7. Compare the actual result with the completion condition.
8. Record status, deviations, new risks, and decisions.

Make related changes to one file as one coherent edit. Never overwrite or revert another person's changes, even when they are unrelated to the task.

### 12.4. Intermediate verification

After a logical slice, verify:

- the application remains consistent;
- the implemented contract still matches the idea and later steps;
- no new consumers or dependencies were missed;
- public shapes, transactions, and ownership rules remain intact;
- source diagnostics and app inspection support the phase 1 handoff; focused tests pass during phase 2;
- later steps need no adjustment beyond implementation details.

### 12.5. Developer source-code approval

When phase 1 is ready, present the source-code result and inspection instructions, identify pending tests and documentation, and stop for the developer's review. Keep root `/plan.md` current with requested corrections and the code's review status. Start phase 2 only after explicit approval of the resulting source code, unless the developer has already explicitly authorized both phases together. Do not mark the task complete at this checkpoint.

### 12.6. Parallel work

Run only independent steps with non-overlapping files, contracts, and migration state in parallel. Define owners, fixed shared contracts, prohibited file overlap, integration order, and post-integration checks first.

Parallel work must not create competing implementations of one decision or hide a sequential dependency.

## 13. Changing the plan during implementation

A small implementation-detail adjustment may update the plan without returning to the idea when it does not change observable behavior, public contracts, architecture, data lifecycle, or scope.

Record:

- what was discovered;
- why the original step is insufficient;
- the exact plan change;
- affected later steps and checks;
- whether the idea and acceptance criteria remain unchanged.

Return to [`idea.md`](./idea.md) and reconcile the change explicitly when it would:

- change a user scenario or acceptance criterion;
- materially expand or reduce scope;
- choose a different architectural owner or public contract;
- change the data model, migration strategy, or deletion behavior unexpectedly;
- accept a new material risk;
- add an independent feature;
- drop a critical requirement as infeasible.

After approval, update the idea, file map, affected steps, and checks. Do not continue with an obsolete plan.

## 14. Blockers and failed checks

When a step is blocked:

- identify the exact cause;
- exhaust safe checks and planned alternatives;
- distinguish missing information from a technical failure;
- record completed work and the current consistent state;
- do not bypass an architectural or product constraint with an unapproved workaround;
- request a decision only when new authority, a product choice, or an external-state change is genuinely required.

When a focused test or check fails:

- determine whether the current change caused it;
- fix implementation or tests according to the approved contract;
- do not weaken an assertion, lint rule, or strictness to get a green result;
- do not update a snapshot without verifying that the new behavior is correct;
- record an existing unrelated failure separately rather than masking it through task changes.

## 15. Tracking progress

For a long-running task, keep every step in one of these states:

- not started;
- in progress;
- awaiting developer source-code review, with tests and documentation deferred;
- completed and verified;
- changed with an explanation;
- blocked with a reason.

Record a short verification result for completed steps, not only that files were edited. The plan is not complete while required checks, documentation, migrations, or unresolved deviations remain.

## 16. Execution result

After phase 2, before handing the result to final review, prepare a factual summary:

1. What was implemented.
2. Which user scenarios and acceptance criteria are covered.
3. Which files and contracts were created, changed, moved, or removed.
4. Which migrations, generated artifacts, and registrations changed.
5. Which tests and checks ran and their results.
6. Which documentation changed.
7. Which deviations occurred and why.
8. Which risks, constraints, or follow-up tasks remain.
9. Which checks the review stage still needs to perform.

Describe the actual result rather than repeating the plan's original intent.

## 17. Readiness criteria for review

The implementation is ready for [`review.md`](./review.md) when:

- the developer approved the phase 1 source-code result and phase 2 was completed, or explicitly authorized another execution order that has been fulfilled;
- every required step is complete or its change was explicitly approved;
- observable behavior matches the approved idea;
- acceptance criteria have implementations and verification methods;
- code, schemas, types, migrations, tests, and documentation are consistent;
- new and changed files retain their stated responsibilities;
- focused tests pass;
- both `npm run biome` and `npm run typecheck` pass without diagnostics;
- critical scenarios are ready for their planned verification;
- destructive and migration operations ended in a consistent state;
- no hidden or unexplained deviations remain;
- remaining limitations and follow-up tasks are explicit;
- a factual implementation summary is available.

Readiness for review does not mean automatic task completion. The next stage confirms conformance to the idea, implementation completeness, test sufficiency, and documentation accuracy. Root `/plan.md` remains present throughout review and after completion unless the developer removes it or explicitly requests its deletion.
