<template>
  <strong class="dropdown_heading">
    {{ t("sections.actions") }}
  </strong>

  <UiButton
    data-action-log="note.selection.start"
    :content-align="'left'"
    :disabled="isSelectionActive || isContextSwitchBlocked"
    :icon="{
      icon: 'check_circle',
    }"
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
    :disabled="notes.length === 0 || isContextSwitchBlocked"
    :icon="{
      icon: areAllNotesSelected ? 'close' : 'check_circle',
    }"
    :no-background="true"
    :no-border="true"
    :size="'--s-13'"
    @click="toggleAllNotes"
  >
    {{
      areAllNotesSelected
        ? $t("action.clear_selection")
        : $t("action.select_all")
    }}
  </UiButton>

  <UiButton
    data-action-log="note.collapseAll"
    :content-align="'left'"
    :icon="{
      icon: 'collapse',
    }"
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
    :icon="{
      icon: 'expand',
    }"
    :no-background="true"
    :no-border="true"
    :size="'--s-13'"
    @click="setAllExpanded(true)"
  >
    {{ t("expand_all") }}
  </UiButton>

  <UiButton
    data-action-log="note.deleteAll.request"
    palette="red"
    :content-align="'left'"
    :disabled="notes.length === 0"
    :icon="{
      icon: 'delete_sweep',
      fixedState: true,
      palette: 'red',
      state: 'active',
    }"
    :no-background="true"
    :no-border="true"
    :size="'--s-13'"
    :use-thematic-palette="false"
    @click="requestDeleteAll"
  >
    {{ t("delete_all") }}
  </UiButton>

  <UiDivider :thickness="'--s-1'" />

  <strong class="dropdown_heading">
    {{ t("sections.settings") }}
  </strong>

  <UiCheckbox
    data-action-log="space.settings.progressBar.toggle"
    full-hover
    no-background
    v-model="spaceProgressBar"
    :label="t('progress_bar')"
  />

  <UiCheckbox
    data-action-log="space.settings.defaultExpanded.toggle"
    full-hover
    no-background
    v-model="spaceCollapseOnOpen"
    :label="t('default_expanded')"
  />

  <UiCheckbox
    data-action-log="space.settings.deleteNotesWithoutConfirm.toggle"
    full-hover
    no-background
    v-model="spaceDeleteNotesWithoutConfirm"
    :label="$t('spaces.notes.settings.delete_notes_without_confirm')"
  />

  <UiCheckbox
    data-action-log="space.settings.deleteNoteItemsWithoutConfirm.toggle"
    full-hover
    no-background
    v-model="spaceDeleteNoteItemsWithoutConfirm"
    :label="t('delete_note_items_without_confirm')"
  />

  <UiCheckbox
    data-action-log="note.dragMode.toggle"
    full-hover
    no-background
    v-if="isDesktop"
    v-model="isNoteDragging"
    :disabled="isContextSwitchBlocked"
    :label="t('drag_mode')"
    @toggle="emit('close')"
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

import type { NotesSettings } from "~~/shared/types/spaces/settings/notes.js";

import useContextModeStore from "~/stores/contextMode.js";
import useSelectionStore from "~/stores/selection/index.js";
import useSpacesStore from "~/stores/spaces/index.ts";
import useNotesUiStore from "~/stores/spaces/values/notes/ui.ts";

import useActiveSpace from "~/composables/useActiveSpace.js";
import useBreakpoints from "~/composables/useBreakpoints.ts";
import useContainerLoading from "~/composables/useContainerLoading.ts";
import useNotesFullSpace from "~/composables/useNotesFullSpace.js";

import UiButton from "~/components/ui/Button/UiButton.vue";
import UiCheckbox from "~/components/ui/Checkbox/UiCheckbox.vue";
import UiDivider from "~/components/ui/Divider/UiDivider.vue";

const { t } = useI18n({
  useScope: "local",
});

