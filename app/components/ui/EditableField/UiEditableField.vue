<template>
  <!-- biome-ignore lint/a11y/noStaticElementInteractions: dblclick is an auxiliary way to enter the edit mode, the slotted element stays a semantic heading/paragraph -->
  <!-- biome-ignore lint/a11y/noNoninteractiveElementInteractions: dblclick is an auxiliary way to enter the edit mode, the slotted element stays a semantic heading/paragraph -->
  <div
    class="ui_editable_field"
    ref="rootRef"
    @dblclick="startEditing"
    @focusout="focusoutHandler"
  >
    <slot v-if="!isEditing" />

    <UiTextArea
      v-else
      ref="textAreaRef"
      v-model="editedValue"
      :dynamic="true"
      :typography="capturedStyles"
      @cancel="cancelEditing"
      @delete-request="onDeleteRequest"
      @save="saveEditing"
    />

    <UiConfirmDialog
      type="confirm"
      v-if="props.confirmSave"
      v-model="isSaveDialogOpen"
      :cancel-label="$t('action.cancel')"
      :confirm-label="$t('action.save')"
      :description="
        $t('editableField.save_confirm_description', {
          entity: props.entityLabel,
        })
      "
      :title="$t('editableField.save_confirm_title')"
      @cancel="onSaveDialogCancel"
      @confirm="onSaveDialogConfirm"
    />

    <UiConfirmDialog
      type="danger"
      v-if="props.offerDeleteOnEmpty"
      v-model="isDeleteDialogOpen"
      :cancel-label="$t('action.cancel')"
      :confirm-label="$t('action.delete')"
      :description="
        $t('editableField.delete_confirm_description', {
          entity: props.entityLabel,
        })
      "
      :title="$t('editableField.delete_confirm_title')"
      @confirm="onDeleteDialogConfirm"
    />
  </div>
</template>

<script
  lang="ts"
  setup
>
import type { CSSProperties } from "vue";
import { nextTick, shallowRef, useTemplateRef } from "vue";

import UiConfirmDialog from "~/components/ui/ConfirmDialog/UiConfirmDialog.vue";
import UiTextArea from "~/components/ui/TextArea/UiTextArea.vue";

const props = withDefaults(
  defineProps<{
    /**
     * Current field value
     *
     * @description
     * Not rendered by the component (the view mode is fully owned by the
     * slot) — used to initialize the textarea when entering the edit mode
     * and to detect unchanged edits (no `save` emit, no confirmation dialog)
     */
    value: string | null;

    /**
     * Localized label of the entity the field edits, used for the save
     * confirmation texts
     */
    entityLabel: string;

    /**
     * Whether saving asks for confirmation via a dialog
     *
     * @description
     * When `false`, changes are saved immediately (Enter key, focusout with
     * a changed value) and the confirmation dialog is not rendered
     */
    confirmSave?: boolean;

    /**
     * Whether an empty field offers deleting the edited entity via Backspace
     *
     * @description
     * When `true` and the user presses Backspace on an empty textarea, a
     * confirmation dialog offers deleting the entity behind the field.
     * Confirming emits `delete` — the parent performs the actual deletion
     * (the field itself doesn't know about the entity). Declining keeps the
     * field in the edit mode with its (empty) content
     */
    offerDeleteOnEmpty?: boolean;
  }>(),
  {
    confirmSave: true,
    offerDeleteOnEmpty: false,
  },
);

const emit = defineEmits<{
  /**
   * Emitted when the edit mode starts (after the textarea is mounted,
   * focused and fitted to its content)
   *
   * @description
   * Lets the parent react to the layout change the textarea causes (e.g.
   * recalculate an accordion height around the field)
   */
  editStart: [];

  /**
   * Emitted on save with the edited (trimmed) value
   */
  save: [
    value: string,
  ];

  /**
   * Emitted when the user confirms deleting the entity in the delete
   * dialog (opened via Backspace on an empty textarea, see
   * `offerDeleteOnEmpty`) — the parent performs the actual deletion
   */
  delete: [];
}>();

const rootRef = useTemplateRef<HTMLElement>("rootRef");
const textAreaRef =
  useTemplateRef<InstanceType<typeof UiTextArea>>("textAreaRef");

const isEditing = shallowRef(false);
const editedValue = shallowRef("");

/**
 * View-mode typography captured when entering the edit mode
 *
 * @description
 * Computed values (`fontSize`, `lineHeight`, ...) are frozen in px for the
 * edit session and passed to the textarea via the `typography` prop, so the
 * textarea keeps the exact typography of the view-mode element regardless
 * of the tag — no per-tag CSS duplication needed
 */
