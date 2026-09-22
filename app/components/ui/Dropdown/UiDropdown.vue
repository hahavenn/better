<template>
  <div
    class="ui_dropdown"
    ref="rootRef"
  >
    <slot
      name="trigger"
      :open="open"
      :toggle="toggle"
    ></slot>

    <div
      class="dropdown_panel"
      v-if="open"
      :class="[props.align]"
    >
      <slot></slot>
    </div>
  </div>
</template>

<script
  lang="ts"
  setup
>
import { shallowRef, useTemplateRef } from "vue";
import { onClickOutside, useEventListener } from "#imports";

import type { UiDropdownProps } from "./types.js";

const props = withDefaults(defineProps<UiDropdownProps>(), {
  outsideClose: true,
  align: "left",
});

const rootRef = useTemplateRef<HTMLElement>("rootRef");

const open = shallowRef(false);

const panelMaxWidth = shallowRef("var(--s-18)");

/**
 * Recalculate the dropdown panel max width so it never overflows the viewport
 *
 * @description
 * Caps it at `var(--s-18)` — the panel can only shrink below it,
 * never grow above. For `left` alignment the available space is measured
 * from the root left edge to the viewport right border, for `right`
 * alignment — from the viewport left border to the root right edge.
 * A `var(--s-2)` gap is kept between the panel and the viewport border
 */
function updatePanelMaxWidth() {
  const rootRect = rootRef.value?.getBoundingClientRect();

  if (!rootRect) {
    return;
  }

  const available =
    props.align === "right"
      ? rootRect.right
      : window.innerWidth - rootRect.left;

  panelMaxWidth.value = `min(var(--s-18), calc(${available}px - var(--s-2)))`;
}

/**
 * Toggle the dropdown panel visibility
 */
function toggle() {
  if (!open.value) {
    updatePanelMaxWidth();
  }

  open.value = !open.value;
}

/**
 * Close the dropdown on Esc
 *
 * @param event - Keydown event on the document
 */
function onKeydown(event: KeyboardEvent) {
  if (event.key === "Escape" && open.value) {
    open.value = false;
  }
}
useEventListener(document, "keydown", onKeydown);

// Recalculate only while the panel is open — no calculations when closed
useEventListener(globalThis, "resize", () => {
  if (open.value) {
    updatePanelMaxWidth();
  }
});

onClickOutside(rootRef, () => {
  if (props.outsideClose) {
    open.value = false;
  }
});

defineExpose({
  toggle,
});
</script>

<style scoped>
.ui_dropdown {
  position: relative;

  display: block;

  width: fit-content;
}

.dropdown_panel {
  position: absolute;
  top: calc(100% + var(--s-2));
  z-index: var(--z-header);

  width: max-content;
  min-width: var(--s-19);
  max-width: v-bind(panelMaxWidth);
  padding: var(--s-3);
  background-color: var(--plt-neutral-bg-default);

  border: var(--s-1) solid var(--plt-neutral-border-default);
  border-radius: var(--br-1);
  box-shadow: var(--shadow-1);

  display: flex;
  flex-direction: column;
  gap: var(--s-3);

  &.left {
    left: var(--s-0);
  }

  &.right {
    right: var(--s-0);
  }
}
</style>