const spacesStore = useSpacesStore();
const { isBlocked: isContextSwitchBlocked } = storeToRefs(
  useContextModeStore(),
);
const selectionStore = useSelectionStore();
const activeSpace = useActiveSpace();
const containerLoading = useContainerLoading();
const { isDesktop } = useBreakpoints();
const { isActive: isSelectionActive, selectedIds } =
  storeToRefs(selectionStore);
const notesUiStore = useNotesUiStore();

const emit = defineEmits<{
  close: [];
}>();

/**
 * Start note selection and close the space actions dropdown.
 */
function startSelection() {
  if (selectionStore.activate()) {
    emit("close");
  }
}

/**
 * Full active space (notes with their values and settings), `null`
 * while it is not loaded yet
 */
const notesFullSpace = useNotesFullSpace();

const notes = computed(() => notesFullSpace.value?.values ?? []);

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
  if (notes.value.length === 0 || selectionStore.isPending) {
    return;
  }

  if (areAllNotesSelected.value) {
    selectionStore.close();
  } else {
    if (!(isSelectionActive.value || selectionStore.activate())) {
      return;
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
 * Ask the stable Notes content root to confirm deleting every note.
 */
function requestDeleteAll() {
  if (notes.value.length === 0) {
    return;
  }

  notesUiStore.isDeleteAllDialogOpen = true;
  emit("close");
}

/**
 * Notes drag mode (whether the notes' drag handles are shown)
 *
 * @description
 * Pure UI state shared with the notes content — toggled here via the
 * checkbox, consumed by the note cards to show/hide their drag handles.
 * Never persisted: the mode belongs to the current session only and is
 * reset on space change
 */
const { isNoteDragging } = storeToRefs(notesUiStore);

/**
 * Notes space progress bar setting
 *
 * @description
 * Read from the active space settings; every toggle is saved right away
 * via the spaces PATCH endpoint, then the full space is re-fetched
 * to update the progress bar in the content
 */
const spaceProgressBar = computed<boolean>({
  get: () => notesFullSpace.value?.settings.progressBar ?? false,
  set: (value) => {
    patchSettings({
      progressBar: value,
    });
  },
});

/**
 * Notes space collapse-notes-on-open setting
 *
 * @description
 * Inverted view of the space's `defaultExpanded` setting: the checkbox
 * checked means collapsed (false), unchecked means expanded (true).
 * Every toggle is saved right away via the spaces PATCH endpoint, then the
 * full space is re-fetched
 */
const spaceCollapseOnOpen = computed<boolean>({
  get: () => !(notesFullSpace.value?.settings.defaultExpanded ?? true),
  set: (value) => {
    patchSettings({
      defaultExpanded: !value,
    });
  },
});

/**
 * Notes space delete-notes-without-confirm setting
 *
 * @description
 * Read from the active space settings; every toggle is saved right away
 * via the spaces PATCH endpoint, then the full space is re-fetched
 * to update the deletion behavior in the content
 */
const spaceDeleteNotesWithoutConfirm = computed<boolean>({
  get: () => notesFullSpace.value?.settings.deleteNotesWithoutConfirm ?? false,
  set: (value) => {
    patchSettings({
      deleteNotesWithoutConfirm: value,
    });
  },
});

/**
 * Notes space delete-note-items-without-confirm setting
 *
 * @description
 * Read from the active space settings; every toggle is saved right away
 * via the spaces PATCH endpoint, then the full space is re-fetched
 * to update the deletion behavior in the content
 */
const spaceDeleteNoteItemsWithoutConfirm = computed<boolean>({
  get: () =>
    notesFullSpace.value?.settings.deleteNoteItemsWithoutConfirm ?? false,
  set: (value) => {
    patchSettings({
      deleteNoteItemsWithoutConfirm: value,
    });
  },
});

/**
 * PATCH the active space settings with a partial update, then re-fetch
 * the full space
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
  const spaceId = activeSpace.value?.id;
  if (!spaceId) {
    return;
  }

  await containerLoading.track(async () => {
    const result = await spacesStore.update(spaceId, {
      settings: partial,
    });

    if (!result.ok) {
      return;
    }

    await spacesStore.fetchFull(spaceId, {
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
