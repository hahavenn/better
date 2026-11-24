<template>
  <!-- biome-ignore lint/a11y/noStaticElementInteractions: click is an auxiliary way to enter the edit mode; callers also provide explicit keyboard-accessible edit controls -->
  <!-- biome-ignore lint/a11y/noNoninteractiveElementInteractions: click is an auxiliary way to enter the edit mode; callers also provide explicit keyboard-accessible edit controls -->
  <!-- biome-ignore lint/a11y/useKeyWithClickEvents: click is an auxiliary way to enter the edit mode; callers also provide explicit keyboard-accessible edit controls -->
  <div
    class="ui_editable_field"
    ref="rootRef"
    @click="startEditing()"
    @focusout="focusoutHandler"
  >
    <slot v-if="!isEditing" />

    <UiTextArea
      v-else
      ref="textAreaRef"
      v-model="editedValue"
      :typography="capturedStyles"
      :use-thematic-palette="props.useThematicPalette"
      @cancel="cancelEditing"
      @delete-request="onDeleteRequest"
      @save="saveEditing"
    />

    <UiConfirmDialog
      type="confirm"
      v-if="props.confirmSave"
      v-model="saveDialogOpen"
      :cancel-label="$t('action.cancel')"
      :confirm-label="$t('action.save')"
      :description="
        t('save_confirm_description', {
          entity: props.entityLabel,
        })
      "
      :is-loading="props.isLoading"
      :title="t('save_confirm_title')"
      @cancel="onSaveDialogCancel"
      @confirm="onSaveDialogConfirm"
    />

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
  </div>
</template>

<i18n
  lang="json"
  src="./UiEditableField.locales.json"
></i18n>

<script
  lang="ts"
  setup
>
import type { CSSProperties } from "vue";
import { nextTick, shallowRef, useTemplateRef, watch } from "vue";
import { useI18n } from "#imports";

import UiConfirmDialog from "~/components/ui/ConfirmDialog/UiConfirmDialog.vue";
import UiTextArea from "~/components/ui/TextArea/UiTextArea.vue";

const { t } = useI18n({
  useScope: "local",
});

const props = withDefaults(
  defineProps<{
    /**
     * Use the shared thematic palette for the editing textarea.
     *
     * @description
     * Does not affect view-mode content or confirmation dialogs.
     * @default true
     */
    useThematicPalette?: boolean;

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

    /**
     * Whether the deletion offered on an empty field is confirmed by the
     * field's own dialog
     *
     * @description
     * When `false` the field emits `delete` right away and the parent is
     * expected to confirm the deletion itself (e.g. with its own dialog that
     * knows the entity) — use it to avoid two confirmation dialogs in a row.
     * Takes effect only together with `offerDeleteOnEmpty`
     */
    confirmDelete?: boolean;

    /**
     * Loading state of the save confirmed in the save dialog
     *
     * @description
     * Shows the loader on the dialog's confirm button and blocks closing the
     * dialog while the parent performs the save (see `saveDialogOpen`)
     */
    isLoading?: boolean | undefined;
  }>(),
  {
    useThematicPalette: true,
    confirmDelete: true,
    confirmSave: true,
    offerDeleteOnEmpty: false,
  },
);

const emit = defineEmits<{
  /**
   * Emitted when the edit mode starts (after the textarea is mounted and
   * focused)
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
   * Emitted when the user asks to delete the entity behind an empty field
   * (Backspace, see `offerDeleteOnEmpty`) — the parent performs the actual
   * deletion
   *
   * @description
   * With `confirmDelete` (default) the emit happens after the field's own
   * dialog is confirmed, otherwise right away — the parent then confirms the
   * deletion itself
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

/**
 * Visibility of the save confirmation dialog
 *
 * @description
 * Owned by the parent: a confirmed save only emits `save`, and the component
 * keeps the dialog open (staying in the edit mode with the edited text) until
 * the parent closes this model when the request is finished — so the field is
 * not left showing stale data while the save is in flight
 */
const saveDialogOpen = defineModel<boolean>("saveDialogOpen", {
  default: false,
});

const isDeleteDialogOpen = shallowRef(false);

/**
 * Whether the deletion was requested and is confirmed by the parent
 *
 * @description
 * Only used with `confirmDelete: false` — the parent's dialog holds the focus
 * until the deletion is resolved, so the edit must not be auto-saved (or
 * dropped) behind the user's back
 */
const isDeletePending = shallowRef(false);

/**
 * Enter the edit mode with the current value and focus the textarea
 *
 * @description
 * Typography is captured from the slotted element (the first child of the
 * root, e.g. the heading passed by the caller) when there is one, otherwise
 * from the root element itself (no slot content — the plain text fallback)
 *
 * @param initialValue - Value to edit instead of the current `value` prop
 * (e.g. the parent restores the just-entered text after a failed save)
 */
async function startEditing(initialValue?: string) {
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

  editedValue.value = initialValue ?? props.value ?? "";
  isEditing.value = true;
  isDeletePending.value = false;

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
  saveDialogOpen.value = false;
  isDeleteDialogOpen.value = false;
  isDeletePending.value = false;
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
 * Emit the save confirmed in the save dialog
 *
 * @description
 * The dialog is not closed here (unlike `saveEditing`): the parent performs
 * the actual save and closes `saveDialogOpen` when it is finished, so the
 * field stays in the edit mode with the edited text instead of flashing the
 * stale value while the request is in flight. An unchanged value just leaves
 * the edit mode without emitting
 */
function onSaveDialogConfirm() {
  const trimmedValue = editedValue.value.trim();

  if (trimmedValue === (props.value ?? "").trim()) {
    stopEditing();

    return;
  }

  emit("save", trimmedValue);
}

/**
 * Leave the edit mode when the save dialog is closed
 *
 * @description
 * The dialog is closed either by the user (cancel) or by the parent when the
 * save is finished — in both cases the confirmation is resolved and the field
 * has nothing left to edit
 */
watch(saveDialogOpen, (open) => {
  if (!open) {
    stopEditing();
  }
});

/**
 * The user typed something after a declined deletion — the pending deletion
 * request is no longer relevant, the edit must be handled normally again
 */
watch(editedValue, () => {
  isDeletePending.value = false;
});

/**
 * Open the delete dialog when Backspace is pressed on an empty textarea
 *
 * @description
 * Opt-in via `offerDeleteOnEmpty` — without the prop the event is ignored.
 * With `confirmDelete: false` the deletion is delegated to the parent right
 * away: the field does not confirm it, so the user is not asked twice
 */
function onDeleteRequest() {
  if (!props.offerDeleteOnEmpty) {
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

  // The delete confirmation holds the focus while it is open (the field's own
  // dialog or the parent's, see `confirmDelete`) — autosaving (or dropping)
  // the edit here would leave the edit mode behind the user's back, while a
  // declined deletion must keep the empty editable field
  if (isDeleteDialogOpen.value || isDeletePending.value) {
    return;
  }

  if (!props.confirmSave) {
    saveEditing();

    return;
  }

  saveDialogOpen.value = true;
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
