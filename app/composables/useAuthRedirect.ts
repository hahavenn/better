import { useLocalePath } from "#imports";

import PATHS from "~/constants/app/paths.js";

import useBackUrl from "~/composables/useBackUrl.js";

/**
 * Authentication-specific return-route behavior.
 *
 * @description Wraps the general back URL mechanism with localized
 * authorization/home routes and prevents returning to authorization itself.
 *
 * @return Helpers for entering authorization and leaving it after success
 */
export default function (defaultBackUrl?: string) {
  const localePath = useLocalePath();
  const { redirectBack, withBackUrl } = useBackUrl(defaultBackUrl);

  /**
   * Build the localized authorization location with return context.
   *
   * @param backUrl - Route to restore, defaulting to the current full route
   * @return Authorization route carrying a safe non-cyclic back URL
   */
  function getAuthLocation(backUrl?: string) {
    return withBackUrl(localePath(PATHS.AUTH), backUrl);
  }

  /**
   * Return after successful authentication.
   *
   * @return Promise resolved after Nuxt navigation finishes
   */
  async function redirectAfterAuth(): Promise<void> {
    const authPath = localePath(PATHS.AUTH);

    await redirectBack(localePath(PATHS.HOME), {
      exclude: [
        authPath,
      ],
    });
  }

  return {
    getAuthLocation,
    redirectAfterAuth,
  };
}
