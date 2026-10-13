<template>
  <div
    class="ui_container"
    :aria-busy="isVisualLoading"
    :class="[
      props.attachedTo,
      {
        loading: isVisualLoading,
        loading_outline: isVisualLoading,
        [`loading_gradient-${activeGradientType}`]: isVisualLoading,
        with_border: props.withBorder
      }
    ]"
    :style="{
      height: props.fullHeight ? '100%':'',
      padding: props.padding
    }"
  >
    <!-- Wrapper only hosts `inert`; `display: contents` generates no box, so
         the slot children stay flex items of the container and the layout
         does not change -->
    <div
      class="content"
      :inert="isBlocking"
    >
      <slot></slot>
    </div>

    <!-- Always in the DOM, so the text change is actually announced by
         screen readers when the loading state starts -->
    <span
      class="a11y_visible"
      role="status"
      >{{
        isVisualLoading ? $t("common.loading") : ""
      }}</span
    >
  </div>
</template>

<script
  lang="ts"
  setup
>
import { computed, provide, shallowRef, type UnwrapRef } from "vue";

import type { UiContainerLoadingOptions, UiContainerProps } from "./types.js";

import { LOADING_MIN_DURATION } from "~/constants/loading/minDuration.ts";

import useLoadingGradient from "~/composables/useLoadingGradient.ts";
import useMinLoadingDuration from "~/composables/useMinLoadingDuration.ts";

import { UiContainerLoadingKey } from "./provideInject.js";

const props = withDefaults(defineProps<UiContainerProps>(), {
  blocking: true,
});

/**
 * Operations registered by descendant components through `useContainerLoading`
 *
 * @description
 * Each operation is kept by reference, so releasing one removes exactly its
 * own operation — overlapping operations never stop each other
 */
const activeOperations = shallowRef<
  {
    blocking: boolean;
  }[]
>([]);

/**
 * Loading state of the container: the `isLoading` prop or any registered
 * operation
 */
const isLoading = computed(
  () => props.isLoading || activeOperations.value.length > 0,
);

/**
 * Loading state actually shown by the outline
 *
 * @description
 * `isLoading` held for at least `LOADING_MIN_DURATION`, so a request that
 * resolves instantly still produces a visible outline instead of a one-frame
 * flicker. Only the visual signal is held — blocking (`inert`) and the
 * `isLoading` exposed to descendants follow the raw state and stop right away
 */
const isVisualLoading = useMinLoadingDuration(isLoading, LOADING_MIN_DURATION);

/**
 * Random gradient variant re-picked on every load, used when `gradientType`
 * is not passed
 *
 * @description
 * Picked on the client: the server renders the default `0`, so the random
 * value cannot cause a hydration mismatch. The source is `isVisualLoading` —
 * the state the outline itself follows — so a fresh variant is already in
 * place when the outline appears
 */
const randomGradientType = useLoadingGradient(() => isVisualLoading.value);

/**
 * Gradient variant of the outline actually rendered
 */
const activeGradientType = computed(
  () => props.gradientType ?? randomGradientType.value,
);

/**
 * Whether the container content must be blocked from interaction
 *
 * @description
 * The `isLoading` prop blocks only when `blocking` is on (`true` by default);
 * a registered operation blocks only when it is blocking (`blocking: true`,
 * the default)
 */
const isBlocking = computed(
  () =>
    (props.isLoading && props.blocking) ||
    activeOperations.value.some((operation) => operation.blocking),
);

/**
 * Register a loading operation and get a function that stops it
 *
 * @description
 * Prefer `track` — it stops the operation automatically
 *
 * @param options - Operation options
 * @return Function that stops the registered operation
 */
function start(options: UiContainerLoadingOptions = {}) {
  const operation: UnwrapRef<typeof activeOperations>[number] = {
    blocking: options.blocking ?? true,
  };

  activeOperations.value = [
    ...activeOperations.value,
    operation,
  ];

  return function release() {
    activeOperations.value = activeOperations.value.filter(
      (activeOperation) => activeOperation !== operation,
    );
  };
}

/**
 * Run an async operation while the container shows the loading state
 *
 * @description
 * The operation is stopped in `finally`, so a rejected operation never leaves
 * the outline hanging
 *
 * @template T - Result type of the operation
 * @param operation - Async operation to run
 * @param options - Operation options
 * @return Result of the operation
 */
async function track<T>(
  operation: () => Promise<T>,
  options: UiContainerLoadingOptions = {},
): Promise<T> {
  const release = start(options);

  try {
    return await operation();
  } finally {
    release();
  }
}

provide(UiContainerLoadingKey, {
  isLoading,
  start,
  track,
});
</script>

<style scoped>
.ui_container {
  --bg-color-light: #f0f0f0;
  --bg-color-dark: #272727;

  --bg-color: var(--bg-color-light);
  --loader-outline-offset: var(--s-1);

  position: relative;

  display: flex;
  flex-direction: column;

  width: 100%;
  padding: var(--s-7);
  background-color: var(--bg-color);

  border: var(--s-1) solid var(--bg-color);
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

  &.with_border {
    border-color: var(--plt-neutral-border-default);

    &.left {
      border-left-color: var(--bg-color);
    }
    &.right {
      border-right-color: var(--bg-color);
    }
    &.top {
      border-top-color: var(--bg-color);
    }
    &.bottom {
      border-bottom-color: var(--bg-color);
    }
  }

  /* Generates no box: the slot children remain flex items of the container */
  .content {
    display: contents;
  }

  /* The gradient ring itself is shared (see `app/assets/loading/index.css`) —
     only the glow of the outline colors is container-specific. The content is
     `inert` while loading, so pointer events fall through to the container
     itself and the shared `wait` cursor covers the whole area. The outline is
     held for at least `LOADING_MIN_DURATION` after loading, so the cursor
     outlives the block by that hold */
  &.loading {
    box-shadow:
      0 0 var(--s-3) var(--s-0)
      color-mix(in srgb, var(--loader-color-1) 55%, transparent),
      0 0 var(--s-6) var(--s-1)
      color-mix(in srgb, var(--loader-color-2) 35%, transparent);
  }
}
</style>

<style>
/*
  Descendant, not direct child: a page may wrap its content in a single root
  element (required for the page transition), so the container can be nested
*/
main .ui_container {
  flex-grow: 1;
}
</style>
