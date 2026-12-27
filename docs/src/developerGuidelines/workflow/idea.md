# Forming and evaluating an idea

## Purpose

This document is a guide for developers and AI agents when forming and evaluating an idea before creating an implementation plan.

The purpose of this stage is to understand the problem, define the expected behavior and task boundaries, evaluate the idea against the existing architecture, identify risks, and prepare a sufficient foundation for `plan.md`.

Do not change code, documentation, or configuration during this stage unless implementation or prototyping was requested separately. Repository investigation, safe diagnostic commands, and verification of existing behavior are allowed.

## Working principles

- Every list of questions in this document is a completeness check, not a questionnaire. Derive answers from the idea draft, code, documentation, and tests first. Ask follow-up questions only for material gaps. By the end of the stage, every applicable material point must be established, accepted as an explicit assumption, or recorded as an open question or blocker.
- Investigate the existing state before proposing a solution or asking questions.
- Do not ask questions that can be answered reliably from code, documentation, `AGENTS.md`, or tests.
- Do not treat the initial task description as the final contract. Check it for ambiguity, contradictions, and missing scenarios.
- Ask questions in small thematic groups and explain which decision each nontrivial question affects.
- When possible, recommend a justified default and describe its alternatives.
- Do not select a technical solution merely because it was suggested first.
- Keep established facts, decisions, recommendations, assumptions, and open questions distinct.
- Do not present a preliminary file-impact estimate as confirmed before investigating the repository.
- Do not expand the task implicitly. Record adjacent improvements separately and explicitly decide whether they belong to the current scope.
- Do not proceed to implementation planning while unresolved questions could materially change the product contract, architecture, or task size.

## Discussion iterations

Use this format when the developer chooses to explore an idea. Conduct the discussion in the conversation language. Scale the number of rounds to the decisions that remain. A small change may take one round. If the developer has already settled every material point, go straight to the consolidated summary.

1. **Start with the user's goal.** Briefly describe the scenario and the relevant behavior you verified in Better. Identify what can be reused and which decision affects the most later choices. Start there.
2. **Discuss one topic at a time.** Use a heading such as “Iteration 2. What happens to unread reminders?” Number the questions so the developer can answer by number or comment on individual passages. Keep each group small enough to address in one reply. Wait for that reply before moving to the next topic.
3. **Make the decision concrete.** Show a realistic example with the resulting behavior. For meaningful alternatives, use short labeled options or a comparison table. Recommend one option, explain why it helps this user, and name its main trade-off. For a simple choice, propose a default and ask whether it fits. Explain the value and scope of any suggested addition before asking whether to include it.
4. **Process the reply before continuing.** Address each answer, correction, annotation and question. Answer requests for clarification first. Acknowledge the actual choice even when it differs from the recommendation. Briefly summarize what changed and how it affects earlier decisions. Keep unresolved points open. Silence or a question alone does not approve a proposal.
5. **Follow the consequences.** Update affected examples and check for contradictions, missing cases and dependencies. Continue the same numbered round for unresolved details, then move to the next topic. Avoid repeating settled questions unless new evidence changes the decision. If the developer requests a recap, reproduce the requested round with the latest corrections.

### Showing behavior before implementation

For UI decisions, include a compact text sketch of the relevant screen, form, menu or dialog. Use the proposed labels, example content and action order. Explain what opens it, what a selection changes and what the user sees after saving or cancelling. Show the mobile layout or an empty, loading, overflow, error or confirmation state when it changes the choice. Keep sketches in the discussion until a working record is authorized.

For example, when deciding how to move several appointments, show the preview the user would see before saving.

```text
Move 2 appointments                                  ×
New start     [10 March] [10:00]
☑ Keep the gaps between appointments

Preview
English       1 March, 12:00  →  10 March, 10:00
Maths         2 March, 14:00  →  11 March, 12:00
                                  [Cancel] [Apply]
```

> **1. Should “Keep the gaps between appointments” be selected by default?**
>
> **A. Keep the gaps.** Maths moves to 11 March at 12:00, still 26 hours after English.
>
> **B. Use the same start for both.** Both lessons move to 10 March at 10:00 and overlap.
>
> I recommend A because it preserves the lesson schedule. Someone moving both lessons to a shared start would need to clear the checkbox.

For changes without a UI, use an example request and response, state transition or before-and-after data when it clarifies the decision.

### Keeping decisions and closing the discussion

