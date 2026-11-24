import { defineStore, storeToRefs } from "pinia";
import { shallowRef, useRequestHeaders } from "#imports";

import type { UsersMeSettingsResponse } from "~~/shared/apiResponses/users/me/settings.js";
import type { UserSettings } from "~~/shared/types/users.js";

import { USERS_ENDPOINTS } from "~~/shared/constants/users.js";

import useSafeFetch from "~/composables/useSafeFetch.ts";

import useUserSettingsStateStore from "./state.js";

/**
 * Own authenticated user application settings
 */
const useUserSettingsStore = defineStore("userSettings", () => {
  const request = useSafeFetch();
  const requestHeaders = import.meta.server
    ? useRequestHeaders([
        "cookie",
      ])
    : undefined;

  const userSettingsStateStore = useUserSettingsStateStore();
  const { settings } = storeToRefs(userSettingsStateStore);
  const isLoaded = shallowRef(false);
  const isLoading = shallowRef(false);
  const isSaving = shallowRef(false);

  /**
   * Load the authenticated user's settings
   *
   * @param options - Force an authoritative reload after external changes
   * @return Whether settings were loaded successfully
   */
  async function fetchSettings(
    options: { force?: boolean } = {},
  ): Promise<boolean> {
    if (isLoaded.value && !options.force) {
      return true;
    }
    if (isLoading.value || isSaving.value) {
      return false;
    }

    isLoading.value = true;
    try {
      const result = await request<UsersMeSettingsResponse>(
        USERS_ENDPOINTS.ME.SETTINGS,
        {
          ...(requestHeaders
            ? {
                headers: requestHeaders,
              }
            : {}),
        },
      );
      if (!result.ok) {
        return false;
      }

      settings.value = result.data;
      isLoaded.value = true;
      return true;
    } finally {
      isLoading.value = false;
    }
  }

  /**
   * Optimistically update one user setting
   *
   * @template Key - User setting key
   * @param key - Setting to update
   * @param value - Value matching the selected setting
   * @return Whether the update was persisted successfully
   */
  async function update<Key extends keyof UserSettings>(
    key: Key,
    value: UserSettings[Key],
  ): Promise<boolean> {
    if (isLoading.value || isSaving.value || value === settings.value[key]) {
      return false;
    }

    const previousValue = settings.value[key];
    settings.value = {
      ...settings.value,
      [key]: value,
    };
    isSaving.value = true;

    try {
      const result = await request<UsersMeSettingsResponse>(
        USERS_ENDPOINTS.ME.SETTINGS,
        {
          body: {
            [key]: value,
          },
          method: "PATCH",
        },
      );
      if (!result.ok) {
        settings.value = {
          ...settings.value,
          [key]: previousValue,
        };
        return false;
      }

      settings.value = result.data;
      isLoaded.value = true;
      return true;
    } finally {
      isSaving.value = false;
    }
  }

  /**
   * Clear settings owned by the previous authenticated session
   */
  function reset() {
    userSettingsStateStore.reset();
    isLoaded.value = false;
    isLoading.value = false;
    isSaving.value = false;
  }

  return {
    fetchSettings,
    isLoaded,
    isLoading,
    isSaving,
    reset,
    settings,
    update,
  };
});

export default useUserSettingsStore;
