<template>
  <UiContainer> 
    <UiButton @click="btnHandler">
      {{ $t('auth.log_out') }}
    </UiButton>
  </UiContainer>
</template>

<script setup lang="ts">
import { useLocaleRoute, useUserSession } from "#imports";
import { navigateTo } from "#app";

import PATHS from "~/constants/app/paths";

const localeRoute = useLocaleRoute()
const { clear: clearUserSession } = useUserSession()
 
async function btnHandler() {
  await clearUserSession()
  navigateTo(localeRoute({ path: PATHS.HOME }))
}
</script>

<style scoped></style>