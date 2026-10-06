import { defineStore } from "pinia";
import { computed, shallowRef } from "vue";

import type { ActionLogEntry } from "~~/shared/types/errorReports.js";

import {
  ACTION_LOGGER_ACTIONS_STORAGE_KEY,
  ACTION_LOGGER_ENABLED_STORAGE_KEY,
} from "~/constants/actionLogger.ts";
import { MAX_ACTION_LOG_ENTRIES } from "~~/shared/constants/errorReports.js";

import ActionLogEntrySchema from "~~/shared/schemas/errorReports/action.js";

/**
 * Per-tab user action logger state.
 *
 * @description
 * Keeps the latest validated actions and combines deployment-level enablement
 * with the current tab's console override. Persistence uses `sessionStorage`,
 * so state survives reloads but does not outlive the tab session.
 */
const useActionLoggerStore = defineStore("actionLogger", () => {
  /** Oldest-to-newest list of the latest validated user actions. */
  const actions = shallowRef<ActionLogEntry[]>([]);
  /** Whether the deployment-level public runtime flag enables logging. */
  const environmentEnabled = shallowRef(false);
  /** Whether logging was enabled from the console for this tab. */
  const sessionEnabled = shallowRef(false);

  /** Effective enablement; either source is sufficient to collect actions. */
  const enabled = computed(
    () => environmentEnabled.value || sessionEnabled.value,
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

  /** Enable action collection for the current browser tab. */
  function enable() {
    sessionEnabled.value = true;
    sessionStorage.setItem(ACTION_LOGGER_ENABLED_STORAGE_KEY, "true");
  }

  /**
   * Remove the current tab's override.
   *
   * @description
   * This cannot disable a logger enabled by public runtime configuration and
   * intentionally does not clear already collected actions.
   */
  function disable() {
    sessionEnabled.value = false;
    sessionStorage.removeItem(ACTION_LOGGER_ENABLED_STORAGE_KEY);
  }

  /**
   * Append a validated action and keep only the latest configured amount.
   *
   * @param action - Fully constructed action with automatic route and workspace context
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
    disable,
    enable,
    enabled,
    hydrate,
  };
});
export default useActionLoggerStore;