Maintain a concise record of accepted decisions, rejected or deferred alternatives, assumptions and outstanding questions. Keep it in the conversation by default. If the developer explicitly asks for a running draft in a file, update only the authorized record after each round. Respect existing file ownership and overwrite instructions. Recording an idea does not authorize writing an implementation plan or starting implementation.

Before asking for final approval, reconcile the whole proposal across rounds. Check the main paths, failure and recovery, implications for existing features and the boundaries of the first release. Resolve remaining material conflicts in a focused round. Then present the consolidated behavior, key examples, scope, exclusions and any assumptions that need acceptance. Ask for explicit approval of the idea as a whole unless already given. Follow the authorized scope of the next stage, including any request to stop after planning.

## 1. Initial description

The input may be an idea draft in any form and at any level of detail. The list below checks completeness rather than requiring separate answers. Extract known answers from the draft, supplement them with verified repository evidence, and only then ask about remaining material gaps. Briefly mark inapplicable points as such.

Create a working description of the idea:

- What problem needs to be solved?
- Who experiences the problem?
- In which scenario does it occur?
- What result is expected?
- Why is the existing behavior insufficient?
- Why is it worthwhile to solve the problem now?

Do not request a separate answer when it already follows from the draft or project evidence. If the wording admits materially different interpretations, describe the alternatives and clarify only the differences that affect behavior, architecture, or scope.

## 2. Investigating the current state

Before designing a solution, investigate the existing system:

