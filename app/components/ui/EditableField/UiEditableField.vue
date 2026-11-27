<template>
  <component :is="renderField" />

  <UiConfirmDialog
    type="danger"
    v-if="props.offerDeleteOnEmpty && props.confirmDelete"
    v-model="isDeleteDialogOpen"
    :cancel-label="$t('action.cancel')"
    :confirm-label="$t('action.delete')"
    :description="
      t('delete_confirm_description', {
        entity: props.entityLabel,
      })
    "
    :title="t('delete_confirm_title')"
    @confirm="onDeleteDialogConfirm"
  />
</template>

<i18n
  lang="json"
  src="./UiEditableField.locales.json"
></i18n>

<script
  lang="ts"
  setup
>
import {
  createTextVNode,
  h,
  mergeProps,
  nextTick,
  onBeforeUnmount,
  shallowRef,
  useAttrs,
  useSlots,
  watch,
} from "vue";
import { useI18n } from "#imports";

import type { UiEditableFieldProps } from "./types.js";

import UiConfirmDialog from "~/components/ui/ConfirmDialog/UiConfirmDialog.vue";

defineOptions({
  inheritAttrs: false,
});

const { t } = useI18n({
  useScope: "local",
});
const attrs = useAttrs();
const slots = useSlots();

const props = withDefaults(defineProps<UiEditableFieldProps>(), {
  confirmDelete: true,
  offerDeleteOnEmpty: false,
});

const emit = defineEmits<{
  /**
   * Notify the caller after the native text element enters editing and focuses.
   *
   * @description
   * Allows surrounding layouts to recalculate their content height.
   */
  editStart: [];
  /**
   * Save the changed, trimmed plain-text value.
   */
  save: [
    value: string,
  ];
  /**
   * Request deletion of the entity behind an empty field.
   *
   * @description
   * The parent performs the deletion, after the optional local confirmation.
   */
  delete: [];
}>();

const rootRef = shallowRef<HTMLElement | null>(null);
const isEditing = shallowRef(false);
const editedValue = shallowRef("");
const isComposing = shallowRef(false);

// Keep Vue's text children fixed throughout an edit session. Native input,
// selection and undo belong to the browser until the view slot is restored.
const initialEditedValue = shallowRef("");
let editGeneration = 0;
let isDisposed = false;

const isDeleteDialogOpen = shallowRef(false);
const isDeletePending = shallowRef(false);

/**
 * Render the caller's native text element without an additional wrapper.
 *
 * @description
 * Editing uses string children, while viewing always uses an array of VNodes.
 * That boundary lets Vue clear browser-mutated DOM on exit even when the
 * saved or cancelled value equals the initial text. Scoped styles and the
 * caller's attributes continue to apply to the same native element.
 *
 * @return Native heading, paragraph or span for the current mode.
 */
function renderField() {
  const element =
    slots["default"]?.().find((node) => typeof node.type === "string") ??
    h("span", props.value ?? "");
  const viewChildren = Array.isArray(element.children)
    ? element.children
    : [
        createTextVNode(
          typeof element.children === "string" ? element.children : "",
        ),
      ];
  const field = h(
    typeof element.type === "string" ? element.type : "span",
    mergeProps(element.props ?? {}, attrs, {
      class: "ui_editable_field",
      ref: rootRef,
      contenteditable: isEditing.value ? "plaintext-only" : undefined,
      role: isEditing.value ? "textbox" : undefined,
      "aria-label": isEditing.value
        ? props.entityLabel
        : (attrs["aria-label"] ?? element.props?.["aria-label"]),
      "aria-multiline": isEditing.value ? "true" : undefined,
      "aria-busy": isEditing.value && props.isLoading ? "true" : undefined,
      tabindex: isEditing.value ? 0 : undefined,
      onClick: onFieldClick,
      onKeydown,
      onInput: syncEditedValue,
      onBeforeinput,
      onPaste,
      onDrop,
      onCompositionstart: () => {
        isComposing.value = true;
      },
      onCompositionend: () => {
        isComposing.value = false;
        syncEditedValue();
      },
      onFocusout: focusoutHandler,
    }),
    isEditing.value ? initialEditedValue.value : viewChildren,
  );
  field.scopeId = element.scopeId;

  return field;
}

