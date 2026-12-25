# Logs, feedback and project versions

Open Administration from the header with a current Administrators group membership. The server checks membership on each private request, including downloads. A 401 requires a new sign-in. For a 403, check membership and, on deletion, the current administrator password. Private responses use `no-store`. Keep downloaded diagnostics and user attachments private.

## Logs

Open the localized `/admin/logs` page to list filenames, modification times and sizes. Select All, General, Database or Dev. The two calendar fields filter the UTC day in each filename, including both boundary days and all numbered parts. Either end can be empty. Reset clears both dates while retaining the category. Reload the page for a new inventory.

Opening a file loads all its entries in one request, newest write first. Expand an entry for details. An incomplete JSON line remains readable as text. Download saves the original bytes. A file rotated or removed since the inventory was loaded may return 404. Reload to select an available file. Large legacy files can require substantial memory when opened.

The trash button deletes one file. With both dates empty, the filled button deletes every file in the selected category, or every managed log when All is selected. Confirm the exact scope with your current password. There is no undo. Download any needed copies first. An active channel creates a file again on its next write. On partial deletion, check the reported counts, reload, verify directory permissions and retry only the remaining files.

Files rotate daily at UTC midnight or before the next write would exceed 10,000,000 bytes. Retention uses the last modification time and expires files after 30 days. The combined 200,000,000-byte cap can evict older files earlier. See [server logging](../logs.md) for storage, migration and development SQL tracing.

## Feedback

On the localized `/admin/reports` page, **Show the “Send feedback” button on the site** controls both the header action and collection of up to 20 recent actions per tab. The first save replaces the deployment default (`NUXT_PUBLIC_ACTION_LOGGER_ENABLED`, false by default) with a persistent database setting. Saving applies immediately in the current tab. Other clients read the public boolean on mount and when the window regains focus. On a read or save failure, check connectivity and reload before retrying. Explicit [tab overrides](../developerGuidelines/frontend/actionLogger.md#switching-diagnostics-through-a-link) may differ from the site setting. The switch leaves anonymous submission and server logging available.

Filter by Bug or Suggestion and by New, In progress, Resolved or Rejected. Pages contain up to 20 matches, newest first. Existing clients that omit a type create bugs. The server assigns New to every submission. Open an item to inspect its description, route, screen information, recent actions and attachments. Visitors can submit anonymously. Treat all content as untrusted.

Selecting a status saves it immediately with the previous status. A 409 means another administrator changed or deleted the record. The list reloads so you can reopen the current item before deciding whether to retry. Invalid identifiers, filters, settings or statuses return 422. Reload after an uncertain mutation before resubmitting.

Download requires both the report and attachment identifiers. Preview allows selected raster images, audio, video and PDFs. Other types download as binary originals. A missing reference or original can return 404. Check the private volume if a listed file remains unavailable. Confirm deletion with your current password to remove a report and all its attachments permanently. If cleanup is pending, the periodic [attachment collector](../entities/files.md#one-shot-report-attachments) retries. Check storage permissions if usage does not fall.

## About the project

The localized `/admin/project` page shows the version from `package.json`, the running Node.js version and the connected PostgreSQL server version. The two tables list direct `dependencies` and `devDependencies` with their declared ranges and installed versions captured at configuration time. Missing package metadata produces an unavailable version. Check the build installation and restart development or rebuild the deployment after a dependency change. If the page fails to load, check database connectivity and administrative access before reloading.
