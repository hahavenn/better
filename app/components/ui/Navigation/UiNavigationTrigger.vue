<template>
  <UiButton
    class="ui_navigation_trigger"
    :aria-controls="props.panelId"
    :aria-expanded="props.open"
    :content-align="'left'"
    v-bind="
      props.icon
        ? {
            icon: props.icon,
          }
        : {}
    "
    :is-loading="props.isLoading"
  >
    <span class="trigger_label"><slot></slot></span>

    <UiIcon
      class="navigation_expand"
      v-if="!props.isLoading"
      :icon="props.open ? 'collapse' : 'expand'"
      :scale="0.8"
    />
  </UiButton>
</template>

<script
  lang="ts"
  setup
>
import type { VNode } from "vue";

import type { UiNavigationTriggerProps } from "./types.js";

import UiButton from "~/components/ui/Button/UiButton.vue";
import UiIcon from "~/components/ui/Icon/UiIcon.vue";

const props = withDefaults(defineProps<UiNavigationTriggerProps>(), {
  isLoading: false,
});
defineSlots<{
  default: () => VNode[];
}>();
</script>

<style scoped>
.ui_navigation_trigger {
  @media (prefers-color-scheme: light) {
    &:not(:disabled, .active, :active, :focus-visible) {
      --ui-button-icon-color: var(--ui-button-icon-surface);

      background-color: var(--surface-default);
      color: var(--ui-button-text-surface);

      @media (hover: hover) {
        &:hover {
          --ui-button-icon-color: var(--ui-button-icon-hover);

          background-color: var(--ui-button-bg-hover);
          color: var(--ui-button-text-hover);
        }
      }
    }
  }
}

.ui_navigation_trigger.ui_button {
  min-width: 0;
  padding-inline: var(--s-6);

  .trigger_label {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .navigation_expand {
    flex-shrink: 0;
    margin-inline-start: auto;

    & :deep(svg) {
      fill: currentColor !important;
    }
  }
}

.ui_navigation_trigger :deep(.content) {
  width: 100%;
  min-width: 0;
}
</style>
