import {
  defineNuxtRouteMiddleware,
  navigateTo,
  useLocalePath,
  useUserSession,
} from "#imports";

import PATHS from "~/constants/app/paths";

import useAuthRedirect from "~/composables/useAuthRedirect.js";

export default defineNuxtRouteMiddleware((to) => {
  const localePath = useLocalePath();
  const { user } = useUserSession();
  const { getAuthLocation } = useAuthRedirect(to.fullPath);

  if (!user.value) {
    return navigateTo(getAuthLocation());
  }

  if (to.path === localePath(PATHS.SETTINGS.ROOT)) {
    return navigateTo(localePath(PATHS.SETTINGS.ACCOUNT), {
      replace: true,
    });
  }
});
