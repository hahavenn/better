<template>
  <div
    :class="[
      props.attachedTo,
      props.responsive ? 'responsive' :'',
      props.grow ? 'grow' : '',
      props.noShrink ? 'no_shrink' : '',
      props.fullPageAvailable ? 'ui_container_full_page' : '',
    ]"
    :style="{
      minHeight: props.fullHeight ? '100%':'fit-content',
      width: props.fullWidth 
        ? '100%'
        : props.width !== undefined
          ? `${props.width}rem`
          : 'fit-content'
    }"
  >
    <slot></slot>
  </div>
</template>

<script setup lang="ts">
const props = defineProps<{
  /**
   * `height` CSS-property
   *
   * @description
   * Height only set relative to parent element.
   * If `true` -> `height: 100%`
   *
   * @default `fit-content`
   */
  fullHeight?: boolean;

  /**
   * Set `UiContainer` at full size of available page.
   * Only works if `UiContainer` placed as first element in `pages/` components.
   */
  fullPageAvailable?: boolean;

  /**
   * `width: 100%`
   * @default false
   *
   * @description
   * Should not be set with `width`
   */
  fullWidth?: boolean;
  /**
   * Width of container in `rem`
   *
   * @description
   * Should not be set with `fullWidth`
   */
  width?: number;

  /**
   * `flex-grow: 1`
   * @default false
   */
  grow?: boolean;
  /**
   * `flex-shrink: 0`
   * @default false
   */
  noShrink?: boolean;

  /**
   * Does container should be responsive to media-query, used with `attachedTo` combination
   */
  responsive?: boolean;

  /**
   * Which side of parent component container is attached to
   */
  attachedTo?: "left" | "top" | "right" | "bottom";
}>();
</script>

<style scoped>
div {
  border-radius: var(--s-7);
  border: var(--s-1) solid var(--color-neutral-400);
  background-color: var(--color-neutral-50);
  padding: var(--s-7);

  @media (prefers-color-scheme: dark) {
    border-color: var(--color-neutral-600);
    background-color: var(--color-neutral-800);
  }
}

div.left {
  border-radius: var(--s-0) var(--s-7) var(--s-7) var(--s-0);
  border-left-width: var(--s-0);
}
div.right {
  border-radius: var(--s-7) var(--s-0) var(--s-0) var(--s-7);
  border-right-width: var(--s-0);
}
div.top {
  border-radius: var(--s-0) var(--s-0) var(--s-7) var(--s-7);
  border-top-width: var(--s-0);
}
div.bottom {
  border-radius: var(--s-7) var(--s-7) var(--s-0) var(--s-0);
  border-bottom-width: var(--s-0);
}

div.responsive {
  @media (width >= 80rem) {
    max-width: var(--s-15);
  }
}
div.grow {
  flex-grow: 1;
}
div.no_shrink {
  flex-shrink: 0;
}
div.ui_container_full_page {
  height: 100% !important;
  width: 100% !important;
}
</style>

<style>
html:has(.ui_container_full_page),
body:has(.ui_container_full_page),
#__better:has(.ui_container_full_page),
main:has(.ui_container_full_page) {
  height: 100%;
}
</style>