<template>
  <Teleport to="body">
    <UiTransitionFade leave>
      <!-- biome-ignore lint/a11y/noNoninteractiveElementInteractions: overlay click is an auxiliary way to close the dialog, the dialog is fully operable with keyboard -->
      <!-- biome-ignore lint/a11y/noStaticElementInteractions: overlay click is an auxiliary way to close the dialog, the dialog is fully operable with keyboard -->
      <!-- biome-ignore lint/a11y/useKeyWithClickEvents: overlay click is an auxiliary way to close the dialog, the dialog is fully operable with keyboard -->
      <div
        class="ui_dialog"
        v-if="model"
        @click.self="close"
      >
        <!-- biome-ignore lint/a11y/useAriaPropsSupportedByRole: role is a dynamic prop (dialog / alertdialog), aria-modal is supported by both -->
        <div
          aria-modal="true"
          class="dialog"
          tabindex="-1"
          ref="dialogRef"
          :aria-busy="props.isLoading ? 'true' : undefined"
          :aria-describedby="
            props.hasDescription || hasDescription ? descriptionId : undefined
          "
          :aria-labelledby="titleId"
          :role="props.role"
        >
          <slot
            :description-id="descriptionId"
            :title-id="titleId"
          />
        </div>
      </div>
    </UiTransitionFade>
  </Teleport>
</template>

<script
  lang="ts"
  setup
>
import { provide } from "vue";
import {
  nextTick,
  shallowRef,
  useEventListener,
  useId,
  useTemplateRef,
  watch,
} from "#imports";

import type { UiDialogProps } from "./types";

import {
  UiDialogDescriptionIdKey,
  UiDialogTitleIdKey,
} from "./provideInject.js";

import UiTransitionFade from "~/components/ui/TransitionFade/UiTransitionFade.vue";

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
  role: "dialog",
});

const emit = defineEmits<{
  cancel: [];
}>();

const model = defineModel<boolean>({
  required: true,
});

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
  ];
}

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
  if (!model.value) {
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

      hasDescription.value = Boolean(document.getElementById(descriptionId));

      const [firstElement] = getFocusableElements();
      (firstElement ?? dialogRef.value)?.focus();

      return;
    }

    if (previouslyFocused && document.contains(previouslyFocused)) {
      previouslyFocused.focus();
    }
    previouslyFocused = null;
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
  width: 90dvw;
  max-width: 40rem;
  max-height: 100%;
  overflow-y: auto;

  padding: var(--s-8);

  background-color: var(--plt-neutral-bg-default);
  border: var(--s-1) solid var(--plt-neutral-border-default);
  border-radius: var(--br-3);

  outline: none;

  display: flex;
  flex-direction: column;
  gap: var(--s-8);
}
</style>