- Read the root `AGENTS.md` and every nested `AGENTS.md` applicable to potentially affected areas.
- Find relevant pages under `docs/src/` and determine which ones define the current contract or convention.
- Find the current implementation of the behavior and similar features.
- Find related schemas, types, validators, API endpoints, guards, services, repositories, tables, components, stores, composables, utilities, and tests.
- Check existing UI components, helpers, constants, registries, and extension points to avoid designing a duplicate solution.
- For a new space type or a changed common space capability, review the [space capability decision catalog](../howToAddSpaceType.md#space-capability-catalog). Record applicability, rationale, current-version behavior and verification, including the explicit tutorial decision. Check related registrations and inherited common contracts; do not introduce independent flags where an existing schema or registration is authoritative.
- Determine current dependencies, constraints, and data-flow direction.
- When necessary, reproduce the existing behavior safely and compare code, tests, and documentation.

Record the findings:

- How does the system work now?
- Which parts are already suitable for reuse?
- Where is the source of truth for the affected contract?
- Are code, tests, and documentation inconsistent?
- Which conclusions are facts and which are assumptions?

## 3. User scenarios

Describe the primary scenario from its trigger to an observable result:

- What starts the scenario?
- What preconditions exist?
- What steps does the user or calling system perform?
- Which states does the user see while the operation runs, and how do they know the system accepted the action and is still working? Is a loading indicator, progress indicator, text status, or other feedback needed; where is it shown; and does it block further interaction?
- What constitutes success?
- Which data or state changes after success?
- What happens after refresh, navigation, signing in again, or repeating the request?

Use the following list as directions for discovering additional scenarios, not as an exhaustive catalog. Add scenarios that affect the contract, data, security, or user experience. Do not enumerate every combination: prioritize likely, critical, and expensive-to-fix cases. Define safe default behavior for unknown cases and record the residual risk.

- empty state;
- loading and long-running operations;
- invalid input;
- missing data or access;
- network, server, or external-dependency failure;
- repeated action while an operation is running;
- cancellation or closing the interface;
- partially completed operation;
- stale or concurrently modified data;
- recovery after failure;
- irreversible or dangerous action;
- interaction with adjacent features.

## 4. Developing the idea

After investigating the current state and primary scenarios, identify enhancements that naturally complement the original idea:

- Which related problems appear in the primary or additional scenarios?
- Which capabilities are missing for the feature to feel complete and understandable?
- Which improvements materially increase the idea's value?
- Can the original idea be simplified without losing its purpose?
- Which related changes are beneficial to implement together because they share a contract, data, or user scenario?
- Which proposals form an independent feature and should be considered separately?
- Do any proposals conflict with the product concept, existing contracts, or architecture?
- Is the size and complexity becoming disproportionate to the expected value?

For each meaningful proposal, briefly describe its value, connection to the original problem, effect on scope, and main trade-offs. Then classify it as:

- required — the primary scenario would otherwise be incomplete, unsafe, or contradictory;
- natural — it complements the idea well and provides meaningful value;
- optional — useful, but safely deferrable;
- separate — related to the idea but requiring its own product contract or implementation;
- excessive — adds complexity without sufficient value.

This step does not require adding more functionality. It discovers relevant opportunities before scope is fixed. Decide whether each proposal is included in the next section.

## 5. Task boundaries

Explicitly define:

- What is in scope?
- What is out of scope?
- What is required for the first version?
- What can be deferred without breaking the primary scenario?
- Which adjacent problems were discovered but should be solved separately?
- Which existing scenarios and contracts must remain unchanged?
- Is backward incompatibility allowed, and for which consumers?

When useful, distinguish a minimum version, a complete version, and possible later extensions.

## 6. Product contract

Define the feature rules independently of implementation details:

- Who may use the feature and under which conditions?
- Which actions are allowed and forbidden?
- Which data does the feature accept and return?
- Which data is required in operation input contracts, which may be omitted, and what does omission mean: use a default, preserve the current value, or reject an unsupported field?
- Which properties belong to the stable entity representation, and when must their value be `null`? A property that applies to only some entities of one type must not disappear conditionally.
- Which restrictions are business rules?
- What happens to dependent entities and state?
- Which errors can the user correct?
- Which operations require confirmation?
- Are retry, cancellation, rollback, or partial success possible?
- Must the operation be idempotent?
- Which behavioral properties are immutable invariants?

Express acceptance criteria through observable behavior without unnecessarily coupling them to implementation details.

## 7. Architectural impact

Check only applicable areas, but explicitly record investigated areas that require no changes.

### 7.1. Shared contracts

Check the typical areas below and discover other shared contracts through usages, imports, registries, and tests. The list is an initial search map, not an exhaustive catalog.

- Zod schemas under `shared/schemas/`;
- validators under `shared/validators/`;
- shared types under `shared/types/`;
- constants, defaults, and helpers;
- endpoint path constants;
- enums, tuples, and their synchronization checks;
- maps, registries, and other variant registration points;
- create, update, query, and projection schemas;
- schema refinements and other cross-field invariants;
- response shapes under `shared/apiResponses/`;
- serialization and conversion from internal data to public representations;
- shared error contracts;
- stable object shapes and the absence of key flickering;
- type placement across `app/types/`, `shared/types/`, and `server/types/`;
- entity key order and exact timestamp format;
- test helpers, fixtures, and custom matchers that represent the shared contract;
- frontend and backend consumers of the changed contract;
- generated artifacts and their sources of truth;
- the public surface of affected modules without introducing barrel files.

### 7.2. Backend and API

Check the typical concerns below and discover additional backend/API dependencies through route consumers, shared contracts, service and repository calls, tests, and documentation. The list is not exhaustive.

- Is a new endpoint needed, should an existing one change, or is this an internal change without a new public contract?
- What are the method, route, params, query, body, and response?
- How does the change flow through `api → validators → guards → services → repositories → db`?
- Does production code skip a required layer or create an upward dependency from a lower layer?
- Which authentication, authorization, ownership, and relationship checks are required?
- In what order do validation and guards run, and what information may errors reveal?
- Where does the business logic belong?
- Which services, repositories, guards, validators, adapters, registries, and transaction callbacks must be created or changed?
- Which operations must be atomic, where are transaction boundaries, and how is rollback handled?
- Which HTTP statuses and error shapes are possible?
- Which expected repository or service failures require explicit mapping, including retryable database failures?
- How is a stable response shape maintained?
- Are new or changed response types and consumers required?
- Are idempotency, duplicate prevention, or concurrent-change handling required?
- Are pagination, filtering, sorting, batching, or partial results required?
- Which OpenAPI metadata and examples must change?
- Which parent timestamps must change with the operation?
- Is this an isolated development-only `.dev.ts` endpoint with separate constraints?
- Are validation, guards, error mapping, or business logic duplicated in the handler?
- Which API, service, and exceptional repository-error tests correspond to the behavior?

### 7.3. Database and data lifecycle

When persisted data is affected, check the typical concerns below and discover additional dependencies through Drizzle schemas, relations, queries, migrations, ownership graphs, and tests. The list is not exhaustive.

- Are new tables, columns, indexes, constraints, or relations required?
- Which primary keys, unique constraints, defaults, nullable rules, and database invariants are required?
- Do column names, types, and key order follow project entity rules?
- Is existing data compatible with the new model?
- Are a migration, backfill, or temporary compatibility between formats required?
- How will the migration be generated, reviewed, and applied without manually editing generated artifacts?
- Which parent-deletion behavior must each foreign key explicitly choose?
- Is there an unbroken cascade path for records without an independent lifecycle?
- What happens when a space, user, or parent entity is deleted?
- Which relations require `RESTRICT`, `NO ACTION`, `SET NULL`, or explicit transaction logic instead of cascade?
- How do ordering links, cross-references, and shared entities behave during deletion or movement?
- Which ownership and relationship invariants must be validated before writing and enforced by the database?
- Are new query patterns or indexes needed for expected retrieval, sorting, or filtering?
- Could the change introduce N+1 queries, long transactions, locks, or concurrency anomalies?
- Do timestamps use the shared type, millisecond precision, UTC, and one timestamp per operation?
- Can the change be rolled back safely?
- Are atomicity and timestamp propagation preserved?
- Which space-deletion, account-deletion, migration, and API tests must prove the full lifecycle while preserving other users' data?

### 7.4. Frontend

Check the typical concerns below and discover additional frontend dependencies through routes, component usages, stores, composables, UI contracts, browser behavior, and tests. The list is not exhaustive.

- Where is the responsibility boundary between page, feature component, UI component, store, composable, and utility?
- Where should state live, and what is its lifecycle?
- Must session-owned state be reset on logout or session termination?
- Is there a risk of state leaking between SSR requests or hydration mismatches?
- Must initial state be loaded during SSR to prevent post-hydration flicker?
- Which existing UI components and design tokens should be reused?
- Is a new shared UI component justified, or does the behavior belong to the feature component?
- Which props, models, emits, slots, exposed methods, or provide/inject contracts change?
- How are requests made through `safeFetch`, and how are both result branches handled?
- Who owns the request, state update, user feedback, and error recovery?
- Does loading belong to one control or an entire region?
- How are repeated requests and navigation prevented?
- Are optimistic updates, rollback, debounce, autosave, or background refresh required?
- How is authoritative state refreshed after mutation?
- Which empty, loading, success, validation, permission, not-found, and error states are shown?
- How are session-ending `401`, other request errors, and retries handled?
- Which routes, navigation flows, route params, and authenticated or anonymous states are affected?
- How do form validation, field-error association, and preservation of entered values work?
- How does the feature behave on mobile, tablet, and desktop and in light and dark color schemes?
- Which layout constraints, Teleport layers, stacking contexts, or fullscreen states apply?
- How are reduced motion and the user's animation setting respected?
- How are semantic markup, accessible names, keyboard interaction, and focus management provided?
- How are dynamic states announced, and where does focus move after adding, deleting, opening, or closing UI?
- Are browser APIs required, and is their integration SSR-safe and testable?
- Is a stable, privacy-safe `data-action-log` needed for a key action?
- Which component README, Nuxt tests, standalone unit tests, and Playwright scenarios must change with public or user-visible behavior?

### 7.5. Localization

Check the typical concerns below and discover additional localization dependencies through `nuxt.config.ts`, global messages, component-local messages, space-type registrations, usages, and tests. The list is not exhaustive.

- Is a string global or owned by a component or space type?
- Which locales are listed in `i18n.locales`?
- Where should each message set live?
- Does every supported locale have a translation?
- Are new or changed space type names or other centrally registered translations required?
- Are pluralization, interpolation, numbers, dates, time, and sentence-part order correct for every locale?
- Is a sentence assembled from fragments that cannot be reordered naturally?
- Do messages provide enough context for accurate translation and avoid unnecessary duplicate keys?
- Are meaning, tone, accessible names, and error guidance preserved in every locale?
- Is localized or user-provided text used as a technical identifier?
- Which locale-completeness tests or registries must be updated?

### 7.6. Security, privacy, and observability

Check the typical concerns below and discover other trust boundaries, sensitive-data flows, and diagnostic consumers through endpoints, guards, schemas, logs, action logging, error handling, and tests. The list is not exhaustive.

- Can the feature reveal the existence or content of another user's entity?
- Is access enforced on the server rather than merely hidden in the UI?
- Are ownership and parent-child relationships checked for every nested entity and modified resource?
- Is all data from users, routes, queries, external systems, or previously stored untrusted sources validated?
- Can the change expand privileges, bypass a business invariant, or act on behalf of another user?
- Which data is sensitive, and should it be returned, stored, or forwarded at all?
- Can user input enter logs, action-log targets, or other diagnostic context?
- Which actions and errors must be observable for diagnosis?
- Do telemetry and error reports contain IDs, credentials, input values, or other user content?
- Can error messages, status differences, or timing expose internal details or protected data existence?
- Are new abuse scenarios, excessively expensive requests, or unbounded operations introduced?
- Are size, count, frequency, or duration limits required?
- Are new secrets, environment variables, external credentials, rotation, or secure-storage requirements introduced?
- Which events deserve logs or action logging, and how are stable semantic targets kept free of user data?
- Can diagnostics distinguish validation failure, access denial, expected infrastructure failure, and internal error?
- Which negative tests prove access denial, absence of leaks, and safe handling of untrusted input?

### 7.7. Performance and reliability

Check the typical concerns below and discover other bottlenecks and failure modes through data flow, query plans, request patterns, rendering, external dependencies, retries, and tests. The list is not exhaustive.

- Does the number of requests, response size, or database query cost change?
- Are indexes, pagination, batching, debounce, or caching required?
- Are there N+1 queries, repeated loading of identical data, or excessive frontend reactivity or rendering?
- How does the change affect initial load, SSR, hydration, the client bundle, and transferred data size?
- What are the expected and maximum data volumes, operation frequency, and concurrent users or requests?
- Are race conditions, deadlocks, or lost updates possible?
- What happens when the same operation is retried, and which errors are genuinely retryable?
- Are timeout, cancellation, cleanup, or background-operation lifetime limits required?
- Is there an external dependency or single point of failure?
- How does the feature behave during partial system unavailability?
- What happens after a process restart, interrupted transaction, navigation, or page close?
- Can the system restore a consistent state after partial failure without manual data repair?
- Are fallback, graceful degradation, or safe retry required?
- Which metrics, logs, or user-visible signals reveal slowdown or failure?
- Which performance-sensitive or failure-recovery scenarios require separate verification, and in which environment can they be reproduced reliably?

## 8. Reuse and extensibility

Determine:

- Which existing solution can be reused without changing its responsibility?
- What is genuinely a shared contract and what belongs only to the new feature?
- Does logic repeat enough to justify a shared abstraction?
- Is a new registry or extension point required?
- Which future extensions are already confirmed by requirements?
- Which extensions remain hypothetical?
- Would generalization make the public API more complex than the feature itself?
- Which decisions will be difficult to change after release?

Plan for confirmed extensibility, but do not create abstractions solely for a possible future.

## 9. Alternatives and viability

Consider applicable options:

- make no system change;
- change the process or documentation without adding functionality;
- minimally extend existing behavior;
- create a separate feature;
- change a shared contract;
- implement a temporary solution;
- implement a complete long-term solution.

Compare the options by:

- user value;
- fit to the original problem;
- implementation and maintenance complexity;
- impact on architecture and public contracts;
- reuse of existing code;
- risks to data, security, and UX;
- backward compatibility;
- testability;
- cost of later change.

Record the selected option and why meaningful alternatives were rejected.

## 10. Risks and blockers

For every risk, record its cause, likelihood, consequences, and mitigation. Distinguish categories:

- product — ambiguous, conflicting, or overly complex behavior;
- architecture — layer-boundary violations, import cycles, or incorrect module responsibility;
- data — loss, corruption, orphan records, or incompatible migration;
- concurrency and transactions;
- security and privacy;
- performance and reliability;
- UX and accessibility;
- localization;
- testability;
- documentation and maintenance;
- dependencies on unfinished work or external systems.

Record blockers separately. For each blocker, state which decision, data, or prerequisite work is required to continue.

## 11. Preliminary testing strategy

Before detailed planning, determine the appropriate verification level:

- unit — schemas, validators, services, pure logic, utilities, stores, and composables without rendering;
- Nuxt — components, pages, Nuxt integration, events, loading, keyboard interaction, and focus;
- API — endpoint contracts, validation, authentication, ownership, errors, timestamps, and transaction effects;
- Playwright — complete user scenarios, browser navigation, real layout, responsive behavior, and visual behavior;
- deletion tests — space-owned or user-owned data and preservation of other users' data.

Identify critical user scenarios separately: scenarios whose failure blocks the feature's primary value, loses or corrupts data, violates security or access rights, breaks a key user path, affects an irreversible action, or leaves the system unrecoverable.

For each critical scenario, choose the minimum sufficient set of verification levels. Test critical end-to-end scenarios that depend on UI, navigation, and backend integration through Playwright. Verify critical data, security, and API invariants additionally or primarily at the most reliable lower level. Playwright must not be the only evidence for internal state that API, database assertions, Nuxt, or unit tests can verify more reliably.

Check:

- Which existing tests already describe the affected contract?
- Which tests must change?
- Which new observable behaviors require new tests?
- Which user scenarios are critical, and what damage would their failure cause?
- Which critical scenarios require full Playwright coverage?
- Which invariants inside a critical scenario are more reliably verified through API, Nuxt, or unit tests?
- Does Playwright confirm only a successful UI while leaving important data state or access rules unverified?
- Is a regression test required for a defect?
- Is any behavior impossible to verify reliably in the selected environment?

Do not enumerate every low-level test case before the contract is approved, but record the primary acceptance scenarios and required verification levels.

## 12. Documentation and tooling impact

Check whether the following require updates:

- applicable `AGENTS.md` files when a convention or area responsibility changes;
- existing `docs/src/` pages when documented behavior, architecture, or a public contract changes;
- entity, frontend, or developer-guide pages when a durable concept is introduced;
- a UI component's `readme.md` when its public API or user-visible behavior changes;
- `docs/src/projectStructure/_.md` and root `AGENTS.md` when top-level structure or directory responsibility changes;
- `.env.example` when environment variables are added, renamed, or removed;
- generators and generated artifacts when a source of truth produces derived files;
- documentation navigation when pages are added.

If documentation does not need to change, record that with a brief reason. Do not document incidental implementation details that are not durable guidance or contracts.

## 13. Affected-area map

Group investigated areas and files into the following categories.

### Definitely affected

For each area, state:

- current responsibility;
- required change;
- dependent consumers;
- related tests;
- related documentation;
- applicable `AGENTS.md`.

### Possibly affected

State which open decision determines whether the area changes.

### Investigated, no change required

Briefly record why, so the area is not reinvestigated without new evidence.

Explicitly state when a file must be added, deleted, moved, or renamed. Do not include a file merely because it is adjacent to an affected area.

### Preliminary file structure

From the confirmed architecture, create a preliminary tree of new and materially changed files. For every file, state:

- whether it will be created, changed, moved, or deleted;
- its responsibility and purpose;
- its expected content or public contract;
- why it is needed and which part of the idea it implements;
- which files or layers it depends on and which depend on it;
- corresponding tests and documentation.

The structure should help verify completeness and separation of responsibilities before a step-by-step plan is written. It remains preliminary: do not invent files without confirmed need or fix internal details that still depend on open decisions.

## 14. Decisions and open questions

Maintain separate lists.

### Established facts

Confirmed behavior and constraints of the existing system, with repository sources.

### Accepted decisions

User or team decisions and the reasons for them.

### Recommendations

Unapproved proposals with their rationale and trade-offs.

### Assumptions

Temporary assumptions used to continue the investigation. Confirm every material assumption or turn it into an open question before planning.

### Open questions

Questions that affect behavior, architecture, scope, timing, or risk. Where possible, include a recommended default and the consequences of each option.

### Deferred decisions

Questions intentionally outside the current task or safe to resolve during planning or implementation.

## 15. Final idea document

The result of this stage should contain:

1. A concise idea summary.
2. The problem, users, and value.
3. Current behavior.
4. Desired behavior.
5. Primary and failure user scenarios.
6. Proposed enhancements and their evaluation.
7. Scope, non-goals, and preserved existing contracts.
8. Product rules and acceptance criteria.
9. Architectural impact.
10. Reuse and extensibility.
11. Considered alternatives and the selected approach.
12. Risks, mitigations, and blockers.
13. Preliminary testing strategy.
14. Documentation and tooling impact.
15. A map of affected areas and files.
16. A preliminary file structure with purposes and expected contents.
17. Accepted decisions, assumptions, and open questions.
18. A conclusion about readiness for planning.

Adapt the form to the task size. Briefly mark inapplicable sections instead of filling them artificially.

## 16. Readiness criteria for planning

The idea is ready to move to `plan.md` when:

- the problem, user, and expected value are clear;
- current and desired behavior have been investigated and described;
- relevant enhancements have been proposed, evaluated, and assigned to the current task, future tasks, or rejected options;
- scope, non-goals, and compatibility are defined;
- primary scenarios and failure behavior do not contradict one another;
- acceptance criteria are verifiable;
- an approach is selected and meaningful alternatives were considered;
- affected layers, contracts, data, tests, and documentation are known with sufficient confidence;
- a preliminary file structure exists and every new or materially changed file has a clear responsibility;
- risks and blockers are known;
- no open question can materially change the contract or architecture;
- material assumptions are confirmed or explicitly accepted by the decision owner;
- the next stage can produce a sequential plan without redesigning the idea.

If these criteria are not met, the stage result must explicitly state what is missing and who or what can provide it.
