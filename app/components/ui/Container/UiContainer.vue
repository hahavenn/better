<template>
  <component
    class="ui_container"
    :is="props.as"
    :class="[
      props.attachedTo
    ]"
    :style="{
      height: props.fullHeight ? '100%':'',
      padding: props.padding
    }"
  >
    <slot></slot>
  </component>
</template>

<script
  lang="ts"
  setup
>
import type { UiContainerProps } from "./types.js";

const props = withDefaults(defineProps<UiContainerProps>(), {
  as: "div",
});
</script>

<style scoped>
.ui_container {
  --bg-color-light: #f0f0f0;
  --bg-color-dark: #272727;

  --bg-color: var(--bg-color-light);

  display: flex;
  flex-direction: column;

  width: 100%;
  padding: var(--s-7);
  background-color: var(--bg-color);

  border: none;
  border-radius: var(--br-3);

  @media (prefers-color-scheme: dark) {
    --bg-color: var(--bg-color-dark);
  }

  &.left {
    border-radius: var(--s-0) var(--br-3) var(--br-3) var(--s-0);
  }
  &.right {
    border-radius: var(--br-3) var(--s-0) var(--s-0) var(--br-3);
  }
  &.top {
    border-radius: var(--s-0) var(--s-0) var(--br-3) var(--br-3);
  }
  &.bottom {
    border-radius: var(--br-3) var(--br-3) var(--s-0) var(--s-0);
  }
}
</style>

<style>
main > .ui_container {
  flex-grow: 1;
}
</style>
