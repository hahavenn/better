import { defineStore } from "pinia";
import { shallowRef } from "#imports";

import type { UserSettings } from "~~/shared/types/users.js";

import { DEFAULT_USER_SETTINGS } from "~~/shared/constants/users.js";

/**
 * Authenticated user settings state without request dependencies
 */
const useUserSettingsStateStore = defineStore("userSettingsState", () => {
  const settings = shallowRef<UserSettings>({
    ...DEFAULT_USER_SETTINGS,
  });

  /**
   * Restore default settings
   */
  function reset() {
    settings.value = {
      ...DEFAULT_USER_SETTINGS,
    };
  }

  return {
    reset,
    settings,
  };
});

export default useUserSettingsStateStore;
