<template>
  <Transition :name="transitionName">
    <slot></slot>
  </Transition>
</template>

<script
  lang="ts"
  setup
>
import { computed } from "vue";

const props = withDefaults(
  defineProps<{
    /**
     * Animate the leave phase as well: the element fades out instead of being
     * removed instantly
     */
    leave?: boolean;
  }>(),
  {
    leave: false,
  },
);

/**
 * Transition name: the enter-only mode (default) uses `ui_transition_fade_in`,
 * the full fade (`leave` prop) uses `ui_transition_fade`
 */
const transitionName = computed(() =>
  props.leave ? "ui_transition_fade" : "ui_transition_fade_in",
);
</script>

<!--
  The transition classes are global on purpose: `<Transition>` applies them to
  the element coming from the slot, which is out of this component's scope (a
  scoped rule would not match it — the element is the parent's)
-->
<style>
.ui_transition_fade_in-enter-active,
.ui_transition_fade-enter-active {
  transition: var(--transition__fade);
}

.ui_transition_fade_in-enter-from,
.ui_transition_fade-enter-from {
  opacity: 0;
}

/* The enter-only mode removes the element instantly — without `transition: none`
   the global `* { transition: all 0.15s }` would delay the removal */
.ui_transition_fade_in-leave-active {
  transition: none;
}

.ui_transition_fade-leave-active {
  transition: var(--transition__fade);
}

.ui_transition_fade-leave-to {
  opacity: 0;
  pointer-events: none;
}

@media (prefers-reduced-motion: reduce) {
  .ui_transition_fade_in-enter-active,
  .ui_transition_fade-enter-active,
  .ui_transition_fade-leave-active {
    transition: none;
  }
}
</style>
