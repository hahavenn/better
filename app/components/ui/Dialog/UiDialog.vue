<template>
  <Teleport to="body">
    <UiTransitionFade leave>
      <!-- biome-ignore lint/a11y/noNoninteractiveElementInteractions: overlay click is an auxiliary way to close the dialog, the dialog is fully operable with keyboard -->
      <!-- biome-ignore lint/a11y/noStaticElementInteractions: overlay click is an auxiliary way to close the dialog, the dialog is fully operable with keyboard -->
      <!-- biome-ignore lint/a11y/useKeyWithClickEvents: overlay click is an auxiliary way to close the dialog, the dialog is fully operable with keyboard -->
      <div
        class="ui_dialog"
        v-if="model"
        :style="viewportStyle"
        @click.self="close"
      >
        <!-- biome-ignore lint/a11y/useAriaPropsSupportedByRole: role is a dynamic prop (dialog / alertdialog), aria-modal is supported by both -->
        <div
          aria-modal="true"
          class="dialog dialog_surface"
          tabindex="-1"
          ref="dialogRef"
          :aria-busy="props.isLoading ? 'true' : undefined"
          :aria-describedby="
            props.hasDescription || hasDescription ? descriptionId : undefined
          "
          :aria-labelledby="titleId"
          :class="{
            fullscreen: isFullscreen,
          }"
          :role="props.role"
          :style="{
            '--dialog-max-width': props.maxWidth,
          }"
        >
          <div class="dialog_header">
            <slot
              name="header"
              :description-id="descriptionId"
              :title-id="titleId"
            />
            <UiDialogCloseButton
              class="dialog_close"
              :action-log="props.closeActionLog"
              :disabled="props.isLoading"
              @click="close"
            />
          </div>
          <UiCustomScroll v-if="slots.default">
            <div
              class="dialog_content"
              :class="{
                fixed_content: !props.scrollable,
              }"
            >
              <slot
                :description-id="descriptionId"
                :title-id="titleId"
              />
            </div>
          </UiCustomScroll>
          <UiDialogActions
            v-if="slots.actions || slots['primary-action']"
            :direction="props.actionsDirection"
          >
            <slot name="actions" />
            <template #primary>
              <slot name="primary-action" />
            </template>
          </UiDialogActions>
        </div>
      </div>
    </UiTransitionFade>
  </Teleport>
</template>

<script
  lang="ts"
  setup
>
import { onBeforeUnmount, provide } from "vue";
import {
  nextTick,
  shallowRef,
  useEventListener,
  useId,
  useTemplateRef,
  watch,
} from "#imports";

import type { UiDialogProps, UiDialogSlots } from "./types.js";

import useDialogLayout from "~/composables/useDialogLayout.ts";

import {
  UiDialogDescriptionIdKey,
  UiDialogTitleIdKey,
} from "./provideInject.js";

import UiCustomScroll from "~/components/ui/CustomScroll/UiCustomScroll.vue";
import UiTransitionFade from "~/components/ui/TransitionFade/UiTransitionFade.vue";
import UiDialogActions from "./UiDialogActions.vue";
import UiDialogCloseButton from "./UiDialogCloseButton.vue";

/**
 * Selector of elements that can receive focus inside the dialog
 */
const FOCUSABLE_SELECTOR = [
  "a[href]",
  "button:not([disabled])",
  "input:not([disabled])",
  "select:not([disabled])",
  "textarea:not([disabled])",
  "[tabindex]:not([tabindex='-1'])",
].join(",");

const props = withDefaults(defineProps<UiDialogProps>(), {
  actionsDirection: "row",
  role: "dialog",
  scrollable: true,
  fullscreen: false,
});

const slots = defineSlots<UiDialogSlots>();

const emit = defineEmits<{
  cancel: [];
}>();

const model = defineModel<boolean>({
  required: true,
});

const { isFullscreen, viewportStyle } = useDialogLayout(
  () => props.fullscreen,
  model,
);

const dialogRef = useTemplateRef<HTMLElement>("dialogRef");

const id = useId();
const titleId = `${id}-title`;
const descriptionId = `${id}-description`;

provide(UiDialogTitleIdKey, titleId);
provide(UiDialogDescriptionIdKey, descriptionId);

const hasDescription = shallowRef(false);

/**
 * Element that was focused before the dialog opened, focus returns to it on close
 */
let previouslyFocused: HTMLElement | null = null;

/**
 * Get focusable elements of the dialog in DOM order
 *
 * @return Focusable elements inside the dialog
 */
