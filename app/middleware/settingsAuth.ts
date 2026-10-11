import {
  defineNuxtRouteMiddleware,
  navigateTo,
  useLocalePath,
  useUserSession,
} from "#imports";

import PATHS from "~/constants/app/paths";

export default defineNuxtRouteMiddleware(() => {
  const localePath = useLocalePath();
  const { user } = useUserSession();

  if (!user.value) {
    return navigateTo(localePath(PATHS.AUTH));
  }
});
