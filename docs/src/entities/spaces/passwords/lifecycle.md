# Password space lifecycle

For the common container, see [space lifecycle](../lifecycle.md). The diagram follows one tab. Other tabs have their own keys and controllers.

```text
Create ── prepare ── parent transaction commits ── one-time handoff ─┐
Open ──── load protection ── server mode ────────────────────────────┤
                     └──── master mode ── locked ── verify key ────┤
                                                                    ▼
                          locked ◄── lock or protection change ── load list
                             ▲                                      │
                             │                                   unlocked
                             │                                  ↙    │    ↘
                             └── abort and clear ◄────────── edit   files   transfer
                                                                  │
                               successful writes ── refresh list ◄─┘
Leave / session reset ── abort and clear ── disposed
```

## Create and open

| Step                 | Browser and worker                                                                                                                                                                                                                           | API and PostgreSQL                                                                                                                                                         |
| -------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Select Passwords     | Enable deletion protection and show the master-password controls. Toggling the mode clears the inputs. Generate a context UUID for this attempt.                                                                                             | No vault exists yet.                                                                                                                                                       |
| Prepare master mode  | Compare the two inputs, generate a random data key, derive a wrapping key in the Argon2 worker, wrap and verify locally, then clear the input models.                                                                                        | Receive the context, envelope and data-key fingerprint with the creation request.                                                                                          |
| Prepare account mode | Supply the context, `server` mode and null envelope and fingerprint.                                                                                                                                                                         | Generate the data key and wrap it with the active server key. Missing configuration fails this creation.                                                                   |
| Create               | Submit `POST /api/spaces`. Check the individual result, including a possible failure inside a multi-status response. After an interrupted request, try `POST /api/spaces/passwords/resolve` with the context before assuming failure.        | Validate the owner and required deletion protection. Insert the space, base settings and vault in the same transaction. Resolve looks up only the current owner's context. |
| Activate             | Transfer the key once to the matching space and context. A mismatch, failed navigation, page hide, reset or 30-second handoff expiry discards an unused key. The creation tutorial offer follows the common space workflow.                  | The generic full-space response contains a summary. The protection endpoint returns the context, revisions and client envelope if applicable.                              |
| Reopen               | In account mode load immediately. In master mode with no handoff show placeholders. The worker derives a wrapping key on submit, Web Crypto opens the envelope and the browser requests the list. Failed authentication keeps the form open. | Check session, ownership, type, protection revision, key and content revision. Return the list only on success.                                                            |

The handoff deadline applies only between creation and first use. An unlocked space has no elapsed-time or inactivity deadline.

## Read and change entries

All paths below are relative to `/api/spaces/:spaceId/passwords`. Commands send access in the request body. Reads and writes use the named projection or operation, and protected responses disable caching.

```text
Owner          Browser / worker              API                    Database
Open           GET protection ────────────► owner + type ─────────► vault summary
Unlock         derive / unwrap locally
               POST page (list) ──────────► verify + decrypt ─────► current rows
Search         worker returns matching IDs
Reveal         POST page (password, ID) ──► verify + project ─────► one row
Edit           POST page (full, ID) ──────► verify + project ─────► one row
Save           PATCH entries/:entryId ────► version + encrypt ────► row + revision + receipt
               refresh list ◄────────────── committed result
Lock           abort, clear and mask
```

- The table fetches the complete list in one request. Each row carries login, description, ID, version and dates with a null password. Search and sort use this snapshot. Login and description copy locally. Password copy requests just that field for one ID. Reveal keeps one visible value at a time.
- Adding prepares a local draft. Save uses `POST entries` or `PATCH entries/:entryId`. Update checks the original entry version. The server encrypts all three fields together and updates the row version. Creation order stays stable across edits.
- `POST delete` checks the entire ID/version selection before removing rows. Select all applies to search results. Delete all uses the complete snapshot. Cancellation before confirmation leaves the database unchanged.
- `POST transfer` receives the destination ID, both access snapshots, the selection and the move flag. The source stays open. The server checks ownership, revisions, versions and capacity, re-encrypts copies for their destination and removes move sources in the same transaction. A same-space copy implements duplication. A failed destination check cannot partially move the selection.

## Files and protection changes

```text
Browser                    API operations/*            Database
preview file locally       read existing entries       committed rows
confirm or set master ───► start ────────────────────► pending receipt
repeat until complete ───► part(offset) ─────────────► encrypted staging + next offset
cancel before publish ───► cancel ───────────────────► clear staging, mark cancelled
publish ─────────────────► commit ───────────────────► check and publish atomically
lost response ───────────► status ───────────────────► read receipt
```

Each command runs in its own transaction. A staged import or rotation remains invisible until the commit transaction verifies totals and revisions. The client reuses the operation ID for a transport retry. Repeated parts behind the accepted offset do not insert again. Out-of-order parts fail. A lost commit response may mean the write succeeded. Consult the receipt and refresh before starting another mutation. Receipts have a 24-hour retention deadline. A Nitro plugin runs bounded cleanup once a minute and waits for active cleanup on shutdown.

Import validates once for review and again for staging. Export reads one revision through full projections and creates the [file](./format.md) locally. It changes no entries. Download interruption aborts the writable sink where supported.

Adding a master password to an account-managed space creates a new data key. The browser supplies replacement protection and sends the new key for rotation. The server re-encrypts each entry into staging, retaining its identity, version and dates. Commit changes the generation and wrapping revision with the new ciphertext. Until commit, readers use the existing protection. Changing an existing master password or removing it uses `POST protection/change` to rewrap the existing key. Other tabs receive an invalidation through `better.passwords.protection`. They fetch current metadata, and focus also triggers a revision check. No key goes through this channel.

## Stop and recover

Manual lock, navigation, page hide and session cleanup cancel pending work. The owner aborts requests, stops workers and debounce timers, clears key buffers it owns and drops the table, visible password, selection, draft, dialogs, search and sort state. Late results check their signal before publication. A page restored from the browser cache starts a new opening. Closing a tab does not require a final server request. An already committed transaction survives client cancellation.

Wrong master input stays in the unlock form. A connection or revision error after opening a key has a separate message. Reopen on stale protection and review the latest contents before attempting edits again. Unexpected initial load failures use the shared notification. Cancellation during navigation stays silent.

Deleting the whole space uses the common deletion endpoint and the account password when deletion protection is enabled. Deleting the account uses the account flow. Neither path depends on recovering a master password. Foreign keys remove dependent vault data. Existing external backups remain under their file passwords.
