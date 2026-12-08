<template>
  <div
    class="dialog_actions"
    ref="actionsRef"
    :class="{
      column: !isMobile && props.direction === 'column',
      stacked,
    }"
  >
    <template
      v-for="slotName in slotOrder"
      :key="slotName"
    >
      <slot :name="slotName" />
    </template>
  </div>
</template>

<script
  lang="ts"
  setup
>
import { computed, nextTick, useTemplateRef, watch } from "vue";
import { useMediaQuery, useWindowSize } from "#imports";

import type { UiDialogActionsProps, UiDialogActionsSlots } from "./types.js";

const props = withDefaults(defineProps<UiDialogActionsProps>(), {
  direction: "row",
});
defineSlots<UiDialogActionsSlots>();

const actionsRef = useTemplateRef<HTMLElement>("actionsRef");
const isMobile = useMediaQuery("(width < 48rem)");
const { height } = useWindowSize({
  type: "visual",
});
const stacked = computed(() => {
  const rem = actionsRef.value
    ? Number.parseFloat(
        getComputedStyle(actionsRef.value.ownerDocument.documentElement)
          .fontSize,
      )
    : 16;
  return isMobile.value && height.value >= 32 * rem;
});
const slotOrder = computed(() =>
  stacked.value || (!isMobile.value && props.direction === "column")
    ? ([
        "primary",
        "default",
      ] as const)
    : ([
        "default",
        "primary",
      ] as const),
);

watch(slotOrder, async () => {
  const owner = actionsRef.value?.ownerDocument;
  const active = owner?.activeElement;
  if (!(active instanceof HTMLElement && actionsRef.value?.contains(active))) {
    return;
  }

  await nextTick();

  if (
    active.isConnected &&
    !active.matches(":disabled") &&
    owner?.activeElement === owner?.body
  ) {
    active.focus({
      preventScroll: true,
    });
  }
});
</script>

<style scoped>
.dialog_actions {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  flex-wrap: wrap;
  flex-shrink: 0;
  gap: var(--s-4);
  min-width: 0;

  > :slotted(*) {
    width: auto;
    max-width: 100%;
  }

  &.column {
    flex-direction: column;
    flex-wrap: nowrap;
    align-items: flex-end;
  }

  &.stacked {
    flex-direction: column;
    flex-wrap: nowrap;
    align-items: stretch;

    > :slotted(*) {
      width: 100%;
    }
  }
}
</style>
