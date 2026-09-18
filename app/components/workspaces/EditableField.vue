<template>
  <div
    class="editable_field"
    ref="rootRef"
    @focusout="focusoutHandler"
  >
    <!-- biome-ignore lint/a11y/noStaticElementInteractions: dblclick is an auxiliary way to enter the edit mode, the element itself stays a semantic heading/paragraph -->
    <component
      class="view_text"
      :is="props.tag"
      v-if="!isEditing"
      ref="viewRef"
      @dblclick="startEditing"
    >
      {{ props.value }}
    </component>

    <UiTextArea
      v-else
      ref="textAreaRef"
      v-model="editedValue"
      :dynamic="true"
      :typography="capturedStyles"
      @cancel="cancelEditing"
      @save="saveEditing"
    />

    <UiConfirmDialog
      type="confirm"
      v-model="isSaveDialogOpen"
      :cancel-label="$t('action.cancel')"
      :confirm-label="$t('action.save')"
      :description="
        $t('workspaces.save_confirm_description', {
          entity: $t(`workspaces.entities.${props.entity}`),
        })
      "
      :title="$t('workspaces.save_confirm_title')"
      @cancel="onSaveDialogCancel"
      @confirm="onSaveDialogConfirm"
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
     * Current field value; `null` renders as empty text
     */
    value: string | null;

    /**
     * Entity the field edits, used for the save confirmation texts
     */
    entity: "name" | "description";

    /**
     * Tag the field is rendered with in the view mode
     */
    tag?: "h1" | "p";
  }>(),
  {
    tag: "p",
  },
);

const emit = defineEmits<{
  /**
   * Emitted on save with the edited (trimmed) value
   */
  save: [
    value: string,
  ];
}>();

const rootRef = useTemplateRef<HTMLElement>("rootRef");
const viewRef = useTemplateRef<HTMLElement>("viewRef");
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

/**
 * Enter the edit mode with the current value and focus the textarea
 */
async function startEditing() {
  const viewEl = viewRef.value;
  if (viewEl) {
    const computed = getComputedStyle(viewEl);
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
}

/**
 * Leave the edit mode without saving
 */
function stopEditing() {
  isEditing.value = false;
  isSaveDialogOpen.value = false;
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
 * Handle the focus leaving the field
 *
 * @description
 * Focus moving between the field's own elements (textarea, dialog buttons)
 * is ignored via `relatedTarget`. Leaving with unchanged text silently
 * leaves the edit mode; leaving with changed text opens the save dialog
 * (the field stays in the edit mode until the dialog is resolved)
 *
 * @param event - Focusout event of the field root
 */
function focusoutHandler(event: FocusEvent) {
  if (!isEditing.value) {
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

  isSaveDialogOpen.value = true;
}
</script>

<style scoped>
.editable_field {
  min-width: 0;
  width: 100%;

  .view_text {
    overflow-wrap: break-word;
    cursor: text;
  }
}
</style>
