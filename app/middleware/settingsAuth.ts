import {
  defineNuxtRouteMiddleware,
  navigateTo,
  useLocalePath,
  useUserSession,
} from "#imports";

import PATHS from "~/constants/app/paths";

export default defineNuxtRouteMiddleware((to) => {
  const localePath = useLocalePath();
  const { user } = useUserSession();

  if (!user.value) {
    return navigateTo(localePath(PATHS.AUTH));
  }

  if (to.path === localePath(PATHS.SETTINGS.ROOT)) {
    return navigateTo(localePath(PATHS.SETTINGS.ACCOUNT), {
      replace: true,
    });
  }
});
