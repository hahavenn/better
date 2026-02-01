<template>
  <div
    class="ui_container"
    :class="[
      props.attachedTo,
    ]"
  >
    <slot></slot>
  </div>
</template>

<script setup lang="ts">
const props = withDefaults(defineProps<{
  /**
   * Which side of parent component container is attached to
   */
  attachedTo?: "left" | "top" | "right" | "bottom";
}>(), {});
</script>

<style scoped>
.ui_container {
  padding: var(--s-7);
  border-radius: var(--s-7);

  display: flex;
  flex-direction: column;

  width: 100%;

  --bg-color: #f6f6f6;
  @media (prefers-color-scheme: dark) {
    --bg-color: #272727;
  }

  border: var(--s-1) solid var(--plt-neutral-border-default);
  background-color: var(--bg-color);

  &.left {
    border-radius: var(--s-0) var(--s-7) var(--s-7) var(--s-0);
    border-left-width: var(--s-0);
  }
  &.right {
    border-radius: var(--s-7) var(--s-0) var(--s-0) var(--s-7);
    border-right-width: var(--s-0);
  }
  &.top {
    border-radius: var(--s-0) var(--s-0) var(--s-7) var(--s-7);
    border-top-width: var(--s-0);
  }
  &.bottom {
    border-radius: var(--s-7) var(--s-7) var(--s-0) var(--s-0);
    border-bottom-width: var(--s-0);
  }
}
</style>

<style>
main > .ui_container {
  flex-grow: 1;
}
</style>