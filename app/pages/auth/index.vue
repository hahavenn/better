<template>
  <UiContainer :fullPageAvailable="true">
    <div class="flex h-full w-full flex-col items-center justify-center">
      <h1>Authorization</h1>
      <form>
        <UiInput v-model="login" />
      </form>
    </div>
  </UiContainer>
</template>

<script lang="ts" setup>
const login = shallowRef("");
/** @todo check if passord input type exists */
const password = shallowRef("");
</script>

<style scoped></style>
