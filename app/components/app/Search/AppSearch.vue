<template>
  <form
    role="search"
    aria-label="Site search"
    class="relative h-[36px] w-[220px]"
  >
    <UiInput
      v-model="searchValue"
      :preset="'search'"
    >
      <template #icon>
        <Search />
      </template>
    </UiInput>
  </form>
</template>

<script lang="ts" setup>
import Search from "~/components/ui/Icon/icons/Search.vue";

const searchValue = shallowRef("");
</script>

<style scoped></style>
