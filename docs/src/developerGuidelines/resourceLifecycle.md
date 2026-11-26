# Resource lifecycle

Every resource that can outlive its immediate operation has an owner, a lifetime and a release path. This applies to browser components and stores, SSR requests and server processes. Garbage collection can reclaim unreachable objects; it cannot release an obsolete object that remains reachable through a subscription, cache, callback or framework tree.

[[toc]]

## Ownership and release

Choose the narrowest correct owner before creating a resource:

| Owner                              | Typical resources                                              | Release boundary                            |
| ---------------------------------- | -------------------------------------------------------------- | ------------------------------------------- |
| Component or composable invocation | Global event listeners, observers, local media and timers      | Unmount or scope disposal                   |
| Operation                          | AbortController, temporary blob URL, decoder, pending callback | Success, failure or cancellation            |
| Authenticated session              | Upload tasks, previews, private application state              | Session reset or account change             |
| Server request                     | Request data, temporary buffers, transaction work              | Request completion, failure or cancellation |
| Application process                | Database pool, cleanup scheduler, bounded shared cache         | Explicit eviction and process shutdown      |

Release must work when an operation fails, never finishes, or is cancelled. Make repeated cleanup safe. Use `finally` for operation-owned resources and `onScopeDispose` or the appropriate lifecycle hook for scope-owned resources. Prefer the existing VueUse composables when they provide scope cleanup. A component that is merely hidden may still be mounted; closing and disposal are different boundaries.

Vue stops watchers created synchronously in component setup when the component is unmounted. A watcher created later in a timer or unrelated async callback needs explicit ownership and stopping. Detached effect scopes and subscriptions also need explicit disposal; do not add redundant manual cleanup to ordinary setup watchers. See [Vue watcher disposal](https://vuejs.org/guide/essentials/watchers.html#stopping-a-watcher).

Do not retain DOM elements, component instances or callbacks capturing them in longer-lived stores or caches without an explicit release contract. Local event handlers on otherwise unreachable DOM elements do not require blanket manual removal; focus on references crossing lifetime boundaries, especially `window`, `document` and shared event sources.

## Asynchronous work and session state

Cancel work when its owner no longer needs the result. Cancellation alone is insufficient when a dependency can complete late: check the operation or session generation before publishing its result, and release any obsolete resource it produced. A late callback must not recreate cleared state or expose the previous account's data.

Shared asynchronous work needs independently releasable consumers: cancelling one caller settles its promise and removes callbacks capturing its component immediately. Cancel the shared operation when its last consumer leaves, and reject abandoned results using operation identity as well as session generation. A network deadline complements owner cancellation; verify the installed request library actually combines that deadline with a supplied abort signal.

The application request owner aborts its generation before logout/session termination sends the session DELETE, keeps new requests blocked until navigation finishes, and then opens a fresh generation. Preserve caller cancellation and request deadlines; cancellation must settle waiters promptly and suppress error feedback. The session DELETE alone bypasses this boundary. Native fetch interception is client-only and scoped to the application; disposal restores the previous transport.

Session-owned stores expose reset and are registered in `app/utils/user/resetSessionState.ts`. Logout, account changes and centralized session termination must release active transports, subscriptions and preview URLs as well as visible state. Durable upload recovery is account-owned: resetting in-memory session state does not mean deleting recoverable originals for the same account. See [frontend state](./frontend/state.md) and [files](../entities/files.md).

On the server, keep request/user data out of ordinary module-level mutable state. Process-owned infrastructure may be shared intentionally, but request resources must be returned or released on every outcome. Pool sizes, worker concurrency and cache retention must be bounded. A process-owned timer must not overlap its previous pass accidentally and must stop on shutdown.

## Caches and media

Every long-lived cache defines its capacity, eviction condition and reset boundary. Keep legitimate history and recovery state distinguishable from disposable working data. Do not use unbounded arrays, Maps or Sets as implicit archives.

Pair temporary object URLs with `URL.revokeObjectURL` when they are no longer used. Release media callbacks, pending timers and decoding resources on completion, error and cancellation. Eviction and session reset must also revoke cached preview URLs. Do not revoke a URL while a live consumer still owns it. Existing preview tests cover decoding cleanup, stale results, eviction and reset; extend those contracts rather than duplicating them.

## Verification and review

When code creates or changes a resource lifetime, add a focused test for release at its actual boundary, including relevant error, cancellation and late-result paths. Component tests cover repeated mount/open/close/unmount and removal of owned global listeners. Store and utility tests cover cancellation, eviction and reset. Do not try to prove garbage collection through happy-dom or mocks.

Run the [production memory suite](../testing/memory.md) when changing routing/page transitions, media previews, upload/session ownership, or Nuxt/Vue versions. It repeats balanced actions in one browser document after warmup and compares post-GC checkpoints. Functional tests that create a fresh page for each scenario cannot detect accumulation across a long-lived document.

Review asks: who owns each resource, when is it released, what happens if it fails or completes late, are retained collections bounded, and which test verifies that boundary? Stable measurements in the covered scenarios are bounded regression evidence, not proof that every application path is leak-free. Increasing memory alone is not enough to diagnose a leak: account for warmup, intentional caches and changing fixture data, then inspect retained references when growth persists.
