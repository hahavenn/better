<template>
  <UiContainer> 
    <UiButton @click="btnHandler">
      Logout
    </UiButton>
  </UiContainer>
</template>

<script setup lang="ts">
import SITE_LINKS from "~/constants/links";

const { clear: clearUserSession } = useUserSession()
 
async function btnHandler() {
  await clearUserSession()
  await navigateTo(SITE_LINKS.HOME)
}
</script>

<style scoped></style>