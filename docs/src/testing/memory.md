# Production memory tests

The separate `test:memory` suite checks retained application resources in production. It uses the installed Node, PostgreSQL tools and Playwright Chromium; it adds no dependencies and does not use a running development or test application.

```sh
npm run test:memory
```

Run one scenario or select a domain with native Playwright arguments:

```sh
npm run test:memory -- navigation.test.ts
npm run test:memory -- --grep=@files
```

## Isolation and execution

`tests/memory/run.ts` creates a temporary directory, PostgreSQL cluster and `better_memory` database, applies committed migrations, runs the project generators, and builds Nuxt into that directory. App, database and test-only probe use automatically selected loopback ports. File storage and reports are also isolated there. The runner supplies its own non-secret test configuration; it never rewrites local `.env` files or uses the project-local `.postgres` cluster. PostgreSQL executables must be available through `pg_config --bindir`; the installed Playwright Chromium must be available.

The suite uses one desktop Chromium worker with light theme and animations enabled. Each scenario retains one document across all measured cycles. Node is started with `--expose-gc` and a test-only preload, `tests/memory/probe.ts`, which exposes memory counters on a separate loopback port. The probe is not an application endpoint and is never included in production builds or ordinary server starts.

The runner stops its own browser/application processes and PostgreSQL on success, test failure and interruption, and preserves the temporary directory for diagnosis. On Linux it also stops owned workloads if `MemAvailable` falls below 2 GiB. A guard stop is a failed check, not a passing memory result. Run heavy builds and suites sequentially to avoid another system-wide OOM. Keep the default one worker.

## Scenarios

| File under `tests/memory/scenarios/` | Workload and contract                                                                                                                                                                                                                                                                                                                                                                |
| ------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `navigation.test.ts`                 | Notes home, account/application/notification settings, profile with its calendar and nested fixed month menu open, and home again, with the real page transition enabled. Old page trees and listeners must not accumulate.                                                                                                                                                          |
| `previews.test.ts`                   | Repeated image/video original viewers using the same two published files. Closed viewers release working resources; the bounded thumbnail cache retains exactly the live preview URLs.                                                                                                                                                                                               |
| `stalledPreviews.test.ts`            | Repeated Notes/profile navigation while the same thumbnail response is withheld. Leaving must abort the request before the test releases interception; old cards/pages and listeners must not accumulate.                                                                                                                                                                            |
| `cancellation.test.ts`               | Repeated selection/cancellation in one session with fingerprint requests unavailable. Source resources plateau and cancelled IDs leave live Sets after recovery has finished.                                                                                                                                                                                                        |
| `session.test.ts`                    | Repeated login/logout with a fixed published image and one recoverable upload record. Each logout cancels held API/auth-session GETs while session DELETE is withheld and rejects new work until DELETE completes. Logout removes private UI, the in-memory queue and object URLs; same-account login may restore its durable recovery record. Fixture data does not grow per cycle. |
| `server.test.ts`                     | Identical authenticated SSR/API batches against fixed data, checking the server heap and external buffers after collection.                                                                                                                                                                                                                                                          |
| `errorReports.test.ts`               | Diagnostic URL selection survives navigation, reload, language and auth changes. Repeated same-document enable/disable cycles close report panels, retain the draft, prevent disabled logging and keep DOM/listener growth bounded.                                                                                                                                                  |
| `recordings.test.ts`                 | Repeated microphone capture, pause and confirmed discard, followed by camera photo/video capture and preview discard. Every cycle must release all acquired tracks, preview object URLs and recording rows without retaining page trees or listeners.                                                                                                                                |

Native tags follow the existing [domain catalog](./_.md#selecting-a-domain). Preparation uses existing domain helpers; no dev-only database reset endpoint is required. Ordinary API/Playwright fixtures, snapshots and global setup remain separate.

## Measurements and failure interpretation

Each scenario warms up with ten complete cycles, records a baseline, then runs two batches of twenty cycles and records a post-GC checkpoint after each. Server cycles each contain twenty-five requests. Measurements must return to the same logical UI/data state. A changed document time origin fails the browser check because reloading would hide retained state.

Browser checkpoints include JavaScript heap, DOM nodes, event listeners, document count and backing storage. The Blink embedder-heap counter is retained separately for diagnosis because browser-internal allocator usage is not equivalent to JavaScript backing storage. Server checkpoints include heap and external buffers. Browser checkpoints first wait for network quiescence and finite visual transitions, then clear diagnostic console entries and collect garbage. A frame boundary and final collection allow deferred DOM/listener cleanup to finish before counters are recorded; the same fixed sequence applies to every checkpoint. This diagnostic wait prevents bounded in-flight requests from being mistaken for permanently retained outgoing components. Object URL instrumentation records only URL strings, never Blob objects; it verifies release without itself retaining source bytes. Cancellation checks also query live Sets through CDP using only cancelled ID strings, release diagnostic object groups after each checkpoint, and never depend on minified closure names. Native File/DataTransfer events avoid automation-retained input handles in repeated file selection. A stalled preview must cancel within five seconds of navigation, independently of its ten-second network deadline. The suite does not measure all browser/GPU/OS native allocations or prove the absence of leaks in unexercised features.

`helpers/assessGrowth.ts` compares the largest checkpoint increase with explicit budgets: heap growth of 2 MiB or 5% of the warmed baseline, whichever is larger; 32 DOM nodes; 8 listeners; no extra documents; and 2 MiB of external/backing storage growth. These are regression budgets, not production memory limits. Changes to budgets require repeated stable measurements, an explanation of bounded engine/cache growth, and evidence that the known leaking navigation still fails. Never raise a threshold merely to make a growing workload pass.

Every completed measurement check attaches its samples, budgets and violations to the Playwright result. The runner prints the temporary artifact directory; it contains build/server/PostgreSQL logs, `playwright.json`, screenshots on failure and `result.json`. For persistent growth, reproduce a minimal cycle and compare heap snapshots/retaining paths as described in [Chrome's memory guide](https://developer.chrome.com/docs/devtools/memory-problems). Heap snapshots are collected deliberately during investigation rather than automatically on every run because they can be expensive.

## Complementary tests

Nuxt component tests for Dialog and Dropdown verify repeated open/close/unmount and removal of their global handlers. Existing unit tests cover independently cancellable shared previews, queued/late preview results, network deadlines, URL eviction/reset, media decoder cleanup, upload cancellation/restoration races, masonry observers and theme-sync subscriptions. NoteItemFile component tests verify lease release offscreen/on unmount and rejection of abandoned results. Recording tests additionally cover late microphone/camera acquisition, AudioWorklet shutdown and flush timeouts, stable video encoder outputs across pause, removal of AudioWorklet error handlers, local recovery checkpoints and locks, clipboard cancellation, and account/session disposal. Keep those focused tests: a browser heap budget cannot identify every missing release or replace behavioral assertions.

Follow the [resource lifecycle rules](../developerGuidelines/resourceLifecycle.md). Run this suite after relevant lifetime changes and Nuxt/Vue updates, alongside focused functional tests. A full ordinary test run and this bounded memory suite answer different questions.

The media-preview cycle also opens the photo editor, selects Brush, opens/confirms UiColorPicker and closes the unchanged editor before returning to image/video viewing. It retains the same published files and preview-cache size across checkpoints, exercising bitmap/canvas disposal and dialog/dropdown/keyboard subscriptions without growing document history. Native capture duration checks select the timer status rather than the loading container's separate status region.
