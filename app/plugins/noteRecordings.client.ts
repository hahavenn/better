import { watch } from "vue";
import { defineNuxtPlugin, useUserSession } from "#imports";

import useRecordingsStore from "~/stores/spaces/values/notes/recordings/index.js";

/**
 * Restore account-owned audio drafts when authentication becomes ready.
 *
 * @description
 * Capture ownership survives route changes and does not depend on a mounted
 * note. Session reset closes devices; application disposal also releases the
 * store's subscriptions and pending browser resources. No microphone or camera
 * permission is requested during restoration.
 */
export default defineNuxtPlugin((nuxtApp) => {
  const { loggedIn, ready, user } = useUserSession();
  const recordings = useRecordingsStore();
  const stop = watch(
    [
      loggedIn,
      ready,
      () => user.value?.id,
    ],
    ([authenticated, isReady]) => {
      if (authenticated && isReady) {
        recordings.restore();
      } else {
        recordings.reset();
      }
    },
    {
      immediate: true,
    },
  );
  nuxtApp.vueApp.onUnmount(() => {
    stop();
    recordings.$dispose();
  });
});
