<template>
  <Teleport to="body">
    <div class="selection_actions_host">
      <UiDropdown
        class="selection_dropdown"
        v-model:open="open"
        :is-loading="props.isLoading"
      >
        <template #trigger="{ open: isOpen, panelId, toggle }">
          <div
            class="selection_indicator loading_outline"
            :class="[
              `loading_gradient-${activeGradientType}`,
              { pending: props.isLoading },
            ]"
          >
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
              :no-border="true"
              @click="toggle"
            >
              <span class="selected_count">
                {{
                  t("selected", {
                    count: selectedIds.length,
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
                    count: selectedIds.length,
                  })
                }}
              </span>
            </div>

            <UiDivider
              orientation="vertical"
              thickness="--s-1"
            />

            <UiButton
              class="selection_reset"
              data-action-log="selection.reset"
              square
              :aria-label="t('reset')"
              :disabled="props.isLoading"
              :icon="{ icon: 'close' }"
              :no-border="true"
              @click="onReset"
            />
          </div>
        </template>

        <slot></slot>
      </UiDropdown>
    </div>
  </Teleport>
</template>

<i18n
  lang="json"
  src="./SelectionActions.locales.json"
></i18n>

<script
  lang="ts"
  setup
>
import { storeToRefs } from "pinia";
import { computed } from "vue";
import { useI18n } from "#imports";

import type { SelectionActionsProps } from "./types.js";

import useSelectionStore from "~/stores/selection/index.js";

import useLoadingGradient from "~/composables/useLoadingGradient.ts";

import UiButton from "~/components/ui/Button/UiButton.vue";
import UiDivider from "~/components/ui/Divider/UiDivider.vue";
import UiDropdown from "~/components/ui/Dropdown/UiDropdown.vue";

const props = withDefaults(defineProps<SelectionActionsProps>(), {
  isLoading: false,
});

const { t } = useI18n({
  useScope: "local",
});
const selectionStore = useSelectionStore();
const { selectedIds } = storeToRefs(selectionStore);

const open = defineModel<boolean>("open", {
  default: false,
});

const slots = defineSlots<{
  default?: () => unknown;
}>();
const hasActions = computed(() => slots.default !== undefined);
const activeGradientType = useLoadingGradient(() => true);

/**
 * Close the actions and end the shared selection session.
 */
function onReset() {
  if (props.isLoading) {
    return;
  }

  open.value = false;
  selectionStore.reset();
}
</script>

<style scoped>
.selection_actions_host {
  position: fixed;
  top: calc(var(--header-size) + var(--s-3));
  right: var(--s-3);
  left: var(--s-3);
  z-index: var(--z-sticky);

  width: var(--s-18);
  max-width: calc(100vw - var(--s-3) - var(--s-3));
  margin-inline: auto;
}

.selection_dropdown {
  width: 100%;
}

.selection_indicator {
  --loader-outline-offset: var(--s-1);

  position: relative;

  display: flex;
  align-items: stretch;

  box-sizing: border-box;
  width: 100%;
  max-width: 100%;
  background-color: var(--plt-neutral-bg-hover);

  cursor: default;
  border: var(--s-1) solid var(--plt-neutral-border-default);
  border-radius: var(--br-1);

  &.pending {
    cursor: wait;
  }
}

.selection_toggle {
  flex: 1 1 auto;
  min-width: 0;
  width: auto;
  background-color: var(--plt-neutral-bg-hover);
  border-radius: var(--br-1) var(--s-0) var(--s-0) var(--br-1);

  .selected_count {
    overflow: hidden;
    text-overflow: ellipsis;
  }
}

.selection_summary {
  display: flex;
  align-items: center;

  min-height: var(--s-13);
  padding-inline: var(--s-6);

  @media (width >= 48rem) {
    min-height: var(--s-16);
  }
}

.selection_reset {
  flex-shrink: 0;
  background-color: var(--plt-neutral-bg-hover);
  border-radius: var(--s-0) var(--br-1) var(--br-1) var(--s-0);
}
</style>
