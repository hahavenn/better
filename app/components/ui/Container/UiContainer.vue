<template>
  <component
    class="ui_container"
    :is="props.as"
    :aria-busy="isLoading"
    :class="[
      props.attachedTo,
      {
        loading: isLoading,
        [`gradient-${activeGradientType}`]: isLoading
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
        isLoading ? $t("common.loading") : ""
      }}</span
    >
  </component>
</template>

<script
  lang="ts"
  setup
>
import { computed, onMounted, provide, shallowRef } from "vue";

import type {
  UiContainerGradientType,
  UiContainerLoadingOptions,
  UiContainerProps,
} from "./types.js";

import { UiContainerLoadingKey } from "./provideInject.js";

/**
 * All gradient variants the outline can use
 */
const GRADIENT_TYPES: UiContainerGradientType[] = [
  0,
  1,
  2,
  3,
  4,
  5,
  6,
  7,
  8,
  9,
  10,
  11,
];

const props = withDefaults(defineProps<UiContainerProps>(), {
  as: "div",
});

/**
 * Random gradient variant picked when `gradientType` is not passed
 *
 * @description
 * Chosen on the client after mount: the server renders the default `0`, so
 * the random value cannot cause a hydration mismatch
 */
const randomGradientType = shallowRef<UiContainerGradientType>(0);

onMounted(() => {
  if (props.gradientType !== undefined) {
    return;
  }

  const index = Math.floor(Math.random() * GRADIENT_TYPES.length);
  randomGradientType.value = GRADIENT_TYPES[index] ?? 0;
});

/**
 * Gradient variant of the outline actually rendered
 */
const activeGradientType = computed(
  () => props.gradientType ?? randomGradientType.value,
);

/**
 * A single loading operation registered by a descendant component
 */
type LoadingOperation = {
  blocking: boolean;
};

/**
 * Operations registered by descendant components through `useContainerLoading`
 *
 * @description
 * Each operation is kept by reference, so releasing one removes exactly its
 * own operation — overlapping operations never stop each other
 */
const activeOperations = shallowRef<LoadingOperation[]>([]);

/**
 * Loading state of the container: the `isLoading` prop or any registered
 * operation
 */
const isLoading = computed(
  () => props.isLoading || activeOperations.value.length > 0,
);

/**
 * Whether the container content must be blocked from interaction
 *
 * @description
 * The `isLoading` prop always blocks; a registered operation blocks only when
 * it is blocking (`blocking: true`, the default)
 */
const isBlocking = computed(
  () =>
    props.isLoading ||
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
  const operation: LoadingOperation = {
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
/* Animated custom property: rotates the outline gradient */
@property --loader-angle {
  syntax: "<angle>";
  inherits: false;
  initial-value: 0deg;
}

.ui_container {
  --bg-color-light: #f0f0f0;
  --bg-color-dark: #272727;

  --bg-color: var(--bg-color-light);

  position: relative;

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

  /* Generates no box: the slot children remain flex items of the container */
  .content {
    display: contents;
  }

  &.loading {
    --loader-outline-width: var(--s-2);

    /* The content is `inert` while loading, so pointer events fall through to
       the container itself and the wait cursor covers the whole area */
    cursor: wait;

    /* Outer glow of the outline colors, enabled together with the loading
       state: `box-shadow` never affects the layout */
    box-shadow:
      0 0 var(--s-3) var(--s-0)
      color-mix(in srgb, var(--loader-color-1) 55%, transparent),
      0 0 var(--s-6) var(--s-1)
      color-mix(in srgb, var(--loader-color-2) 35%, transparent);

    /* The outline is an absolutely positioned masked ring, so the container
       keeps its size and nothing shifts in the layout */
    &::after {
      content: "";

      position: absolute;
      inset: 0;

      box-sizing: border-box;
      padding: var(--loader-outline-width);

      background: conic-gradient(
        from var(--loader-angle),
        var(--loader-color-1),
        var(--loader-color-2),
        var(--loader-color-1)
      );

      border-radius: inherit;

      /* Two solid masks: the content-box one is excluded from the full-size
         one, leaving only the ring of `--loader-outline-width` along the
         container contour */
      -webkit-mask:
        linear-gradient(#000 0 0) content-box,
        linear-gradient(#000 0 0);
      -webkit-mask-composite: xor;
      mask:
        linear-gradient(#000 0 0) content-box,
        linear-gradient(#000 0 0);
      mask-composite: exclude;

      pointer-events: none;

      animation: ui_container_loading 1.5s linear infinite;

      @media (prefers-reduced-motion: reduce) {
        animation: none;
      }
    }
  }

  /* Gradient variants: each one mixes two project palette colors that sit
     far apart in the spectrum so they stay distinguishable from each other */
  &.gradient-0 {
    --loader-color-1: var(--plt-azure-border-default);
    --loader-color-2: var(--plt-violet-border-default);
  }
  &.gradient-1 {
    --loader-color-1: var(--plt-cyan-border-default);
    --loader-color-2: var(--plt-red-border-default);
  }
  &.gradient-2 {
    --loader-color-1: var(--plt-lime-border-default);
    --loader-color-2: var(--plt-vermilion-border-default);
  }
  &.gradient-3 {
    --loader-color-1: var(--plt-yellow-border-default);
    --loader-color-2: var(--plt-blue-border-default);
  }
  &.gradient-4 {
    --loader-color-1: var(--plt-green-border-default);
    --loader-color-2: var(--plt-orange-border-default);
  }
  &.gradient-5 {
    --loader-color-1: var(--plt-indigo-border-default);
    --loader-color-2: var(--plt-magenta-border-default);
  }
  &.gradient-6 {
    --loader-color-1: var(--plt-green-border-default);
    --loader-color-2: var(--plt-violet-border-default);
  }
  &.gradient-7 {
    --loader-color-1: var(--plt-cyan-border-default);
    --loader-color-2: var(--plt-orange-border-default);
  }
  &.gradient-8 {
    --loader-color-1: var(--plt-azure-border-default);
    --loader-color-2: var(--plt-magenta-border-default);
  }
  &.gradient-9 {
    --loader-color-1: var(--plt-amber-border-default);
    --loader-color-2: var(--plt-indigo-border-default);
  }
  &.gradient-10 {
    --loader-color-1: var(--plt-red-border-default);
    --loader-color-2: var(--plt-azure-border-default);
  }
  &.gradient-11 {
    --loader-color-1: var(--plt-yellow-border-default);
    --loader-color-2: var(--plt-violet-border-default);
  }
}

@keyframes ui_container_loading {
  to {
    --loader-angle: 360deg;
  }
}
</style>

<style>
main > .ui_container {
  flex-grow: 1;
}
</style>
