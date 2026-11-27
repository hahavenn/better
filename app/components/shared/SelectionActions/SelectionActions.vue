<template>
  <ContextBar
    :close-action-log="props.resetActionLog"
    :close-label="t('reset')"
    :is-loading="props.isLoading"
    :use-thematic-palette="props.useThematicPalette"
    @close="onReset"
  >
    <UiDropdown
      class="selection_dropdown"
      v-model:open="open"
      :is-loading="props.isLoading"
      :use-thematic-palette="props.useThematicPalette"
    >
      <template #trigger="{ open: isOpen, panelId, toggle }">
        <UiButton
          aria-haspopup="true"
          class="selection_toggle"
          v-if="hasActions"
          :aria-controls="panelId"
          :aria-expanded="isOpen"
          :disabled="props.isLoading"
          :icon="{
            icon: isOpen ? 'expand_circle_up' : 'expand_circle_down',
          }"
          :no-background="true"
          :no-border="true"
          :use-thematic-palette="props.useThematicPalette"
          @click="toggle"
        >
          <span class="selected_count">
            {{
              t("selected", {
                count: props.selectedCount,
              })
            }}
          </span>
        </UiButton>

        <div
          class="selection_toggle selection_summary"
          v-else
        >
          <span class="selected_count">
            {{
              t("selected", {
                count: props.selectedCount,
              })
            }}
          </span>
        </div>
      </template>

      <slot></slot>
    </UiDropdown>
  </ContextBar>
</template>

<i18n
  lang="json"
  src="./SelectionActions.locales.json"
></i18n>

<script
  lang="ts"
  setup
>
import { computed, inject, onBeforeUnmount, onMounted } from "vue";
import { useI18n } from "#imports";

import type { SelectionActionsProps } from "./types.js";

import { SelectionActionsDeleteActionRegistrationKey } from "./provideInject.js";

import ContextBar from "~/components/shared/ContextBar/ContextBar.vue";
import UiButton from "~/components/ui/Button/UiButton.vue";
import UiDropdown from "~/components/ui/Dropdown/UiDropdown.vue";

const props = withDefaults(defineProps<SelectionActionsProps>(), {
  isLoading: false,
  useThematicPalette: true,
});

const { t } = useI18n({
  useScope: "local",
});
const open = defineModel<boolean>("open", {
  default: false,
});

const slots = defineSlots<{
  default?: () => unknown;
}>();
const emit = defineEmits<{
  reset: [];
}>();
const hasActions = computed(() => slots.default !== undefined);
const registerDeleteAction = inject(
  SelectionActionsDeleteActionRegistrationKey,
  undefined,
);
let unregisterDeleteAction: (() => void) | undefined;

/**
 * Run the feature-owned delete action when the active selection supports it.
 */
function onDelete() {
  const deleteAction = props.deleteAction;
  if (!deleteAction || props.isLoading || props.selectedCount === 0) {
    return;
  }

  if (props.deleteActionLog) {
    globalThis.betterActionLogger?.add(props.deleteActionLog);
  }
  deleteAction();
}

onMounted(() => {
  unregisterDeleteAction = registerDeleteAction?.(onDelete);
});
onBeforeUnmount(() => {
  unregisterDeleteAction?.();
});

/**
 * Close the actions and ask the owning feature to reset its selection.
 */
function onReset() {
  if (props.isLoading) {
    return;
  }

  open.value = false;
  emit("reset");
}
</script>

<style scoped>
.selection_dropdown {
  flex: 1 1 auto;
  min-width: 0;
  width: 100%;

  .selection_toggle {
    min-width: 0;
    width: 100%;
    border-radius: var(--br-1) var(--s-0) var(--s-0) var(--br-1);

    .selected_count {
      overflow: hidden;
      text-overflow: ellipsis;
    }

    &.selection_summary {
      display: flex;
      align-items: center;

      box-sizing: border-box;
      min-height: var(--s-13);
      padding-inline: var(--s-6);
      background-color: var(--plt-neutral-bg-hover);

      @media (width >= 48rem) {
        min-height: var(--s-16);
      }
    }
  }
}
</style>
