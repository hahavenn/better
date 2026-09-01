<template>
  <div
    class="ui_container"
    :class="[
      props.attachedTo,
    ]"
    :style="{
      height: props.fullHeight ? '100%':''
    }"
  >
    <slot></slot>
  </div>
</template>

<script
  lang="ts"
  setup
>
const props = defineProps<{
  /**
   * Which side of parent component container is attached to
   */
  attachedTo?: "left" | "top" | "right" | "bottom";

  /**
   * Should container be full height of parent
   */
  fullHeight?: boolean;
}>();
</script>

<style scoped>
.ui_container {
  --bg-color: #f6f6f6;

  display: flex;
  flex-direction: column;

  width: 100%;
  padding: var(--s-7);
  background-color: var(--bg-color);

  border: var(--s-1) solid var(--plt-neutral-border-default);
  border-radius: var(--s-7);
  @media (prefers-color-scheme: dark) {
    --bg-color: #272727;
  }

  &.left {
    border-left-width: var(--s-0);
    border-radius: var(--s-0) var(--s-7) var(--s-7) var(--s-0);
  }
  &.right {
    border-right-width: var(--s-0);
    border-radius: var(--s-7) var(--s-0) var(--s-0) var(--s-7);
  }
  &.top {
    border-top-width: var(--s-0);
    border-radius: var(--s-0) var(--s-0) var(--s-7) var(--s-7);
  }
  &.bottom {
    border-bottom-width: var(--s-0);
    border-radius: var(--s-7) var(--s-7) var(--s-0) var(--s-0);
  }
}
</style>

<style>
main > .ui_container {
  flex-grow: 1;
}
</style>
