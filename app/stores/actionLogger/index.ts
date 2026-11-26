import { defineStore } from "pinia";
import { computed, shallowRef } from "vue";
import type { LocationQuery } from "vue-router";

import type { ActionLogEntry } from "~~/shared/types/errorReports.js";

import {
  ACTION_LOGGER_ACTIONS_STORAGE_KEY,
  ACTION_LOGGER_ENABLED_STORAGE_KEY,
  ACTION_LOGGER_QUERY_ENABLED_STORAGE_KEY,
} from "~/constants/actionLogger.ts";
import INTERNAL_QUERY_PARAMETERS from "~/constants/internalQueryParameters.js";
import { MAX_ACTION_LOG_ENTRIES } from "~~/shared/constants/errorReports.js";

import ActionLogEntrySchema from "~~/shared/schemas/errorReports/action.js";

/**
 * Per-tab user action logger state.
 *
 * @description
 * Keeps the latest validated actions and combines deployment-level enablement
 * with the current tab's console override, unless a saved internal URL switch
 * explicitly enables or disables diagnostics. Persistence uses `sessionStorage`,
 * so state survives reloads but does not outlive the tab session.
 */
const useActionLoggerStore = defineStore("actionLogger", () => {
  /** Oldest-to-newest list of the latest validated user actions. */
  const actions = shallowRef<ActionLogEntry[]>([]);
  /** Whether the deployment-level public runtime flag enables logging. */
  const environmentEnabled = shallowRef(false);
  /** Whether logging was enabled from the console for this tab. */
  const sessionEnabled = shallowRef(false);
  /**
   * Last valid URL selection, or null to use deployment/console enablement.
   */
  const queryEnabled = shallowRef<boolean | null>(null);

  /**
   * A saved URL selection takes precedence over deployment/console flags.
   */
  const enabled = computed(
    () =>
      queryEnabled.value ?? (environmentEnabled.value || sessionEnabled.value),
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
   * Restore per-tab state and apply the deployment-level enablement flag.
   *
   * @description
   * Stored actions are parsed through the shared schema before use. Malformed,
   * stale or oversized data is discarded and replaced with an empty array.
   *
   * @param isEnvironmentEnabled - Whether public runtime configuration enables logging
   */
  function hydrate(isEnvironmentEnabled: boolean) {
    environmentEnabled.value = isEnvironmentEnabled;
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
   * This cannot disable a logger enabled by public runtime configuration or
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
    disable,
    enable,
    enabled,
    hydrate,
  };
});
export default useActionLoggerStore;
