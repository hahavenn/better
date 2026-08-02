<template>
  <UiButton @click="btnHandler">
    {{ $t('auth.log_out') }}
  </UiButton>
</template>

<script
  lang="ts"
  setup
>
import { useLocaleRoute, useUserSession } from "#imports";

import PATHS from "~/constants/app/paths";

import { navigateTo } from "#app";

const localeRoute = useLocaleRoute();
const { clear: clearUserSession } = useUserSession();

async function btnHandler() {
  await clearUserSession();
  navigateTo(
    localeRoute({
      path: PATHS.HOME,
    }),
  );
}
</script>

<style scoped></style>
