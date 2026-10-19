import {
  defineNuxtRouteMiddleware,
  navigateTo,
  useUserSession,
} from "#imports";

import useAuthRedirect from "~/composables/useAuthRedirect.js";

export default defineNuxtRouteMiddleware((to) => {
  const { user } = useUserSession();
  const { getAuthLocation } = useAuthRedirect(to.fullPath);

  if (!user.value) {
    return navigateTo(getAuthLocation());
  }
});
