# Files and resumable uploads

The common file subsystem owns authenticated transfer, original metadata, content verification, resumable offsets and disk reconciliation. Core operations depend on generic consumer contracts; composition modules register feature-owned implementations. Feature destinations and attachment rules belong to those consumers.

[[toc]]

## Data ownership

`files` stores published original metadata, its content fingerprint and owner. Original bytes live in the private `BETTER_FILES_DIRECTORY`, not in PostgreSQL or the public web root. The server never generates thumbnails.

`fileUploads` stores generic reservations: metadata, owner, fingerprint, last activity and nullable `fileId`. Publishing records a stable `fileId`, making repeated completion idempotent. The nullable internal `consumer` key selects registered lifecycle capabilities; clients cannot set it through the generic reservation API. This table has no foreign keys to feature destinations.

Consumer-free reservations can be uploaded and published without creating a space or feature entity. Their originals remain owned standalone files until account deletion. Consumer-managed originals follow their consumer's reference lifecycle; copied feature references can retain an original after its first attachment disappears.

## API

| Operation                       | Route                              | Result                                                                       |
| ------------------------------- | ---------------------------------- | ---------------------------------------------------------------------------- |
| List unfinished owned resources | `GET /api/uploads`                 | Generic metadata, nullable `fileId`, fingerprint and accepted offset         |
| Reserve independent originals   | `POST /api/uploads`                | `{ files: [{ id, mime, name, size }] }` → generic upload DTOs                |
| Bind or verify source identity  | `PUT /api/uploads/:id/fingerprint` | `204`, or `409` for a different source                                       |
| Read accepted offset            | `HEAD /api/uploads/:id/data`       | tus headers                                                                  |
| Stream the next bytes           | `PATCH /api/uploads/:id/data`      | tus `204` and accepted offset                                                |
| Read capabilities               | `OPTIONS /api/uploads/:id/data`    | tus headers                                                                  |
| Verify and publish              | `POST /api/uploads/:id/finish`     | Stable `{ fileId }`; registered attachment work runs in the same transaction |
| Cancel unfinished transfer      | `DELETE /api/uploads/:id`          | `204`; published originals are retained                                      |
| Read or download an original    | `GET` / `HEAD /api/files/:id`      | Protected stream with ranges and ETag; `download=1` forces attachment        |

Public generic DTOs never contain consumer-specific destination IDs. Consumer features provide their own reservation, recovery and attachment-result endpoints. All transport and original requests check authentication and ownership; managed resources additionally check the registered consumer's live references.

File and upload URL builders live in `FILE_ENDPOINTS` in `shared/constants/files.ts` and derive their API prefix from `shared/constants/endpoints.ts`. The tus server uses the same shared upload collection path as its clients, so transport configuration does not duplicate the prefix or route string. Consumer-specific route builders belong to their owning features.

File and upload resource identifiers share the UUID v4 schema in `shared/schemas/files/_id.ts`, reused by metadata and file-relation contracts. `shared/validators/files/index.ts` exposes `FilesValidator.id`, `fingerprint` and `toCreateUploads`; private `__*.ts` methods return the common `ValidatorResult` with validated `data` or a string `error`. `ensureFileId` extracts the parameter and maps failures to HTTP 404 without declaring schemas in the server guard. Generic file validators do not inspect feature destinations; destination validation belongs to each consumer.

## Consumer integration

`server/types/files.ts` defines `FileConsumerAdapter`. The composition folder `server/services/files/__consumers/` contains the registry and consumer wiring modules: `_.ts` registers adapters by their internal consumer keys in a readonly Map, and `<consumer>.ts` modules assemble feature-owned operations into adapters. Only these composition modules import concrete feature implementations, solely to wire their capabilities. Common operations read capabilities directly from the map; destination and attachment logic remains in the feature. The cleanup plugin only schedules work and handles its result.

`server/services/files/index.ts` assembles `FilesService` from individual `__<operation>.ts` modules. Methods and nontrivial helpers declare their input/result contracts in multiline JSDoc. Service methods return `data` or a business `error`; they never create HTTP responses. Endpoints map `NOT_FOUND`, `CONFLICT`, `EXPIRED`, `RETRY` and unexpected failures to HTTP 404, 409, 410, 503 and 500 respectively, preserving successful response bodies. Background cleanup checks the same result contract without inventing an HTTP response.

A consumer reserves uploads through `FilesService.create` with its server-owned key and a `runCreateTransaction` callback. The callback creates the feature binding inside the generic reservation transaction. The registered `runFinishTransaction` creates the attachment in the same transaction as original publication. Repositories accept these transaction callbacks from services and never import higher layers.

