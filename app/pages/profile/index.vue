<template>
  <UiButton
    data-action-log="auth.logout"
    :is-loading="isLoggingOut"
    @click="logoutHandler"
  >
    {{ $t("auth.log_out") }}
  </UiButton>
</template>

<script
  lang="ts"
  setup
>
import { shallowRef } from "#imports";

import logout from "~/utils/user/logout.js";

/**
 * Whether the logout request is in flight
 *
 * @description
 * Puts the logout button into the loading state (loader, native `disabled`,
 * wait cursor) and blocks repeated clicks until the session is cleared and
 * the redirect is started
 */
const isLoggingOut = shallowRef(false);

/**
 * Clear the session and redirect to the home page
 *
 * @description
 * The button stays loading until the redirect happens — the page is left
 * right after, so the flag is never reset
 */
async function logoutHandler() {
  if (isLoggingOut.value) {
    return;
  }

  isLoggingOut.value = true;

  await logout();
}
</script>

<style scoped></style>
