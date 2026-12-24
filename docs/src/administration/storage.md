# Storage administration

Open Administration → Storage (`/<locale>/admin/storage`). Uploads and Disk space are separate subsections. Only administrators can read private disk statistics or change the policy.

[[toc]]

## Settings

| Setting              | Default | Meaning                                                                                                           |
| -------------------- | ------- | ----------------------------------------------------------------------------------------------------------------- |
| Maximum file size    | 100 MB  | Maximum size of each newly accepted user file.                                                                    |
| Maximum file storage | 10 GB   | Combined limit for private stored files and unfinished upload commitments. The free reserve is separate.          |
| Free disk reserve    | 2 GB    | Logical free-space margin for the database, logs and server operations. Uploads cannot spend it; zero is allowed. |

Units are decimal: 1 MB = 1,000,000 bytes; 1 GB = 1,000,000,000 bytes. Manual numeric inputs must resolve to safe whole-byte quantities. File and quota limits must be positive; reserve must be nonnegative. Maximum file size cannot exceed maximum file storage.

The policy covers standalone uploads, Notes attachments, prepared avatars and anonymous error-report attachments. Existing stricter feature limits still apply. A reduced individual file limit does not invalidate an already accepted resumable reservation.

The reserve does not preallocate blocks or guarantee space for PostgreSQL. Other processes, logs and database writes can consume it. Database and logs are outside the file quota and grow independently. A reserve on the upload partition cannot reserve space on another database host or partition.

## Statistics

The table's GB/MB switch changes every displayed size with up to three fractional digits. It does not change settings or make a request; a new page starts in GB. Numbers and units stay on one line, including on mobile.

| Metric                                  | Scope                                                                                                                                       |
| --------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| Filesystem total                        | Entire partition containing the private file directory, not all disks on the server.                                                        |
| Available on disk                       | Space available to this process on that partition after all applications' usage.                                                            |
| Stored files                            | Private file bytes, including partial, temporary and orphaned files until physical deletion.                                                |
| Database size                           | Connected PostgreSQL database files, including tables and indexes; possibly on a separate host or volume. Not deducted from the file quota. |
| Unfinished uploads and metadata reserve | Promised but unwritten bytes and the remaining bounded allowance for resumable metadata. Written bytes are counted once.                    |
| Available for new uploads               | Capacity permitted by both the file quota and actual free space after the reserve and outstanding promises, never negative.                 |

The colored bar represents the whole upload partition. Its legend reports each segment in the selected unit. **Used or unavailable** includes all applications and filesystem overhead. The remaining space is divided between unfinished uploads, the server reserve, capacity for new uploads and other free disk space outside the file quota. The unfinished upload segment can read zero when no uploads have outstanding commitments. The bar uses saved settings and disappears when disk capacity is unavailable. Database and uploaded file totals in the table overlap partition usage and are not added again.

With an empty file store, a 10 GB quota, 2 GB reserve and 20 GB free, up to 10 GB of new files fits. With only 10 GB free, up to 8 GB fits. Concurrent uploads reserve their full promised sizes before writing; they cannot spend the same remaining capacity. Streamed writes recheck physical free space per chunk, including a conservative filesystem-block margin.

Statistics refresh on page load and after successful saving; there is no polling. Reload for a fresh reading. Failed filesystem inspection shows Unavailable metrics and refuses new file writes until inspection recovers. Database measurement is independently optional: Unavailable there does not fail an otherwise successful settings operation.

## Saving limits

1. Enter the values. Invalid fields receive a red outline and an explanation. When quota and reserve do not fit together, reduce either value.
2. Choose Save, review the previous and proposed values, enter the current administrator password and confirm.
3. The server rechecks current access, password, revision and disk capacity together. Only the complete validated policy is saved.

The quota cannot be below bytes already stored and promised to accepted uploads. It must fit on the partition together with the requested new reserve. The reserve cannot exceed free space after outstanding commitments. Checks use both new values together, rather than one new value and the old persisted policy.

Incorrect password returns 403 and keeps the dialog open with an empty password. A stale revision returns 409 and retains the page draft, but requires reloading before another save. Invalid input or changed capacity returns 422. After a network failure, a save may have committed: reload and inspect the current settings before retrying. Settings changes never delete files.

Defaults apply before the first save and do not allocate space or delete existing data. If existing storage exceeds them, new uploads remain blocked until space is recovered or valid limits are saved. Restarting reconstructs usage and commitments from private files and database reservations.

## Exhaustion and recovery

The client distinguishes file size, quota, physical disk space, unavailable inspection and database storage failures. Storage notifications direct users to contact an administrator. Resumable uploads keep their source and pause on capacity exhaustion; explicitly continue after space is recovered. Oversized new files are rejected. One-shot feature forms retain their draft for another attempt.

HTTP 413 means an oversized file; 507 means storage exhaustion or unavailable capacity inspection. JSON requests and resumable transfers do not automatically retry 507. PostgreSQL `53100` and filesystem `ENOSPC`/`EDQUOT` become safe storage reasons. Retryable database contention remains 503. Existing file reads remain possible while their filesystem and database can serve them; deletion and cleanup can release capacity.

Partial and abandoned bytes remain accounted for until physical deletion. Replacements preserve old originals until publication. If complete bytes were written but the database commit outcome is unknown, reconciliation checks references before deleting those bytes. A failed response does not establish that commit definitely failed.

## Deployment

Admission, writes and settings changes share a process-local coordinator. The supported deployment is one Node process per private file store. Multiple processes sharing that store require shared coordination and are outside this contract. Select a persistent private volume through `BETTER_FILES_DIRECTORY`; see [file infrastructure](../entities/files.md).
