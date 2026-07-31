<template>
  <form
    role="search"
    aria-label="Site search"
  >
    <UiInput
      v-model="searchValue"
      :placeholder="'Search'"
      :button="{
        type: 'submit'
      }"
      :label="'Search'"
      :size="'--s-13'"
    >
      <template #icon>
        <UiIcon
          :icon="'search'"
        />
      </template>
    </UiInput>
  </form>
</template>

<script lang="ts" setup>
import { shallowRef } from 'vue';

const searchValue = shallowRef("");
</script>

<style scoped>
form {
  height: var(--s-13);
  width: 30%;
}
</style>
