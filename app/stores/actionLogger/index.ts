import { defineStore } from "pinia";
import { computed, shallowRef } from "vue";
import type { LocationQuery } from "vue-router";

import type { ErrorReportSettingsResponse } from "~~/shared/apiResponses/errorReports/settings.js";
import type { ActionLogEntry } from "~~/shared/types/errorReports.js";

import {
  ACTION_LOGGER_ACTIONS_STORAGE_KEY,
  ACTION_LOGGER_ENABLED_STORAGE_KEY,
  ACTION_LOGGER_QUERY_ENABLED_STORAGE_KEY,
} from "~/constants/actionLogger.ts";
import INTERNAL_QUERY_PARAMETERS from "~/constants/internalQueryParameters.js";
import {
  ERROR_REPORT_SETTINGS_ENDPOINT,
  MAX_ACTION_LOG_ENTRIES,
} from "~~/shared/constants/errorReports.js";

import safeFetch from "~/utils/fetch/safeFetch.js";

import ActionLogEntrySchema from "~~/shared/schemas/errorReports/action.js";

/**
 * Per-tab user action logger state.
 *
 * @description
 * Keeps the latest validated actions and combines the site default
 * with the current tab's console override, unless a saved internal URL switch
 * explicitly enables or disables diagnostics. Persistence uses `sessionStorage`,
 * so state survives reloads but does not outlive the tab session.
 */
const useActionLoggerStore = defineStore("actionLogger", () => {
  /**
   * Oldest-to-newest list of the latest validated user actions.
   */
  const actions = shallowRef<ActionLogEntry[]>([]);
  /**
   * Site-wide default, unknown until the public settings request succeeds.
   */
  const siteEnabled = shallowRef<boolean | null>(null);
  /**
   * Disable administrative edits when the site preference is unavailable.
   */
  const settingsFailed = shallowRef(false);
  let settingsGeneration = 0;

  /**
   * Whether logging was enabled from the console for this tab.
   */
  const sessionEnabled = shallowRef(false);
  /**
   * Last valid URL selection, or null to use site/console enablement.
   */
  const queryEnabled = shallowRef<boolean | null>(null);

  /**
   * A saved URL selection takes precedence over site/console flags.
   */
  const enabled = computed(
    () =>
      queryEnabled.value ??
      (siteEnabled.value === true || sessionEnabled.value),
  );

  /**
   * Persist the current action array for the lifetime of the browser tab.
   */
  function persistActions() {
    sessionStorage.setItem(
      ACTION_LOGGER_ACTIONS_STORAGE_KEY,
      JSON.stringify(actions.value),
    );
  }

  /**
   * Restore per-tab state independently of the site-wide default.
   *
   * @description
   * Stored actions are parsed through the shared schema before use. Malformed,
   * stale or oversized data is discarded and replaced with an empty array.
   *
   * @param initial - Known site default, or null until settings arrive
   */
  function hydrate(initial: boolean | null = null) {
    siteEnabled.value = initial;
    sessionEnabled.value =
      sessionStorage.getItem(ACTION_LOGGER_ENABLED_STORAGE_KEY) === "true";
    const storedQuery = sessionStorage.getItem(
      ACTION_LOGGER_QUERY_ENABLED_STORAGE_KEY,
    );
    queryEnabled.value =
      storedQuery === "true" ? true : storedQuery === "false" ? false : null;

    const storedActions = sessionStorage.getItem(
      ACTION_LOGGER_ACTIONS_STORAGE_KEY,
    );
    if (!storedActions) {
      return;
    }

    try {
      const parsed = JSON.parse(storedActions);
      const result = ActionLogEntrySchema.array()
        .max(MAX_ACTION_LOG_ENTRIES)
        .safeParse(parsed);
      actions.value = result.success ? result.data : [];
    } catch {
      actions.value = [];
    }

    persistActions();
  }

  /**
   * Apply a valid internal URL switch without changing ordinary page queries.
   *
   * @description
   * Missing, repeated, empty and unsupported values preserve the last selection.
   * Both enablement and explicit disablement survive reloads in this tab.
   * @param query - Query from the initial route or a successful navigation
   */
  function applyInternalQuery(query: LocationQuery) {
    const parameter = INTERNAL_QUERY_PARAMETERS.ERROR_REPORTS;
    const value = query[parameter.key];
    if (
      value !== parameter.values.ENABLED &&
      value !== parameter.values.DISABLED
    ) {
      return;
    }
    queryEnabled.value = value === parameter.values.ENABLED;
    sessionStorage.setItem(
      ACTION_LOGGER_QUERY_ENABLED_STORAGE_KEY,
      String(queryEnabled.value),
    );
  }

  /**
   * Apply a committed change and invalidate reads started before it.
   *
   * @param enabledByDefault - Saved value shared by all visitors
   */
  function applySiteSetting(enabledByDefault: boolean) {
    settingsGeneration += 1;
    siteEnabled.value = enabledByDefault;
    settingsFailed.value = false;
  }

  /**
   * Refresh the site default while preserving explicit per-tab choices.
   *
   * @param signal - Client plugin lifetime or superseding refresh
   * @return Completion after applying the latest successful response
   */
  async function refreshSiteSetting(signal: AbortSignal) {
    const current = ++settingsGeneration;
    const result = await safeFetch<ErrorReportSettingsResponse>(
      ERROR_REPORT_SETTINGS_ENDPOINT,
      {
        signal,
        timeout: 10_000,
      },
    );
    if (signal.aborted || current !== settingsGeneration) {
      return;
    }
    if (result.ok) {
      applySiteSetting(result.data.enabled);
    } else if (!result.error.cancelled || siteEnabled.value === null) {
      settingsFailed.value = true;
    }
  }

  /**
   * Enable the console fallback for the current browser tab.
   */
  function enable() {
    sessionEnabled.value = true;
    sessionStorage.setItem(ACTION_LOGGER_ENABLED_STORAGE_KEY, "true");
  }

  /**
   * Remove the current tab's console override.
   *
   * @description
   * This cannot disable a logger enabled by the site default or
   * override a saved URL selection. Collected actions are retained.
   */
  function disable() {
    sessionEnabled.value = false;
    sessionStorage.removeItem(ACTION_LOGGER_ENABLED_STORAGE_KEY);
  }

  /**
   * Append a validated action and keep only the latest configured amount.
   *
   * @param action - Fully constructed action with automatic route and space context
   */
  function add(action: ActionLogEntry) {
    const validation = ActionLogEntrySchema.safeParse(action);
    if (!validation.success) {
      return;
    }

    actions.value = [
      ...actions.value,
      validation.data,
    ].slice(-MAX_ACTION_LOG_ENTRIES);
    persistActions();
  }

  return {
    actions,
    add,
    applyInternalQuery,
    applySiteSetting,
    disable,
    enable,
    enabled,
    hydrate,
    refreshSiteSetting,
    settingsFailed,
    siteEnabled,
  };
});
export default useActionLoggerStore;
