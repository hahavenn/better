# User action logger

The user action logger is an opt-in diagnostic feature that keeps the latest key actions in the current browser tab and includes them in an error report. It is intended to reconstruct the sequence leading to a problem without collecting user-entered content or identity.

## Enabling the logger

Set `NUXT_PUBLIC_ACTION_LOGGER_ENABLED=true` to enable the logger for a deployment. It can also be enabled for the current tab from the browser console:

```js
window.betterActionLogger.enable();
```

The console API also exposes `disable()`, `isEnabled()`, `getActions()` and `add(target)`. An environment-enabled logger cannot be disabled by clearing the per-tab override.

The console override and collected actions are stored in `sessionStorage`. They survive reloads in the same tab and disappear when the tab session ends.

## Action collection

Action logging is for key diagnostic actions, not every click, field edit or list opening. Feature components mark a concrete interactive element with a stable semantic target when one DOM click represents the action:

```html
<UiButton data-action-log="workspace.delete" @click="deleteWorkspace" />
```

A single document-level `click` listener runs in capture phase and finds the closest `[data-action-log]` element. Capture-phase collection records the source workspace and its settings before the feature handler deletes data, navigates or changes a setting. Generic UI primitives do not declare action targets; their feature consumers do.

Targets use the `<entity>.<action>` convention and must not depend on labels, localization, entity names, DOM structure or CSS classes. Important non-click actions may call `window.betterActionLogger.add(target)`; route and workspace context are still added centrally.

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
  workspaceType: WorkspaceType | null;
  createdAt: string;
};
```

`baseSettings` and `settings` are JSON strings captured from the active workspace. An unavailable base-settings object or unavailable/type-absent custom settings are represented by an empty string. `workspaceType` is `null` when no workspace is active. `route` is the localized path without query or hash; UUID path segments are replaced with `:entity` so entity identifiers are never stored.

The array contains at most 20 entries, ordered oldest to newest. New entries are appended and overflow removes entries from the beginning.

Action logs must never contain user or entity IDs, usernames, user-entered text, entity names, field values, query parameters, HTML, CSS selectors or arbitrary component data.

## Error reports

While logging is enabled, the application header shows the error-report dropdown. The user enters a description and submits the report to `POST /api/error-reports`. The endpoint is available to authenticated and anonymous users and does not store `userId`.

The report stores a server-generated report ID and timestamp, the description, submission route, serialized action array, screen width/height and device-pixel ratio. Reports are currently read directly from the database; there is no report-list endpoint or management UI.

Submitting a report never clears the action array. A successful submission closes the dropdown and clears only the description; a failed submission preserves both.