/**
 * Locate the click within the displayed text before its children change.
 *
 * @param event - Click that starts the edit session.
 * @return Text offset, or undefined for keyboard or unsupported point lookup.
 */
function getClickOffset(event: MouseEvent): number | undefined {
  const root = rootRef.value;
  if (!root || event.detail === 0) {
    return;
  }

  const doc = root.ownerDocument;
  const position = doc.caretPositionFromPoint?.(event.clientX, event.clientY);
  const range = position
    ? doc.createRange()
    : doc.caretRangeFromPoint?.(event.clientX, event.clientY);
  if (position) {
    range?.setStart(position.offsetNode, position.offset);
  }
  if (!(range && root.contains(range.startContainer))) {
    return;
  }

  const before = doc.createRange();
  before.selectNodeContents(root);
  before.setEnd(range.startContainer, range.startOffset);

  return before.toString().length;
}

/**
 * Open links normally in view mode and edit the remaining text on one click.
 *
 * @param event - Click on the field or a view-mode child.
 */
function onFieldClick(event: MouseEvent) {
  if (isEditing.value || props.isLoading) {
    return;
  }
  if (event.target instanceof Element && event.target.closest("a[href]")) {
    return;
  }

  startEditing(undefined, getClickOffset(event));
}

/**
 * Focus the same text element and restore a click offset or place the caret last.
 *
 * @param offset - Optional position measured before the edit session starts.
 */
function focusEditor(offset?: number) {
  const root = rootRef.value;
  if (!root) {
    return;
  }
  root.focus({
    preventScroll: true,
  });

  const selection = root.ownerDocument.getSelection();
  const range = root.ownerDocument.createRange();
  const text = root.firstChild;
  if (offset !== undefined && text instanceof Text) {
    range.setStart(text, Math.min(offset, text.length));
    range.collapse(true);
  } else {
    range.selectNodeContents(root);
    range.collapse(false);
  }
  selection?.removeAllRanges();
  selection?.addRange(range);
}

/**
 * Start editing the native element with the current value or a restored draft.
 *
 * @param initialValue - Optional draft supplied after a failed save.
 * @param caretOffset - Optional click position in the view-mode text.
 */
async function startEditing(initialValue?: string, caretOffset?: number) {
  if (isDisposed || isEditing.value || props.isLoading) {
    return;
  }

  const generation = ++editGeneration;
  editedValue.value = initialValue ?? props.value ?? "";
  initialEditedValue.value = editedValue.value;
  isEditing.value = true;
  isDeletePending.value = false;

  await nextTick();
  if (isDisposed || !isEditing.value || generation !== editGeneration) {
    return;
  }

  focusEditor(caretOffset);
  emit("editStart");
}

/**
 * Serialize native editor line breaks without a layout-dependent text read.
 *
 * @param node - Editor or browser-created text, break or paragraph node.
 * @return Plain text with native line boundaries preserved.
 */
function getEditorText(node: Node): string {
  if (node.nodeType === Node.TEXT_NODE) {
    return node.textContent ?? "";
  }
  if (node.nodeName === "BR") {
    return "\n";
  }

  let text = "";
  for (const child of node.childNodes) {
    const isParagraph = child.nodeName === "DIV" || child.nodeName === "P";
    if (isParagraph && text.length > 0 && !text.endsWith("\n")) {
      text += "\n";
    }
    text += getEditorText(child);
    if (isParagraph && child.nextSibling && !text.endsWith("\n")) {
      text += "\n";
    }
  }

  return text;
}

/**
 * Read native line breaks without writing back into the browser-owned editor.
 */
function syncEditedValue() {
  const root = rootRef.value;
  if (!(isEditing.value && root)) {
    return;
  }

  // A lone BR, possibly inside a paragraph, is the empty-editor placeholder.
  editedValue.value =
    root.textContent === "" && root.querySelectorAll("br").length === 1
      ? ""
      : getEditorText(root).replace(/\r\n?/g, "\n");
}

/**
 * Leave editing and restore the current authoritative slot content.
 */