An adapter supplies batched upload access checks, original reference access, transaction-scoped live-reference lookups for cleanup, and attachment publication. Access methods return repository data/errors to the service. Reference/publication callbacks propagate errors inside their owning transaction for rollback. A new consumer must implement these capabilities and explicit database deletion rules, assemble its adapter in `__consumers/<consumer>.ts`, then register it in `__consumers/_.ts`. Missing registrations deny managed access and prevent reference-based collection; the generic seven-day unfinished-upload expiry still applies.

Concrete consumer implementations are documented in their feature areas. See [Files in Notes: server integration](./spaces/notes/files.md#server-integration).

The generic file repository lives under `server/repositories/files/`: `index.ts` assembles its object from individual `__<operation>.ts` modules. Each standalone operation declares its `RepositoryResult`, calls `withDbRetry` inside its own `try/catch`, preserves custom errors, maps retryable PostgreSQL failures to `RETRY`, and logs unexpected database codes or errors before returning `FATAL`. There is no repository execution wrapper. Consumer transaction callbacks propagate errors to their owning transaction so publication can roll back atomically. Operations create their not-found errors at the failing condition; the cleanup-only reference helper stays with its collection operation.

## Browser upload consumers

`app/stores/uploads/index.ts` owns the session-local transfer queue, source files, fingerprints, tus clients, progress, pause/resume/cancellation and concurrency. Optional account-scoped browser copies recover source files after a later visit. `app/types/uploads.ts` defines the common task and `UploadConsumerAdapter` contracts. Tasks contain generic `FileUpload` metadata and a target with a consumer key, opaque batching key and unknown feature-owned context. The queue never reads concrete entity identifiers or calls feature endpoints. Offline reservations are grouped by both consumer and target key, so independent consumers cannot merge batches accidentally.

The store assigns each new or restored task a session-local `gradientType` from the shared loading palette pairs, excluding the preceding task's pair. That presentation field is not part of the server upload contract. Shared and feature views render byte progress through `ProgressBar` with `segmented` disabled and the task's explicit gradient. Colors survive progress updates, pause/resume and view remounts; session reset clears both tasks and the previous-variant state. Reload recovery chooses new colors rather than persisting presentation metadata.

Upload views enable ProgressBar's `animated` prop during transfer and for the explicit neutral palette used by paused, connection-waiting and file-reselection states. Other statuses pause it. System reduced motion and the application's disabled-animation setting suppress the movement. Animation does not change byte progress or pick a new color pair.

`app/utils/uploads/consumers/_.ts` is the browser composition registry. It registers factories, and each upload-store instance creates its adapters inside its own Pinia/Nuxt setup context. Adapters own reservation, recovery and publication requests and normalize their results into generic records. Feature fields remain inside the opaque target context. Completion callbacks run only after the queue accepts a result for its current session generation. Shared code does not refresh feature stores or interpret their destinations.

The shared transfer panel delegates destination opening through the adapter capability; unsupported navigation is explicitly null and hides that control. Adapters also declare an explicitly nullable completion callback. Recovery is tracked independently per consumer, allowing failed consumers to retry without duplicating records already restored by another. Feature-owned navigation state belongs in its own session-resettable store, rather than in the generic queue. Adapters and their dependency contexts must not keep user state in module singletons.

To add a browser consumer, implement its target construction/validation, normalized reservation/recovery/publication methods and applicable completion/navigation capabilities in its feature area, then register its factory. The generic store and panel need no concrete type branch or destination fields. Register any new session-owned feature store in `app/utils/user/resetSessionState.ts`.

### Automatic browser recovery

`app/utils/uploads/recovery/index.ts` assembles account-owned OPFS operations from private modules; its context is created per upload-store session, never as a module singleton. Originals are streamed one at a time into the site's private browser storage without buffering the complete file or blocking network transfer. Each account/upload directory stores an original and versioned metadata validated through `shared/schemas/files/browserRecovery.ts`. Metadata is committed only after the original copy completes; replacements retain the previous commit as a fallback. A tiny account-scoped localStorage marker records manual pause/resume synchronously so interruption of a metadata rewrite does not undo the latest choice. The cache contains source identity, opaque consumer target, reservation state, local selection order and manual pause intent, without credentials or presentation gradients. Storage errors are best effort and do not fail ordinary uploads. Where supported, Web Locks prevent conflicting cache operations across tabs.

After a refresh, reopened tab or browser restart, the same account on the same browser profile/origin restores unfinished server reservations and matches them to valid local originals. Sources are verified against the server fingerprint and tus reads the accepted offset before sending more bytes. Eligible tasks continue automatically; manually paused tasks stay paused. Selections cached while offline can also be reserved and resumed, keeping their original order and upload IDs. Server metadata and feature access checks remain authoritative for reserved uploads. Recovery requests are deduplicated, late results cannot revive cancelled tasks or an ended session, and automatic continuation does not log a manual resume action.

The local copy consumes additional device storage and is subject to browser quota, API availability, private-browsing restrictions and eviction/site-data clearing. Closing before copying finishes can leave no usable original. Missing, incomplete, corrupt or unreadable copies fall back to original-file selection; there is no guaranteed automatic recovery across devices or browser profiles. No persistent-storage permission prompt is requested. While the browser is closed, uploads do not run.

Successful publication, accepted cancellation, identity mismatch, expired resources and server-confirmed abandoned reservations remove their local recovery data. Committed copies for unfinished uploads survive logout, but only their account's namespace is read on a later login. Session reset aborts pending copies and clears all in-memory cache/queue state. On the account's next recovery scan, incomplete entries and copies older than the shared seven-day upload lifetime are removed; no browser work runs while the site is closed. This temporary browser cache is separate from server originals and generated previews.

## Storage, verification and cleanup

`server/utils/files/storage/index.ts` assembles the disk storage interface from private operation modules. Its internal `__context.ts` initializes the directory, `FileStore` and `MemoryLocker` once per module instance; both the tus endpoint and storage operations share those instances. Operation modules import the context directly, avoiding circular dependencies through the assembly module. This follows the [utility module convention](../developerGuidelines/codeStyle.md#utility-modules).

`BETTER_FILES_DIRECTORY` overrides the private directory for originals and tus metadata. Without an override, `NODE_ENV` selects `storage/dev/files` for development, `storage/test/files` for test and `storage/prod/files` for production; relative paths resolve from the process working directory. `.env.example` configures the development directory. `npm run dev:test` explicitly sets `storage/test/files`, because its Nuxt server still runs in development mode. Configure a separate persistent absolute directory for production, and keep each database paired with its own file directory: cleanup checks only that database and scans only the selected root.

Changing the directory does not move existing originals or tus metadata. Files previously saved under `storage/files` remain there and are no longer scanned by the new default roots. To retain existing uploads when changing a deployment's directory, stop its processes and copy each database's matching originals together with their adjacent tus `.json` metadata into its new root before restarting. Do not point independent databases at the same directory.

`tus-js-client`, `@tus/server` and `@tus/file-store` handle resumable transfer. Reservation creates only database records; binding a fingerprint lazily initializes disk state. Resource creation never truncates an existing original, and ownership/reservation metadata prevents UUID reuse from exposing old bytes.

Source identity uses bounded 8 MiB blocks: start with 32 zero bytes and repeatedly calculate `SHA256(previousChain || SHA256(block))`. The server independently verifies all uploaded bytes before publication. Client hashing requires Web Crypto on HTTPS or a trustworthy localhost origin. Transfer chunks are 8 MiB; reverse proxies must accept and stream those requests. There is no product file-size or file-count quota.

`shared/helpers/files/fingerprint.ts` owns block assembly, chain updates and hexadecimal encoding. It accepts a byte stream and a SHA-256 provider, so source chunk boundaries do not affect the result. `app/utils/uploads/fingerprint.ts` supplies a selected `File` stream and Web Crypto; `server/utils/files/fingerprint.ts` supplies a disk stream and Node's native hash implementation. Stream backpressure bounds read-ahead, cancellation propagates to the source, and the server adapter destroys its owned stream on completion or failure. An empty source retains the initial all-zero chain.

Unfinished resources expire seven days after last activity. Every minute, non-overlapping cleanup also asks consumers about abandoned reservations and unreferenced originals after a one-minute grace period. Generic code never queries concrete feature tables. Foreign keys protect references created concurrently; later passes retry database conflicts and reconcile disk leftovers. User deletion cascades owned records and subsequent cleanup removes their disk resources.

The current implementation uses one Node process and a shared in-process tus locker. Persistent private storage must survive rebuilds and be backed up together with PostgreSQL. Multi-process deployment requires shared locking and compatible storage. Generic publication, cancellation and disk removal share the tus lock.

Schema changes currently extend `0000_init.sql`. Regenerating it does not update an existing database; recreate disposable dev/test databases only with developer authorization.

Unit tests cover validation, full-content fingerprints, storage locking/cleanup, service delegation, queue concurrency and browser recovery with mocked external systems. Integration tests in `tests/api/uploads/` and `tests/api/files/` verify real transfers, acknowledged offsets, immutable identity, atomic reservations, idempotent publication, ownership, original bytes, range/download headers and reconciliation. Consumer-specific tests cover their own bindings and lifecycle. Browser persistence and media behavior are verified in Playwright; API and Playwright run sequentially against the dedicated test database and `storage/test/files`, which successful test resets clear together. See the [testing guides](../testing/_.md).
