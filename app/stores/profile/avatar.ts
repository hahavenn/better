import { defineStore } from "pinia";
import { shallowRef } from "vue";
import { useRequestHeaders } from "#imports";

import type { UsersMeAvatarResponse } from "~~/shared/apiResponses/users/me/avatar.js";
import type { UserAvatar } from "~~/shared/types/profile.js";

import { USERS_ENDPOINTS } from "~~/shared/constants/users.js";

import useSafeFetch from "~/composables/useSafeFetch.js";

/**
 * Share only saved avatar metadata within the current authenticated session.
 *
 * @description Requests are deduplicated and invalidated by save/reset. No Blob,
 * object URL or unsaved profile value is retained outside its form owner.
 */
const useProfileAvatarStore = defineStore("profileAvatar", () => {
  const request = useSafeFetch();
  const headers = import.meta.server
    ? useRequestHeaders([
        "cookie",
      ])
    : undefined;
  const avatar = shallowRef<UserAvatar | null>(null);
  const isLoaded = shallowRef(false);
  let revision = 0;
  let controller: AbortController | null = null;
  let pending: Promise<void> | null = null;

  /**
   * Publish an authoritative profile result and invalidate an older read.
   *
   * @param value - Saved metadata or explicit removal.
   */
  function accept(value: UserAvatar | null) {
    revision += 1;
    controller?.abort();
    controller = null;
    pending = null;
    avatar.value = value;
    isLoaded.value = true;
  }
  /**
   * Read metadata once per session, with ownership guards after every await.
   *
   * @return Completion; failures leave the standard fallback available.
   */
  function load(): Promise<void> {
    if (isLoaded.value) {
      return Promise.resolve();
    }
    if (pending) {
      return pending;
    }
    const epoch = revision;
    const owner = new AbortController();
    controller = owner;
    pending = (async () => {
      try {
        const result = await request<UsersMeAvatarResponse>(
          USERS_ENDPOINTS.ME.AVATAR,
          {
            ...(headers
              ? {
                  headers,
                }
              : {}),
            signal: owner.signal,
          },
        );
        if (epoch !== revision || owner.signal.aborted) {
          return;
        }
        if (result.ok) {
          avatar.value = result.data.avatar;
          isLoaded.value = true;
        }
      } finally {
        if (epoch === revision) {
          controller = null;
          pending = null;
        }
      }
    })();
    return pending;
  }
  /**
   * Release pending reads and private metadata at the session boundary.
   */
  function reset() {
    revision += 1;
    controller?.abort();
    controller = null;
    pending = null;
    avatar.value = null;
    isLoaded.value = false;
  }
  return {
    avatar,
    isLoaded,
    accept,
    load,
    reset,
  };
});
export default useProfileAvatarStore;
