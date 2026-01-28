<template>
  <UiContainer :fullPageAvailable="true"> 
    <UiButton @click="btnHandler">
      Logout
    </UiButton>
  </UiContainer>
</template>

<script setup lang="ts">
import SITE_LINKS from "~/constants/links";

import UiContainer from "~/components/ui/Container/UiContainer.vue";

const { clear: clearUserSession } = useUserSession()
 
async function btnHandler() {
  await clearUserSession()
  await navigateTo(SITE_LINKS.HOME)
}
</script>

<style scoped></style>
