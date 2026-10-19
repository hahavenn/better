import {
  defineNuxtPlugin,
  navigateTo,
  useCookie,
  useNuxtApp,
  useUserSession,
  watch,
} from "#imports";

import { SESSION_ENDED_COOKIE } from "~~/shared/constants/users.js";

import resetSessionState from "~/utils/user/resetSessionState.js";

import useSessionLifecycleStore from "~/stores/sessionLifecycle.ts";

import useAuthRedirect from "~/composables/useAuthRedirect.js";
import useToast from "~/composables/useToast.ts";

/**
 * Finish an expired or invalidated user session in the browser
 *
 * @description Watches the server-provided session-ended signals and the
 * shared session lifecycle state, then clears local authentication and
 * workspace data, redirects to authorization and informs the user once.
 */
export default defineNuxtPlugin(() => {
  const { $i18n } = useNuxtApp();
  const endedCookie = useCookie(SESSION_ENDED_COOKIE);
  const toast = useToast();
  const { clear, loggedIn, ready, session } = useUserSession();
  const sessionLifecycleStore = useSessionLifecycleStore();
  const { getAuthLocation } = useAuthRedirect();

  async function finishSession() {
    try {
      await clear();
    } finally {
      resetSessionState();
      endedCookie.value = null;

      await navigateTo(getAuthLocation(), {
        replace: true,
      });

      toast.show({
        description: $i18n.t("auth.session_ended"),
        type: "warning",
      });
    }
  }

  watch(
    ready,
    (isReady) => {
      if (isReady && endedCookie.value === "1") {
        sessionLifecycleStore.end();
      }
    },
    {
      immediate: true,
    },
  );

  watch(
    () => session.value?.ended,
    (ended) => {
      if (ended) {
        sessionLifecycleStore.end();
      }
    },
    {
      immediate: true,
    },
  );

  watch(
    () => sessionLifecycleStore.isEnding,
    async (isEnding) => {
      if (isEnding) {
        await finishSession();
      }
    },
    {
      immediate: true,
    },
  );

  watch(loggedIn, (isLoggedIn) => {
    if (isLoggedIn) {
      sessionLifecycleStore.reset();
    }
  });
});
