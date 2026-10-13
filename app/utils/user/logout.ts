import { navigateTo, useLocaleRoute, useUserSession } from "#imports";

import PATHS from "~/constants/app/paths.js";

import resetSessionState from "~/utils/user/resetSessionState.js";

/**
 * Logout function, that clears user session, resets all stores with state
 * and redirects to the home page
 */
export default async function logout() {
  const { clear: clearUserSession } = useUserSession();
  const localeRoute = useLocaleRoute();

  await clearUserSession();

  resetSessionState();

  await navigateTo(
    localeRoute({
      path: PATHS.HOME,
    }),
  );
}
