import { navigateTo, useLocaleRoute, useUserSession } from "#imports";

import PATHS from "~/constants/app/paths.js";

import useWorkspacesStore from "~/stores/workspaces/index.js";

/**
 * Logout function, that clears user session, resets all stores with state
 * and redirects to the home page
 */
export default async function logout() {
  const { clear: clearUserSession } = useUserSession();
  const localeRoute = useLocaleRoute();

  await clearUserSession();

  // Reset all stores with state - extend this list when adding new ones
  useWorkspacesStore().reset();

  await navigateTo(
    localeRoute({
      path: PATHS.HOME,
    }),
  );
}