function stopEditing() {
  ++editGeneration;
  isEditing.value = false;
  isComposing.value = false;
  isDeleteDialogOpen.value = false;
  isDeletePending.value = false;
}

/**
 * Save a changed draft directly, or silently close an unchanged edit.
 */
function saveEditing() {
  if (!isEditing.value || props.isLoading) {
    return;
  }
  syncEditedValue();
  const trimmedValue = editedValue.value.trim();
  const hasChanged = trimmedValue !== (props.value ?? "").trim();
  stopEditing();
  if (hasChanged) {
    emit("save", trimmedValue);
  }
}

/**
 * Handle editing keys without consuming an active IME composition.
 *
 * @param event - Keydown on the field or one of its view-mode children.
 */
function onKeydown(event: KeyboardEvent) {
  if (
    !isEditing.value ||
    isComposing.value ||
    event.isComposing ||
    event.keyCode === 229
  ) {
    return;
  }
  if (props.isLoading) {
    event.preventDefault();
    return;
  }

  if (event.key === "Escape") {
    event.preventDefault();
    event.stopPropagation();
    stopEditing();
  } else if (event.key === "Enter" && !event.shiftKey) {
    event.preventDefault();
    event.stopPropagation();
    saveEditing();
  } else if (event.key === "Backspace") {
    syncEditedValue();
    if (editedValue.value.length === 0 && props.offerDeleteOnEmpty) {
      event.preventDefault();
      if (!event.repeat) {
        onDeleteRequest();
      }
    }
  }
}

/**
 * Keep editing plain text and block mutation while a save is pending.
 *
 * @param event - Native editing intent, including formatting keyboard shortcuts.
 */
function onBeforeinput(event: InputEvent) {
  if (props.isLoading || event.inputType.startsWith("format")) {
    event.preventDefault();
  }
}

/**
 * Let plaintext-only paste retain native selection and undo for ordinary text.
 *
 * @param event - Clipboard input; content without plain text is ignored.
 */
function onPaste(event: ClipboardEvent) {
  if (props.isLoading || !event.clipboardData?.types.includes("text/plain")) {
    event.preventDefault();
  }
}

/**
 * Allow native plain-text drops while rejecting files and non-text content.
 *
 * @param event - Dragged content arriving at the editor.
 */
function onDrop(event: DragEvent) {
  if (
    props.isLoading ||
    !event.dataTransfer?.types.includes("text/plain") ||
    event.dataTransfer.files.length > 0
  ) {
    event.preventDefault();
  }
}

watch(
  editedValue,
  () => {
    isDeletePending.value = false;
  },
  {
    flush: "sync",
  },
);

/**
 * Confirm or delegate Backspace deletion of an already empty field.
 */
function onDeleteRequest() {
  if (isDeleteDialogOpen.value) {
    return;
  }
  if (!props.confirmDelete) {
    isDeletePending.value = true;
    emit("delete");
    return;
  }

  isDeleteDialogOpen.value = true;
}

/**
 * Delegate the locally confirmed deletion while preserving the empty editor.
 */
function onDeleteDialogConfirm() {
  isDeletePending.value = true;
  isDeleteDialogOpen.value = false;
  emit("delete");
}

/**
 * Save changed text immediately when focus leaves the native text element.
 *
 * @param event - Focusout from the field; detached view children are ignored.
 */
function focusoutHandler(event: FocusEvent) {
  if (
    !isEditing.value ||
    event.target !== rootRef.value ||
    isDeleteDialogOpen.value ||
    isDeletePending.value ||
    props.isLoading
  ) {
    return;
  }
  if (
    event.relatedTarget instanceof Node &&
    rootRef.value?.contains(event.relatedTarget)
  ) {
    return;
  }

  saveEditing();
}

onBeforeUnmount(() => {
  isDisposed = true;
  ++editGeneration;
});

defineExpose({
  startEditing,
});
</script>

<style scoped>
.ui_editable_field {
  min-width: 0;
  width: 100%;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
  cursor: text;

  &[contenteditable] {
    outline: none;
    min-height: 1lh;

    &:empty::before {
      content: "\200b";
    }
  }
}
</style>
