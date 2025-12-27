<template>
  <form
    role="search"
    aria-label="Site search"
    class="relative h-[2.25rem] w-[14rem]"
  >
    <UiInput
      v-model="searchValue"
      :preset="'search'"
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
const searchValue = shallowRef("");
</script>

<style scoped></style>
