<template>
  <UiContainer> 
    <UiButton @click="btnHandler">
      {{ $t('auth.log_out') }}
    </UiButton>
  </UiContainer>
</template>

<script setup lang="ts">
import SITE_LINKS from "~/constants/links";

const localeRoute = useLocaleRoute()
const { clear: clearUserSession } = useUserSession()
 
async function btnHandler() {
  await clearUserSession()
  navigateTo(localeRoute({ path: SITE_LINKS.HOME }))
}
</script>

<style scoped></style>