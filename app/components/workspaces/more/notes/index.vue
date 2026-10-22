<template>
  <strong class="dropdown_heading">
    {{ t("sections.actions") }}
  </strong>

  <UiButton
    data-action-log="note.selection.start"
    :content-align="'left'"
    :disabled="isSelectionActive"
    :icon="{ icon: 'check_circle' }"
    :no-background="true"
    :no-border="true"
    :size="'--s-13'"
    @click="startSelection"
  >
    {{ t("select") }}
  </UiButton>

  <UiButton
    :content-align="'left'"
    :data-action-log="
      areAllNotesSelected
        ? 'note.selection.clearAll'
        : 'note.selection.selectAll'
    "
    :disabled="notes.length === 0"
    :icon="{
      icon: areAllNotesSelected ? 'close' : 'check_circle',
    }"
    :no-background="true"
    :no-border="true"
    :size="'--s-13'"
    @click="toggleAllNotes"
  >
    {{ areAllNotesSelected ? t("clear_selection") : t("select_all") }}
  </UiButton>

  <UiButton
    data-action-log="note.collapseAll"
    :content-align="'left'"
    :icon="{ icon: 'collapse' }"
    :no-background="true"
    :no-border="true"
    :size="'--s-13'"
    @click="setAllExpanded(false)"
  >
    {{ t("collapse_all") }}
  </UiButton>

  <UiButton
    data-action-log="note.expandAll"
    :content-align="'left'"
    :icon="{ icon: 'expand' }"
    :no-background="true"
    :no-border="true"
    :size="'--s-13'"
    @click="setAllExpanded(true)"
  >
    {{ t("expand_all") }}
  </UiButton>

  <UiDivider :thickness="'--s-1'" />

  <strong class="dropdown_heading">
    {{ t("sections.settings") }}
  </strong>

  <UiCheckbox
    data-action-log="workspace.settings.progressBar.toggle"
    full-hover
    style="padding: var(--s-3);"
    v-model="workspaceProgressBar"
    :label="t('progress_bar')"
  />

  <UiCheckbox
    data-action-log="workspace.settings.defaultExpanded.toggle"
    full-hover
    style="padding: var(--s-3);"
    v-if="isDesktop"
    v-model="workspaceCollapseOnOpen"
    :label="t('default_expanded')"
  />

  <UiCheckbox
    data-action-log="workspace.settings.deleteNotesWithoutConfirm.toggle"
    full-hover
    style="padding: var(--s-3);"
    v-model="workspaceDeleteNotesWithoutConfirm"
    :label="t('delete_notes_without_confirm')"
  />

  <UiCheckbox
    data-action-log="workspace.settings.deleteNoteValuesWithoutConfirm.toggle"
    full-hover
    style="padding: var(--s-3);"
    v-model="workspaceDeleteNoteValuesWithoutConfirm"
    :label="t('delete_note_values_without_confirm')"
  />

  <UiCheckbox
    data-action-log="note.dragMode.toggle"
    full-hover
    style="padding: var(--s-3);"
    v-if="isDesktop"
    v-model="isNoteDragging"
    :label="t('drag_mode')"
  />
</template>

<i18n
  lang="json"
  src="./index.locales.json"
></i18n>

<script
  lang="ts"
  setup
>
import { storeToRefs } from "pinia";
import { computed } from "vue";
import { useI18n } from "#imports";

import type { NotesSettings } from "~~/shared/types/workspaces/settings/notes.js";

import useSelectionStore from "~/stores/selection/index.js";
import useWorkspacesStore from "~/stores/workspaces/index.ts";
import useNotesUiStore from "~/stores/workspaces/values/notes/ui.ts";

import useActiveWorkspace from "~/composables/useActiveWorkspace.js";
import useBreakpoints from "~/composables/useBreakpoints.ts";
import useContainerLoading from "~/composables/useContainerLoading.ts";
import useNotesFullWorkspace from "~/composables/useNotesFullWorkspace.js";

import UiButton from "~/components/ui/Button/UiButton.vue";
import UiCheckbox from "~/components/ui/Checkbox/UiCheckbox.vue";
import UiDivider from "~/components/ui/Divider/UiDivider.vue";

const { t } = useI18n({
  useScope: "local",
});

const workspacesStore = useWorkspacesStore();
const selectionStore = useSelectionStore();
const activeWorkspace = useActiveWorkspace();
const containerLoading = useContainerLoading();
const { isDesktop } = useBreakpoints();
const { isActive: isSelectionActive, selectedIds } =
  storeToRefs(selectionStore);
const notesUiStore = useNotesUiStore();

const emit = defineEmits<{
  close: [];
}>();

/**
 * Start note selection and close the workspace actions dropdown.
 */
function startSelection() {
  selectionStore.activate();
  emit("close");
}

