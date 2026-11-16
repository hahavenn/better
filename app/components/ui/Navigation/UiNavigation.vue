<template>
  <nav
    class="ui_navigation"
    :aria-busy="props.isNavigating"
    :aria-label="props.label"
    :inert="props.isNavigating"
  >
    <ul class="navigation_items">
      <slot></slot>
    </ul>
  </nav>
</template>

<script
  lang="ts"
  setup
>
import { computed, provide } from "vue";
import type { RouteLocationRaw } from "vue-router";

import type { UiNavigationProps } from "./types.js";

import { UiNavigationKey, UiNavigationNestedKey } from "./provideInject.js";

const props = defineProps<UiNavigationProps>();
const emit = defineEmits<{
  navigate: [
    destination: RouteLocationRaw,
  ];
}>();

provide(UiNavigationKey, {
  isNavigating: computed(() => props.isNavigating ?? false),
  navigate: (destination) => emit("navigate", destination),
});
provide(UiNavigationNestedKey, false);
</script>

<style scoped>
.ui_navigation {
  width: 100%;

  .navigation_items {
    display: flex;
    flex-direction: column;
    gap: var(--s-3);
    padding: 0;
    margin: 0;
    list-style: none;
  }
}
</style>
