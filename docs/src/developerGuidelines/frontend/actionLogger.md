# User action logger

The user action logger is an opt-in diagnostic feature that keeps the latest key actions in the current browser tab and includes them in an error report. It is intended to reconstruct the sequence leading to a problem without collecting user-entered content or identity.

## Enabling the logger

The [administrative feedback setting](../../administration/diagnostics.md#feedback) controls the site default. Until the first save, `NUXT_PUBLIC_ACTION_LOGGER_ENABLED` supplies the default (false). The client refreshes it on mount and window focus. It can also be enabled for the current tab from the browser console:

```js
window.betterActionLogger.enable();
```

The console API also exposes `disable()`, `isEnabled()`, `getActions()` and `add(target)`. Without a saved URL selection, enablement combines the site default and console override: an site-enabled logger cannot be disabled by clearing the console override.

The console override and collected actions are stored in `sessionStorage`. They survive reloads in the same tab and disappear when the tab session ends.

### Switching diagnostics through a link

The internal query parameter `__errorReports` controls action collection and the report form together on every application route:

| Value                                   | Effect                                                                                     |
| --------------------------------------- | ------------------------------------------------------------------------------------------ |
| `1`                                     | Enable action collection, report controls and new submissions                              |
| `0`                                     | Stop action collection, hide report controls and block new submissions                     |
| Missing, empty, unsupported or repeated | Preserve the last valid selection, or use site/console enablement when no selection exists |

For example, `/en?__errorReports=1` enables diagnostics and `/en?__errorReports=0` disables them. Values are exact and case-sensitive; bare `?__errorReports`, `=true`, and repeated keys are ignored, including repeated identical values.

The last valid selection is saved separately in `sessionStorage` and takes precedence over site and console enablement, including an explicit `0`. It survives internal navigation without the parameter, reloads, language changes and login/logout in the tab. Another valid link changes the selection; removing the query does not reset it. Ending the tab session removes the saved selection. Console `enable()`/`disable()` continue to manage their fallback override and do not replace a saved URL selection. `isEnabled()` reports the effective state.

Disabling does not clear collected actions or the header-owned report draft. An open report dialog closes and remains closed when enabled again; the draft is available on reopening while its header owner remains mounted. An already-started submission finishes normally, while subsequent submissions are guarded even if called outside the visible form. This is a client diagnostic switch; the anonymous API remains available. Query values are excluded from diagnostic routes as before.

Names, accepted values and descriptions of internal parameters live in `app/constants/internalQueryParameters.ts`; see [Internal query parameters](./_.md#internal-query-parameters) for ownership rules.

## Action collection

Action logging is for key diagnostic actions, not every click, field edit or list opening. Feature components mark a concrete interactive element with a stable semantic target when one DOM click represents the action:

```html
<UiButton
  data-action-log="space.delete"
  @click="deleteSpace"
/>
```

A single document-level `click` listener runs in capture phase and finds the closest `[data-action-log]` element. Capture-phase collection records the source space and its settings before the feature handler deletes data, navigates or changes a setting. Generic UI primitives do not declare action targets; their feature consumers do.

Targets use the `<entity>.<action>` convention and must not depend on labels, localization, entity names, DOM structure or CSS classes. Important non-click actions may call `window.betterActionLogger.add(target)`; route and space context are still added centrally.

### Dropdowns and selects

Do not automatically log every dropdown opening. Opening is worth logging only when it is a meaningful scenario step, such as opening a specific entity menu, the global mobile menu, entering a separate mode, or revealing a panel with important hidden actions. Use this practical test:

> If the user opens the list and closes it without choosing anything, did a diagnostically meaningful event occur? If not, do not log the opening.

Place an opening or toggle target on the concrete feature trigger, never on the dropdown root or panel. A target on a container can be found as the closest marked ancestor of nested option clicks and incorrectly record several different actions as opening the dropdown. Commands inside a dropdown keep their own targets. Native trigger buttons already produce `click` for keyboard activation and must not add a duplicate programmatic entry.

For ordinary `UiSelect` fields, filters, sorting, and settings, log the accepted change rather than opening the list. Mouse selection and keyboard selection pass through the same feature result handler, but keyboard selection does not necessarily produce a click on an option. When there is no one reliable DOM click for the result, call the global logger after rejecting invalid, current-value, or pending selections and before navigation or another contextual state change:

```ts
function selectSection(option: UiSelectOption) {
  if (isCurrentSection(option) || isNavigating.value) {
    return;
  }

  globalThis.betterActionLogger?.add("settings.section.select");

  // Apply the accepted result.
}
```

Do not put `data-action-log` on the `UiSelect` component or its root container, and do not combine per-option targets with a programmatic call for the same result. The target describes the logical action only; it never includes the selected option ID, name, value, or other user content. Generic `UiSelect` and `UiDropdown` components remain unaware of feature targets. If a future generic component needs transport support, it may only forward a consumer-supplied target to the exact interactive element; it must not invent feature semantics.

## Entry contract

Every entry has the same keys:

```ts
type UserActionLogEntry = {
  target: string;
  baseSettings: string;
  route: string;
  settings: string;
  spaceType: SpaceType | null;
  createdAt: string;
};
```

`baseSettings` and `settings` are JSON strings captured from the active space. An unavailable base-settings object or unavailable/type-absent custom settings are represented by an empty string. `spaceType` is `null` when no space is active. `route` is the localized path without query or hash; UUID path segments are replaced with `:entity` so entity identifiers are never stored.

The array contains at most 20 entries, ordered oldest to newest. New entries are appended and overflow removes entries from the beginning.

Action logs must never contain user or entity IDs, usernames, user-entered text, entity names, field values, query parameters, HTML, CSS selectors or arbitrary component data.

## Error reports

While logging is enabled, the application header shows a feedback button that opens a dialog, fullscreen on mobile. The user selects a bug or suggestion, enters a description, optionally selects attachments and submits the report to `POST /api/error-reports`. The endpoint is available to authenticated and anonymous users and does not store `userId`.

The report stores a server-generated report ID and timestamp, the description, submission route, serialized action array, screen width/height and device-pixel ratio. The optional type defaults to `error` and also accepts `suggestion`. The server owns the status, initially `new`. Administrators manage reports in [Feedback](../../administration/diagnostics.md#feedback).

Submitting a report never clears the action array. A successful submission closes the dialog, restores the bug category and clears the description and selected attachments; a failed submission preserves the description, selected `File` objects and action array for another attempt. The draft and pending request belong to the header, so closing/reopening the dialog or switching between mobile and desktop controls does not discard them or permit a concurrent submission. Drafts live only in the header's memory: reloading the page or unmounting the header discards them. They are not written to browser storage.

### Attachments

The form accepts up to 10 files, each no larger than 20,000,000 bytes (20 decimal MB), with no file-format restriction. It supports adding selections and removing individual files. A new selection that exceeds either limit is rejected as a whole without removing previously accepted files. The form blocks editing and repeat submission while the request is pending and preserves the draft after a correctable failure.

The browser sends one `multipart/form-data` request: `report` is a single JSON string containing the existing diagnostic object, and each original is a repeated `files` field. The browser supplies the multipart boundary. Existing `application/json` submissions without attachments remain supported, and both formats return `{ id }` with HTTP 201. There is no separate attachment upload endpoint, pause/resume operation, background upload queue or persistent recovery.

The server checks actual request bytes, metadata, file count and per-file sizes. JSON and multipart non-file overhead are limited to 256,000 bytes; a multipart body is limited to 200,256,000 bytes in total. Invalid data returns 400, oversized bodies/files return 413 and unsupported request media types return 415. Database/infrastructure failures retain the existing 500/503 mapping. The shared fetch wrapper may retry a 503 by sending the complete request again.

Success requires every original to be written and the report plus attachment metadata to be committed. Failed writes remove partial originals; fully written originals after a failed or uncertain database commit are reconciled against live report references, so an ambiguous commit cannot lose its originals. As with the existing endpoint, a lost successful response followed by a new submission may create a duplicate report; there is no idempotency key.

Originals are private files under `BETTER_FILES_DIRECTORY/errorReports/<reportId>/<attachmentId>`. PostgreSQL stores attachment UUID, original MIME/name/size, report relation and creation timestamp, with `ON DELETE CASCADE` on `reportId`. The original filename is never a filesystem path. Originals are available only through the protected administrator download and preview route. These anonymous report attachments do not use the account-owned resumable file subsystem. See [Files and resumable uploads](../../entities/files.md#one-shot-report-attachments) for storage and cleanup.