/**
 * Full active workspace (notes with their values and settings), `null`
 * while it is not loaded yet
 */
const notesFullWorkspace = useNotesFullWorkspace();

const notes = computed(() => notesFullWorkspace.value?.values ?? []);

const areAllNotesSelected = computed(
  () =>
    isSelectionActive.value &&
    notes.value.length > 0 &&
    notes.value.every((note) => selectedIds.value.includes(note.id)),
);

/**
 * Select every current note, or clear the selection and end selection mode.
 */
function toggleAllNotes() {
  if (notes.value.length === 0) {
    return;
  }

  if (areAllNotesSelected.value) {
    selectionStore.reset();
  } else {
    if (!isSelectionActive.value) {
      selectionStore.activate();
    }
    selectionStore.selectAll(notes.value.map((note) => note.id));
  }

  emit("close");
}

/**
 * Synchronize every note's expanded state and close the actions dropdown.
 *
 * @param expanded - Whether all notes should be expanded
 */
function setAllExpanded(expanded: boolean) {
  notesUiStore.setAllExpanded(expanded);
  emit("close");
}

/**
 * Notes drag mode (whether the notes' drag handles are shown)
 *
 * @description
 * Pure UI state shared with the notes content — toggled here via the
 * checkbox, consumed by the note cards to show/hide their drag handles.
 * Never persisted: the mode belongs to the current session only and is
 * reset on workspace change
 */
const { isNoteDragging } = storeToRefs(notesUiStore);

/**
 * Notes workspace progress bar setting
 *
 * @description
 * Read from the active workspace settings; every toggle is saved right away
 * via the workspaces PATCH endpoint, then the full workspace is re-fetched
 * to update the progress bar in the content
 */
const workspaceProgressBar = computed<boolean>({
  get: () => notesFullWorkspace.value?.settings.progressBar ?? false,
  set: (value) => {
    patchSettings({
      progressBar: value,
    });
  },
});

/**
 * Notes workspace collapse-notes-on-open setting
 *
 * @description
 * Inverted view of the workspace's `defaultExpanded` setting: the checkbox
 * checked means collapsed (false), unchecked means expanded (true).
 * Desktop-only setting: the checkbox is rendered on desktop only, on mobile
 * and tablet the setting keeps its stored value untouched. Every toggle is
 * saved right away via the workspaces PATCH endpoint, then the full
 * workspace is re-fetched
 */
const workspaceCollapseOnOpen = computed<boolean>({
  get: () => !(notesFullWorkspace.value?.settings.defaultExpanded ?? true),
  set: (value) => {
    patchSettings({
      defaultExpanded: !value,
    });
  },
});

/**
 * Notes workspace delete-notes-without-confirm setting
 *
 * @description
 * Read from the active workspace settings; every toggle is saved right away
 * via the workspaces PATCH endpoint, then the full workspace is re-fetched
 * to update the deletion behavior in the content
 */
const workspaceDeleteNotesWithoutConfirm = computed<boolean>({
  get: () =>
    notesFullWorkspace.value?.settings.deleteNotesWithoutConfirm ?? false,
  set: (value) => {
    patchSettings({
      deleteNotesWithoutConfirm: value,
    });
  },
});

/**
 * Notes workspace delete-note-values-without-confirm setting
 *
 * @description
 * Read from the active workspace settings; every toggle is saved right away
 * via the workspaces PATCH endpoint, then the full workspace is re-fetched
 * to update the deletion behavior in the content
 */
const workspaceDeleteNoteValuesWithoutConfirm = computed<boolean>({
  get: () =>
    notesFullWorkspace.value?.settings.deleteNoteValuesWithoutConfirm ?? false,
  set: (value) => {
    patchSettings({
      deleteNoteValuesWithoutConfirm: value,
    });
  },
});

/**
 * PATCH the active workspace settings with a partial update, then re-fetch
 * the full workspace
 *
 * @description
 * The PATCH settings schema is partial — only the toggled field is sent, so
 * the other settings fields are not touched on the server. The settings
 * checkbox reflects the stored value (it is not optimistic), so a failed
 * update leaves it unchanged and the user can retry by toggling it again
 *
 * @param partial - Settings fields to update
 */
async function patchSettings(partial: Partial<NotesSettings>) {
  const workspaceId = activeWorkspace.value?.id;
  if (!workspaceId) {
    return;
  }

  await containerLoading.track(async () => {
    const result = await workspacesStore.update(workspaceId, {
      settings: partial,
    });

    if (!result.ok) {
      return;
    }

    await workspacesStore.fetchFull(workspaceId, {
      onError: "warning",
    });
  });
}
</script>

<style scoped>
.dropdown_heading {
  padding: var(--s-3);
}
</style>
