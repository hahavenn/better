<template>
  <search aria-label="Site search">
    <UiInput
      v-model="searchValue"
      :button="{
        type: 'submit'
      }"
      :label="'Search'"
      :placeholder="'Search'"
      :size="'--s-13'"
    >
      <template #icon>
        <UiIcon :icon="'search'" />
      </template>
    </UiInput>
  </search>
</template>

<script
  lang="ts"
  setup
>
import { shallowRef } from "vue";

const searchValue = shallowRef("");
</script>

<style scoped>
form {
  width: 30%;
  height: var(--s-13);
}
</style>
