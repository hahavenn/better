# Frontend requests and loading

Frontend requests return explicit result objects instead of throwing for HTTP failures. Components and stores handle both branches and present loading at the smallest UI boundary that accurately represents the operation.

[[toc]]

## `safeFetch`

Ordinary frontend API requests use [`safeFetch`](https://github.com/hahavenn/better/blob/main/app/utils/fetch/safeFetch.ts), not `$fetch` directly. It returns:

```ts
{ ok: true, data }
{ ok: false, error: { cancelled, code, message } }
```

`cancelled` is always present on failures: `true` for caller/session cancellation and `false` for HTTP, network and deadline errors. Cancellation uses `code: 0` and `message: null`; callers release loading state without showing error feedback or retrying. `code` is the numeric HTTP status or `0` when unavailable, and `message` may be `null`. The wrapper retries `503 Service Unavailable` responses up to three times. Callers inspect `result.ok`; HTTP errors are not handled with `try`/`catch`.

[`useSafeFetch`](https://github.com/hahavenn/better/blob/main/app/composables/useSafeFetch.ts) adds localized error toasts while preserving the same result contract. Its `onError` option selects the reaction, including silent or warning behavior for background refreshes.

When a request starts while the client is authenticated and returns `401`, `useSafeFetch` requests centralized session termination instead of showing the ordinary request error. The client clears session-dependent state, navigates to the localized authentication page, and shows one session-ended toast. Concurrent `401` responses are deduplicated. Incorrect current-password responses use `403`, so field errors do not accidentally trigger logout.

## Session request cancellation

Beginning logout aborts current application requests in this tab before the session DELETE starts. New requests and retries remain blocked through cleanup and navigation; only same-origin `DELETE /api/_auth/session` bypasses this boundary. The client native-fetch plugin also covers auth-library session refreshes. Session-owned upload preparation, tus transfers, recovery copying and preview work stop immediately. Upload tasks retain their originals and pause until successful logout clears them; a failed logout preserves session data, reopens requests and leaves interrupted uploads paused for explicit resumption.

Centralized `401` termination uses the same boundary. Its local authentication/state cleanup and authorization redirect still finish if session DELETE fails. After navigation, fresh anonymous/login requests are allowed. Request generations never become live again: late success, rollback or cleanup from the previous session cannot overwrite new session state. Settings actions additionally guard their own generation when resetting optimistic state.

`useSafeFetch` composes the session signal with a caller's signal. `safeFetch` preserves deadlines when a signal is supplied, settles cancellation immediately and discards late transport results. Cancelled failures produce neither shared toasts nor component-owned error messages. Preserve these checks in custom error handlers. Native browser media/download requests are outside JavaScript fetch ownership; already completed server mutations are not rolled back by aborting client transport. SSR request ownership is isolated per application instance; the native transport replacement is client-only and restored on disposal.

## Local action loading

When an action remains visible while its request runs, the initiating `UiButton` or form control exposes its loading state. The control becomes disabled, shows its spinner or wait treatment, sets `aria-busy` where applicable, and its handler rejects repeated starts.

Keep the same loading flag active through a successful navigation. The component is about to unmount, so clearing it first can briefly re-enable the control and allow a duplicate action.

## Repeatable page navigation

Use [`useNavigation`](https://github.com/hahavenn/better/blob/main/app/composables/useNavigation.ts) for reusable menus that stay mounted across child-route or hash transitions. Create it in a persistent parent above any dropdown content. Its invocation-local `isNavigating` state blocks repeats, and `navigate(to, options?)` compares the resolved full address including query/hash before calling Nuxt `navigateTo`. Busy state clears in `finally` after success, abort or failure, so the same menu remains usable after a child-route transition or error. This differs from a submit action that leaves its owning page, whose busy flag stays set until unmounting.

Pass `options.onSelect` to close the dropdown even when the selected destination is already current. Put feature logging in `options.beforeNavigate`, which receives the resolved destination only after pending/no-op guards and before the transition. Repeated selections while pending invoke neither hook. The UI primitives [UiNavigation and UiNavigationItem](https://github.com/hahavenn/better/blob/main/app/components/ui/Navigation/readme.md) forward accepted internal destinations, preserve native modified/new-tab links and keyboard operation, and accept parent-owned pending state; they do not execute feature logging or own the router transition.

## Region loading

Use [`useContainerLoading`](https://github.com/hahavenn/better/blob/main/app/composables/useContainerLoading.ts) when an operation updates a whole space area, list, or panel. It controls the nearest `UiContainer` and safely becomes a no-op outside one.

`track(operation)` shows the container loading outline and blocks interaction by default. Pass `{ blocking: false }` for background refreshes that should keep content interactive. Operations are counted, so overlapping work keeps the indicator active until the last operation releases it.

Do not combine a region operation with unrelated local loading state. A local submit control may still need its own spinner when it communicates a narrower action inside the region.

## Error reporting

Stores normally use `useSafeFetch` so request errors receive a consistent localized toast. Components may override the reaction when context changes its severity: an initial load can be an error, while a refresh after an already successful mutation can be a warning or silent.

Success notifications and recovery behavior remain feature decisions. A failed optimistic-looking control must restore the stored value or refetch authoritative data so the UI does not claim an update succeeded.

## File transport exception

Resumable Notes file bodies use the dedicated `tus-js-client` transport in the upload store. Its progress, pause/resume and offset protocol require owning the transport; do not wrap PATCH bodies with `safeFetch` or retry them independently of tus. JSON reservation, identity, finalization and cancellation requests still use `useSafeFetch`. The tus response bridge sends `401` through the existing centralized session lifecycle and clears/aborts session-owned work on reset. Native media elements and browser download links use protected original URLs. See [Files in Notes](../../entities/spaces/notes/files.md).
