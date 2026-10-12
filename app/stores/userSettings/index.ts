import { defineStore } from "pinia";
import { shallowRef, useRequestHeaders } from "#imports";

import type { UsersMeSettingsResponse } from "~~/shared/apiResponses/users/me/settings.js";
import type { UserSettings } from "~~/shared/types/users.js";

import {
  DEFAULT_USER_SETTINGS,
  USERS_ENDPOINTS,
} from "~~/shared/constants/users.js";

import useSafeFetch from "~/composables/useSafeFetch.ts";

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

  const settings = shallowRef<UserSettings>({
    ...DEFAULT_USER_SETTINGS,
  });
  const isLoaded = shallowRef(false);
  const isLoading = shallowRef(false);
  const isSaving = shallowRef(false);

  /**
   * Load the authenticated user's settings once
   *
   * @return Whether settings were loaded successfully
   */
  async function fetchSettings(): Promise<boolean> {
    if (isLoaded.value) {
      return true;
    }
    if (isLoading.value) {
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
   * Optimistically update the animation preference
   *
   * @description Restores the previous server-backed value when persistence
   * fails. Repeated calls are ignored while one update is in flight.
   *
   * @param animationsDisabled - Next animation preference
   * @return Whether the update was persisted successfully
   */
  async function updateAnimationsDisabled(
    animationsDisabled: boolean,
  ): Promise<boolean> {
    if (
      isSaving.value ||
      animationsDisabled === settings.value.animationsDisabled
    ) {
      return false;
    }

    const previousSettings = settings.value;
    settings.value = {
      ...settings.value,
      animationsDisabled,
    };
    isSaving.value = true;

    try {
      const result = await request<UsersMeSettingsResponse>(
        USERS_ENDPOINTS.ME.SETTINGS,
        {
          body: {
            animationsDisabled,
          },
          method: "PATCH",
        },
      );
      if (!result.ok) {
        settings.value = previousSettings;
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
    settings.value = {
      ...DEFAULT_USER_SETTINGS,
    };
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
    updateAnimationsDisabled,
  };
});

export default useUserSettingsStore;