const capturedStyles = shallowRef<CSSProperties>({});

const isSaveDialogOpen = shallowRef(false);

const isDeleteDialogOpen = shallowRef(false);

/**
 * Enter the edit mode with the current value and focus the textarea
 *
 * @description
 * Typography is captured from the slotted element (the first child of the
 * root, e.g. the heading passed by the caller) when there is one, otherwise
 * from the root element itself (no slot content — the plain text fallback)
 */
async function startEditing() {
  if (isEditing.value) {
    return;
  }

  const rootEl = rootRef.value;
  const textEl =
    rootEl?.firstElementChild instanceof HTMLElement
      ? rootEl.firstElementChild
      : rootEl;
  if (textEl) {
    const computed = getComputedStyle(textEl);
    capturedStyles.value = {
      fontFamily: computed.fontFamily,
      fontWeight: computed.fontWeight,
      fontSize: computed.fontSize,
      lineHeight: computed.lineHeight,
      letterSpacing: computed.letterSpacing,
    };
  }

  editedValue.value = props.value ?? "";
  isEditing.value = true;

  await nextTick();
  textAreaRef.value?.focus({
    preventScroll: true,
  });

  emit("editStart");
}

/**
 * Leave the edit mode without saving
 */
function stopEditing() {
  isEditing.value = false;
  isSaveDialogOpen.value = false;
  isDeleteDialogOpen.value = false;
  capturedStyles.value = {};
}

/**
 * Cancel editing (Esc key) — no confirmation dialog
 */
function cancelEditing() {
  stopEditing();
}

/**
 * Save editing (Enter key)
 *
 * @description
 * Saving with an unchanged value just leaves the edit mode without emitting
 */
function saveEditing() {
  const trimmedValue = editedValue.value.trim();

  if (trimmedValue === (props.value ?? "").trim()) {
    stopEditing();

    return;
  }

  stopEditing();
  emit("save", trimmedValue);
}

/**
 * Discard the edits when the user cancels the save dialog
 */
function onSaveDialogCancel() {
  stopEditing();
}

/**
 * Save the edits when the user confirms the save dialog
 */
function onSaveDialogConfirm() {
  saveEditing();
}

/**
 * Open the delete dialog when Backspace is pressed on an empty textarea
 *
 * @description
 * Opt-in via `offerDeleteOnEmpty` — without the prop the event is ignored
 */
function onDeleteRequest() {
  if (props.offerDeleteOnEmpty) {
    isDeleteDialogOpen.value = true;
  }
}

/**
 * Perform the entity deletion confirmed in the delete dialog
 *
 * @description
 * The dialog is closed first (the field stays in the edit mode with its
 * empty content until the parent removes the entity and unmounts it)
 */
function onDeleteDialogConfirm() {
  isDeleteDialogOpen.value = false;
  emit("delete");
}

/**
 * Handle the focus leaving the field
 *
 * @description
 * Focus moving between the field's own elements (textarea, dialog buttons)
 * is ignored via `relatedTarget`. Leaving with unchanged text silently
 * leaves the edit mode; leaving with changed text opens the save dialog
 * (the field stays in the edit mode until the dialog is resolved), or saves
 * immediately when the confirmation is disabled via `confirmSave`
 *
 * Only the focusout of the textarea itself is processed: the view-mode
 * element is unmounted right when the edit mode starts, and if it held
 * focus (e.g. a focusable slotted text), its focusout (the element is
 * already being detached, focus falls to the body) must not close the
 * just-started edit mode
 *
 * @param event - Focusout event of the field root
 */
function focusoutHandler(event: FocusEvent) {
  if (!isEditing.value) {
    return;
  }

  if (!(event.target instanceof HTMLTextAreaElement)) {
    return;
  }

  const rootEl = rootRef.value;
  if (
    rootEl &&
    event.relatedTarget instanceof Node &&
    rootEl.contains(event.relatedTarget)
  ) {
    return;
  }

  if (editedValue.value === (props.value ?? "")) {
    stopEditing();

    return;
  }

  // The delete dialog holds the focus while it is open — autosaving (or
  // dropping) the edit here would leave the edit mode behind the user's
  // back, while a declined deletion must keep the empty editable field
  if (isDeleteDialogOpen.value) {
    return;
  }

  if (!props.confirmSave) {
    saveEditing();

    return;
  }

  isSaveDialogOpen.value = true;
}

defineExpose({
  startEditing,
});
</script>

<style scoped>
.ui_editable_field {
  min-width: 0;
  width: 100%;
}
</style>
