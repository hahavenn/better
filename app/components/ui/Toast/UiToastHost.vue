<template>
  <Teleport to="body">
    <TransitionGroup
      class="ui_toast_host"
      name="ui_toast"
      tag="ul"
    >
      <li
        v-for="toast in visibleToasts"
        :key="toast.id"
      >
        <UiToast
          :description="toast.description"
          :duration="toast.duration"
          :title="toast.title ?? t(`toasts.${toast.type}`)"
          :type="toast.type"
          @close="dismiss(toast.id)"
        />
      </li>
    </TransitionGroup>
  </Teleport>
</template>

<script
  lang="ts"
  setup
>
import { computed } from "vue";
import { useI18n } from "#imports";

import type { Toast } from "~/types/toast/toast.ts";

import useToastsStore from "~/stores/toasts/index.ts";

import UiToast from "./UiToast.vue";

/**
 * Maximum number of toasts rendered at once, the rest wait in the queue
 */
const MAX_TOASTS = 3;

const { t } = useI18n();

const toastsStore = useToastsStore();

/**
 * Toasts to render right now: the head of the queue, capped at `MAX_TOASTS`
 */
const visibleToasts = computed<Toast[]>(() =>
  toastsStore.toasts.slice(0, MAX_TOASTS),
);

function dismiss(id: Toast["id"]) {
  toastsStore.dismiss(id);
}
</script>

<style scoped>
.ui_toast_host {
  position: fixed;
  bottom: calc(var(--s-6) + var(--uploads-panel-height, 0px));
  left: 50%;
  z-index: var(--z-toast);

  display: flex;
  flex-direction: column;
  gap: var(--s-6);

  width: calc(100% - var(--s-12));
  max-width: var(--s-18);

  transform: translateX(-50%);

  > li {
    display: flex;
  }

  @media (width >= 48rem) {
    right: var(--s-6);
    left: auto;

    width: var(--s-18);
    max-width: none;

    transform: none;
  }
}

.ui_toast-enter-active,
.ui_toast-leave-active,
.ui_toast-move {
  transition: var(--transition__toast);
}

.ui_toast-enter-from,
.ui_toast-leave-to {
  opacity: 0;
  transform: translateY(var(--s-5));
}

@media (prefers-reduced-motion: reduce) {
  .ui_toast-enter-active,
  .ui_toast-leave-active,
  .ui_toast-move {
    transition: none;
  }
}
</style>
