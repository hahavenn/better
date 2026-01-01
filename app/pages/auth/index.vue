<template>
  <UiContainer :fullPageAvailable="true">
    <div>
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

<style scoped>
div {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;

  height: 100%;
  width: 100%;
}
</style>
