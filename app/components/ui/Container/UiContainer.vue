<template>
  <div
    class="rounded-xl border-[1px] border-solid border-neutral-400 bg-neutral-50 p-3 dark:border-neutral-600 dark:bg-neutral-800"
    :class="[
      props.attachedTo
        ? {
            top: 'rounded-tl-none rounded-tr-none rounded-br-xl rounded-bl-xl border-t-0',
            left: 'rounded-tl-none rounded-tr-xl rounded-br-xl rounded-bl-none border-l-0',
            right:
              'rounded-tl-xl rounded-tr-none rounded-br-none rounded-bl-xl border-r-0',
            bottom:
              'rounded-tl-xl rounded-tr-xl rounded-br-none rounded-bl-none border-b-0',
          }[props.attachedTo]
        : '',
      props.responsive ? 'xl:max-w-7xl' : '',
      props.fullHeight ? 'min-h-full' : 'min-h-fit',
      props.fullWidth
        ? 'w-full'
        : props.width !== undefined
          ? `w-[${props.width}rem]`
          : 'w-fit',
      props.grow ? 'grow' : '',
      props.noShrink ? 'shrink-0' : '',
      props.fullPageAvailable ? 'ui-container-full-page h-full w-full' : '',
    ]"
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

<style scoped></style>
