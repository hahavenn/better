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

/**
 * Toggle the dropdown panel visibility
 */
function toggle() {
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
  max-width: var(--s-18);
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
