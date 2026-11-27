<template>
  <Teleport to="body">
    <div
      class="context_bar_host"
      data-context-bar
    >
      <div
        class="context_bar loading_outline"
        :aria-busy="props.isLoading"
        :class="[
          `loading_gradient-${activeGradientType}`,
          {
            pending: props.isLoading,
          },
        ]"
      >
        <div class="context_bar_content">
          <slot></slot>
        </div>

        <UiDivider
          orientation="vertical"
          thickness="--s-1"
          :use-thematic-palette="props.useThematicPalette"
        />

        <UiButton
          class="context_bar_close"
          square
          :aria-label="props.closeLabel"
          :data-action-log="props.closeActionLog"
          :disabled="props.isLoading"
          :icon="{
            icon: 'close',
          }"
          :no-background="true"
          :no-border="true"
          :title="props.closeLabel"
          :use-thematic-palette="props.useThematicPalette"
          @click="onClose"
        />
      </div>
    </div>
  </Teleport>
</template>

<script
  lang="ts"
  setup
>
import type { ContextBarProps } from "./types.js";

import useLoadingGradient from "~/composables/useLoadingGradient.ts";

import UiButton from "~/components/ui/Button/UiButton.vue";
import UiDivider from "~/components/ui/Divider/UiDivider.vue";

const props = withDefaults(defineProps<ContextBarProps>(), {
  isLoading: false,
  useThematicPalette: true,
});
const emit = defineEmits<{
  close: [];
}>();
const activeGradientType = useLoadingGradient(() => true);

function onClose() {
  if (!props.isLoading) {
    emit("close");
  }
}
</script>

<style scoped>
.context_bar_host {
  position: fixed;
  top: var(--context-bar-top, calc(var(--header-size) + var(--s-3)));
  right: var(--s-3);
  left: var(--s-3);
  z-index: var(--z-sticky);

  width: var(--s-18);
  max-width: calc(100vw - var(--s-3) - var(--s-3));
  margin-inline: auto;

  .context_bar {
    --loader-outline-offset: var(--s-1);

    position: relative;

    display: flex;
    align-items: stretch;

    box-sizing: border-box;
    width: 100%;
    max-width: 100%;
    background-color: var(--surface-default);

    cursor: default;
    border: var(--s-1) solid var(--plt-neutral-border-default);
    border-radius: var(--br-1);

    &.pending {
      cursor: wait;
    }

    .context_bar_content {
      display: flex;
      flex: 1 1 auto;
      min-width: 0;
      min-height: var(--s-13);

      @media (width >= 48rem) {
        min-height: var(--s-16);
      }
    }

    .context_bar_close {
      flex-shrink: 0;
      border-radius: var(--s-0) var(--br-1) var(--br-1) var(--s-0);
    }
  }
}
</style>
