import {
  abortNavigation,
  createError,
  defineNuxtRouteMiddleware,
  navigateTo,
  useNuxtApp,
  useRequestHeaders,
  useUserSession,
} from "#imports";

import { ADMIN_ENDPOINTS } from "~~/shared/constants/userGroups.js";

import useAuthRedirect from "~/composables/useAuthRedirect.js";
import useSafeFetch from "~/composables/useSafeFetch.js";

/**
 * Protect administration and its child routes before rendering their content.
 *
 * @description
 * Anonymous visitors enter the existing sign-in flow with a safe return URL.
 * Authenticated navigation is checked on the server using current membership,
 * including SSR cookie forwarding. Browser session expiry remains owned by
 * the central session lifecycle. Superseding navigation aborts the request; the
 * temporary navigation listener is released on every completion path.
 */
export default defineNuxtRouteMiddleware(async (to) => {
  const { user } = useUserSession();
  const wasAuthenticated = Boolean(user.value);
  const { getAuthLocation } = useAuthRedirect(to.fullPath);
  const request = useSafeFetch();
  const headers = import.meta.server
    ? useRequestHeaders([
        "cookie",
      ])
    : {};
  const controller = new AbortController();
  const stopNavigationListener = useNuxtApp().hook("page:loading:start", () => {
    controller.abort();
  });
  try {
    const result = await request(
      ADMIN_ENDPOINTS.ACCESS,
      {
        headers,
        timeout: 10_000,
        signal: controller.signal,
      },
      {
        onError: "silent",
      },
    );
    if (result.ok) {
      return;
    }
    if (result.error.cancelled) {
      return abortNavigation();
    }
    if (result.error.code === 401) {
      return import.meta.client && wasAuthenticated
        ? abortNavigation()
        : navigateTo(getAuthLocation());
    }
    throw createError({
      statusCode: result.error.code || 500,
      fatal: true,
    });
  } finally {
    stopNavigationListener();
  }
});
