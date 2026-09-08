<template>
  <component
    class="ui_container"
    :is="props.as"
    :class="[
      props.attachedTo,
      {
        transparent_border: props.transparentBorder,
        transparent_background: props.transparentBackground,
        hover_styling: props.hoverStyling
      },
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
  --bg-color-light: #f6f6f6;
  --bg-color-dark: #272727;

  --bg-color: var(--bg-color-light);

  display: flex;
  flex-direction: column;

  width: 100%;
  padding: var(--s-7);
  background-color: var(--bg-color);

  border: var(--s-1) solid var(--plt-neutral-border-default);
  border-radius: var(--s-7);

  @media (prefers-color-scheme: dark) {
    --bg-color: var(--bg-color-dark);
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

  &.transparent_border {
    border-color: transparent;
  }

  &.transparent_background {
    --bg-color: transparent;
  }

  &.hover_styling {
    @media (hover: hover) {
      &:hover {
        --bg-color: var(--bg-color-light);
        border-color: var(--plt-neutral-border-default);

        @media (prefers-color-scheme: dark) {
          --bg-color: var(--bg-color-dark);
        }
      }
    }
  }
}
</style>

<style>
main > .ui_container {
  flex-grow: 1;
}
</style>
