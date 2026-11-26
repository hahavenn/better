import { navigateTo, useLocaleRoute, useUserSession } from "#imports";

import PATHS from "~/constants/app/paths.js";

import resetSessionState from "~/utils/user/resetSessionState.js";

import useRequestsStore from "~/stores/requests.js";

/**
 * Logout function, that clears user session, resets all stores with state
 * and redirects to the home page.
 *
 * @description
 * Abort session work before clearing authentication. Only session DELETE may
 * continue while requests are blocked; reopen with a fresh generation after
 * navigation or failure, preserving authentication when DELETE fails.
 */
export default async function logout() {
  const { clear: clearUserSession, session } = useUserSession();
  const localeRoute = useLocaleRoute();
  const requests = useRequestsStore();
  if (requests.isBlocked) {
    return;
  }

  const previousSession = session.value;
  requests.stop();
  try {
    try {
      await clearUserSession();
    } catch (error) {
      // An aborted auth refresh can clear the local session while DELETE runs.
      session.value = previousSession;
      throw error;
    }

    resetSessionState();

    await navigateTo(
      localeRoute({
        path: PATHS.HOME,
      }),
    );
  } finally {
    requests.resume();
  }
}