function getFocusableElements(): HTMLElement[] {
  const dialog = dialogRef.value;
  if (!dialog) {
    return [];
  }

  return [
    ...dialog.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR),
  ].filter(
    (element) =>
      element.getClientRects().length > 0 &&
      getComputedStyle(element).visibility !== "hidden" &&
      !element.matches(":disabled") &&
      !element.closest("[inert]"),
  );
}

/**
 * Return focus to the opener once, including consumer-owned unmounts.
 */
function restoreFocus() {
  if (previouslyFocused && document.contains(previouslyFocused)) {
    previouslyFocused.focus();
  }
  previouslyFocused = null;
}
onBeforeUnmount(restoreFocus);

/**
 * Close the dialog and notify the parent
 *
 * @description
 * Closing is blocked while the dialog is loading — the pending operation has
 * to stay on screen until it is finished
 */
function close() {
  if (props.isLoading) {
    return;
  }

  model.value = false;
  emit("cancel");
}

/**
 * Handle Esc (close) and Tab (focus trap) while the dialog is open
 *
 * @param event - Keydown event on the document
 */
function onKeydown(event: KeyboardEvent) {
  if (!model.value || event.defaultPrevented) {
    return;
  }

  const owner =
    event.target instanceof Element
      ? event.target.closest('[role="dialog"], [role="alertdialog"]')
      : null;
  if (owner && owner !== dialogRef.value) {
    return;
  }

  if (event.key === "Escape") {
    event.preventDefault();
    close();

    return;
  }

  if (event.key !== "Tab") {
    return;
  }

  const focusableElements = getFocusableElements();

  const [firstElement] = focusableElements;
  const lastElement = focusableElements.at(-1);
  if (!(firstElement && lastElement)) {
    event.preventDefault();

    return;
  }

  const activeElement = document.activeElement;
  if (event.shiftKey) {
    if (activeElement === firstElement || activeElement === dialogRef.value) {
      event.preventDefault();
      lastElement.focus();
    }

    return;
  }

  if (activeElement === lastElement) {
    event.preventDefault();
    firstElement.focus();
  }
}
useEventListener(document, "keydown", onKeydown);

watch(
  model,
  async (open) => {
    if (open) {
      previouslyFocused =
        document.activeElement instanceof HTMLElement
          ? document.activeElement
          : null;

      await nextTick();

      if (!(model.value && dialogRef.value)) {
        return;
      }

      hasDescription.value = Boolean(document.getElementById(descriptionId));

      const elements = getFocusableElements();
      const initialElement =
        elements.find((element) => element.hasAttribute("autofocus")) ??
        elements.find(
          (element) => !element.classList.contains("dialog_close"),
        ) ??
        elements[0];
      (initialElement ?? dialogRef.value)?.focus();

      return;
    }

    restoreFocus();
  },
  {
    immediate: true,
  },
);

watch(
  () => props.isLoading,
  (loading) => {
    /*
      While loading the dialog controls are disabled, so the focused element
      would be dropped to the body and the focus trap would lose the dialog —
      keep the focus inside by moving it to the dialog container
    */
    if (loading && model.value) {
      dialogRef.value?.focus();
    }
  },
);
</script>

<style scoped>
.ui_dialog {
  position: fixed;
  inset: 0;
  z-index: var(--z-dialog);
  transition-property: opacity;

  display: flex;
  align-items: center;
  justify-content: center;

  background-color: color-mix(
    in srgb,
    var(--plt-neutral-text-default) 50%,
    transparent
  );
}

.dialog {
  width: min(90dvw, var(--dialog-viewport-width, 100dvw));
  max-width: var(--dialog-max-width, 40rem);
  max-height: calc(100% - 2 * var(--s-8));
  overflow: hidden;
  transition-property:
    color, background-color, border-color, outline-color, opacity;

  padding: var(--s-8);

  background-color: var(--ui-container-bg);
  border: var(--s-1) solid var(--plt-neutral-border-default);
  border-radius: var(--br-3);

  outline: none;

  display: flex;
  flex-direction: column;
  gap: var(--s-8);

  .dialog_header {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    flex-shrink: 0;
    gap: var(--s-8);
    min-width: 0;

    > :slotted(*) {
      min-width: 0;
      overflow-wrap: anywhere;
    }

    .dialog_close {
      flex-shrink: 0;
      margin-left: auto;
    }
  }

  .dialog_content {
    display: flex;
    flex-direction: column;
    gap: var(--s-8);
    flex: 1 1 auto;
    min-width: 0;
    min-height: 0;
    overflow: auto;
    overscroll-behavior: contain;
  }

  .dialog_content.fixed_content {
    overflow: hidden;
  }
}
</style>

<style
  scoped
  src="./fullscreen.css"
></style>
