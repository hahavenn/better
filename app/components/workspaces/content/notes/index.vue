<template>
  <section class="notes">
    <h2
      class="a11y_visible"
      :id="notesHeadingId"
    >
      {{ t("list_title") }}
    </h2>

    <ProgressBar
      v-if="isProgressBarVisible"
      :aria="{
        labelledBy: notesHeadingId,
        valueText: t('progress', {
          completed: completedValuesCount,
          total: completableValuesCount,
        }),
      }"
      :completed="completedValuesCount"
      :total="completableValuesCount"
    />

    <!-- biome-ignore lint/a11y/noNoninteractiveElementInteractions: native HTML5 drag-and-drop requires dragover/drop on the container element; the keyboard alternative is the drag handle button (Alt + arrows) -->
    <ul
      ref="notesListRef"
      :aria-labelledby="notesHeadingId"
      @dragover="onListDragover"
      @drop="onListDrop"
    >
      <NotePlaceholder
        v-if="isNoteAdding"
        :is-loading="isCreating"
        @create="createNote"
      />

      <Note
        v-for="note in displayNotes"
        :key="note.id"
        :note="note"
        @removed="focusAddNoteControl"
      />
    </ul>

    <SelectionActions
      v-if="isSelectionActive"
      v-model:open="isSelectionActionsOpen"
      :is-loading="isSelectionMutationPending"
    >
      <template v-if="selectionActionsView === 'actions'">
        <UiButton
          data-action-log="note.selection.copy.open"
          :content-align="'left'"
          :disabled="selectedIds.length === 0"
          :icon="{ icon: 'copy' }"
          :no-background="true"
          :no-border="true"
          :size="'--s-13'"
          @click="openSelectedTransfer('copy')"
        >
          {{ t("selection.copy_to") }}
        </UiButton>

        <UiButton
          data-action-log="note.selection.move.open"
          :content-align="'left'"
          :disabled="selectedIds.length === 0"
          :icon="{ icon: 'move_item' }"
          :no-background="true"
          :no-border="true"
          :size="'--s-13'"
          @click="openSelectedTransfer('move')"
        >
          {{ t("selection.move_to") }}
        </UiButton>

        <UiButton
          data-action-log="note.selection.duplicate"
          :content-align="'left'"
          :disabled="selectedIds.length === 0"
          :icon="{ icon: 'copy' }"
          :no-background="true"
          :no-border="true"
          :size="'--s-13'"
          @click="duplicateSelectedNotes"
        >
          {{ t("selection.duplicate") }}
        </UiButton>

        <UiButton
          data-action-log="note.selection.checklist.enable"
          :content-align="'left'"
          :disabled="!canEnableSelectedChecklist"
          :icon="{ icon: 'check_box' }"
          :no-background="true"
          :no-border="true"
          :size="'--s-13'"
          @click="requestSelectedChecklistUpdate(true)"
        >
          {{ t("selection.enable_checklist") }}
        </UiButton>

        <UiButton
          data-action-log="note.selection.checklist.disable.request"
          :content-align="'left'"
          :disabled="!canDisableSelectedChecklist"
          :icon="{ icon: 'check_box_outline_blank' }"
          :no-background="true"
          :no-border="true"
          :size="'--s-13'"
          @click="requestSelectedChecklistUpdate(false)"
        >
          {{ t("selection.disable_checklist") }}
        </UiButton>

        <UiButton
          data-action-log="note.selection.delete.request"
          :content-align="'left'"
          :disabled="selectedIds.length === 0"
          :icon="{
            icon: 'delete',
            palette: 'red',
          }"
          :no-background="true"
          :no-border="true"
          :size="'--s-13'"
          @click="requestSelectedDeletion"
        >
          {{ t("selection.delete") }}
        </UiButton>
      </template>

      <template v-else>
        <UiButton
          :content-align="'left'"
          :data-action-log="`note.selection.${selectionActionsView}.back`"
          :disabled="isSelectionMutationPending"
          :icon="{ icon: 'arrow_back' }"
          :no-background="true"
          :no-border="true"
          :size="'--s-13'"
          @click="selectionActionsView = 'actions'"
        >
          {{ $t("action.back") }}
        </UiButton>

        <strong class="dropdown_heading">
          {{ t(`selection.${selectionActionsView}_to_workspace_heading`) }}
        </strong>

        <UiDivider :thickness="'--s-1'" />

        <UiButton
          :content-align="'left'"
          :data-action-log="`note.selection.${selectionActionsView}.createWorkspace`"
          :disabled="isSelectionMutationPending"
          :icon="{ icon: 'add' }"
          :is-loading="isNavigatingToCreate"
          :no-background="true"
          :size="'--s-13'"
          @click="transferSelectedToNewWorkspace"
        >
          {{ t("selection.create_workspace") }}
        </UiButton>

        <UiButton
          v-for="workspace in copyTargets"
          :key="workspace.id"
          :content-align="'left'"
          :data-action-log="`note.selection.${selectionActionsView}.toWorkspace`"
          :disabled="isSelectionMutationPending"
          :is-loading="selectedCopyTargetId === workspace.id"
          :no-background="true"
          :no-border="true"
          :size="'--s-13'"
          @click="transferSelectedToWorkspace(workspace.id)"
        >
          {{ workspace.name ?? t("selection.untitled_workspace") }}
        </UiButton>
      </template>
    </SelectionActions>

    <UiConfirmDialog
      confirm-action-log="note.selection.checklist.disable.confirm"
      type="danger"
      v-model="isDisableSelectedChecklistDialogOpen"
      :cancel-label="$t('action.cancel')"
      :confirm-label="t('selection.disable_checklist_confirm')"
      :description="
        t('selection.disable_checklist_confirm_description', {
          count: pendingChecklistNoteIds.length,
        })
      "
      :is-loading="isSelectionMutationPending"
      :title="t('selection.disable_checklist_confirm_title')"
      @cancel="resetSelectedChecklist"
      @confirm="confirmDisableSelectedChecklist"
    />

    <UiConfirmDialog
      confirm-action-log="note.selection.delete.confirm"
      type="danger"
      v-model="isDeleteSelectedDialogOpen"
      :cancel-label="$t('action.cancel')"
      :confirm-label="$t('action.delete')"
      :description="
        t('selection.delete_confirm_description', {
          count: pendingDeleteIds.length,
        })
      "
      :is-loading="isSelectionMutationPending"
      :title="t('selection.delete_confirm_title')"
      @confirm="deleteSelectedNotes"
    />
  </section>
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
import {
  computed,
  nextTick,
  onMounted,
  onUnmounted,
  provide,
  shallowRef,
  useTemplateRef,
  watch,
} from "vue";
import { navigateTo, useI18n, useLocalePath } from "#imports";

import type { SafeFetchOnError } from "~/types/fetch/safeFetch.js";
import type { WorkspaceBase } from "~~/shared/types/workspaces/core.js";
import type {
  NoteBase,
  NoteBaseWithValues,
} from "~~/shared/types/workspaces/values/notes/index.js";

import PATHS from "~/constants/app/paths.js";
import { ADD_NOTE_CONTROL_ID } from "~/constants/workspaces/domIds.js";
import { WORKSPACE_TYPES } from "~~/shared/constants/workspaces/types.js";

import toCreationPreset from "~/utils/workspaces/values/notes/toCreationPreset.js";
import NotesHelper from "~~/shared/helpers/workspaces/values/notes/index.js";

import useSelectionStore from "~/stores/selection/index.js";
import useWorkspaceCreationStore from "~/stores/workspaces/creation.js";
import useWorkspacesStore from "~/stores/workspaces/index.ts";
import useNotesStore from "~/stores/workspaces/values/notes/index.ts";
import useNotesUiStore from "~/stores/workspaces/values/notes/ui.ts";

import useActiveWorkspace from "~/composables/useActiveWorkspace.js";
import useContainerLoading from "~/composables/useContainerLoading.ts";
import useNotesDragAndDrop from "~/composables/useNotesDragAndDrop.js";
import useNotesFullWorkspace from "~/composables/useNotesFullWorkspace.js";
import useToast from "~/composables/useToast.js";

import { notesDragAndDropKey, notesRefreshKey } from "./provideInject.js";

import ProgressBar from "~/components/shared/ProgressBar/ProgressBar.vue";
import SelectionActions from "~/components/shared/SelectionActions/SelectionActions.vue";
import UiButton from "~/components/ui/Button/UiButton.vue";
import UiConfirmDialog from "~/components/ui/ConfirmDialog/UiConfirmDialog.vue";
import UiDivider from "~/components/ui/Divider/UiDivider.vue";
import Note from "./Note.vue";
import NotePlaceholder from "./NotePlaceholder.vue";

const { t } = useI18n({
  useScope: "local",
});
const localePath = useLocalePath();

const workspacesStore = useWorkspacesStore();
const creationStore = useWorkspaceCreationStore();
const notesStore = useNotesStore();
const selectionStore = useSelectionStore();
const { isActive: isSelectionActive, selectedIds } =
  storeToRefs(selectionStore);
const activeWorkspace = useActiveWorkspace();
const containerLoading = useContainerLoading();
const toast = useToast();

const notesUiStore = useNotesUiStore();
const { isNoteAdding } = storeToRefs(notesUiStore);

const notesHeadingId = computed(() => `notes_${activeWorkspace.value?.id}`);

function focusAddNoteControl() {
  nextTick(() => document.getElementById(ADD_NOTE_CONTROL_ID)?.focus());
}

/**
 * Full active workspace (notes with their values and settings), `null`
 * while it is not loaded yet
 */
const notesFullWorkspace = useNotesFullWorkspace();

/**
 * Re-fetch the full workspace data (notes with their values) and normalize
 * the notes order
 *
 * @description
 * A background re-fetch: the workspace area only shows the updating outline,
 * the content stays interactive. Operations that must block the area wrap
 * this call in their own blocking `containerLoading.track`. A failed refresh
 * is reported as a warning by default — the action that triggered it has
 * already succeeded
 *
 * @param onError - Error reaction of the request (see `SafeFetchOnError`)
 */
async function __refresh(onError: SafeFetchOnError = "warning") {
  const workspaceId = activeWorkspace.value?.id;
  if (!workspaceId) {
    return;
  }

  await workspacesStore.fetchFull(workspaceId, {
    onError,
  });

  await normalizeNotesOrder();
}

/**
 * Re-fetch the full workspace data while the workspace area shows the
 * updating outline
 */
function refresh() {
  return containerLoading.track(__refresh, {
    blocking: false,
  });
}

/**
 * Load the full workspace data on mount and on the active workspace change
 *
 * @description
 * Unlike `refresh`, a failure here is the initial content load — it is
 * reported as an error, not as a failed background refresh
 */
function load() {
  return containerLoading.track(
    () =>
      __refresh({
        messageKey: "errors.load_failed",
        type: "error",
      }),
    {
      blocking: false,
    },
  );
}

/**
 * Persist the sorted display order as `afterId` links
 *
 * @description
 * After a fetch the notes may carry a divergent `afterId` state (e.g. the
 * server returns several notes without `afterId`, or a just-created note
 * was inserted with `afterId: null` before the former first note). The
 * sorted order is linearized: every diverging note is patched to point to
 * its actual predecessor in that order
 */
async function normalizeNotesOrder() {
  const workspaceId = activeWorkspace.value?.id;
  if (!workspaceId) {
    return;
  }

  const updates = NotesHelper.getAfterIdUpdates(sortedNotes.value);

  for (const { noteId, afterId } of updates) {
    // biome-ignore lint/performance/noAwaitInLoops: updates are sequential by design — a chain is re-linked in order
    await notesStore.update(
      workspaceId,
      noteId,
      {
        afterId,
      },
      // A background normalization — its failure must not interrupt the user
      {
        onError: "silent",
      },
    );
  }
}

onMounted(load);
onUnmounted(notesUiStore.reset);
watch(
  () => activeWorkspace.value?.id,
  () => {
    // The "add note" and "drag" modes belong to the previous workspace —
    // reset them
    notesUiStore.reset();
    isSelectionActionsOpen.value = false;
    resetSelectedCopy();
    resetSelectedChecklist();
    isDeleteSelectedDialogOpen.value = false;
    pendingDeleteIds.value = [];
    load();
  },
);

provide(notesRefreshKey, refresh);

const notes = computed<NoteBaseWithValues[]>(
  () => notesFullWorkspace.value?.values ?? [],
);

const isSelectionActionsOpen = shallowRef(false);
const isDeleteSelectedDialogOpen = shallowRef(false);
const isDisableSelectedChecklistDialogOpen = shallowRef(false);
const isSelectionMutationPending = shallowRef(false);
const pendingDeleteIds = shallowRef<NoteBase["id"][]>([]);
const pendingChecklistNoteIds = shallowRef<NoteBase["id"][]>([]);
const pendingChecklistWorkspaceId = shallowRef<WorkspaceBase["id"] | null>(
  null,
);
const selectionActionsView = shallowRef<"actions" | "copy" | "move">("actions");
const pendingCopyNotes = shallowRef<NoteBaseWithValues[]>([]);
const pendingCopySourceWorkspaceId = shallowRef<WorkspaceBase["id"] | null>(
  null,
);
const selectedCopyTargetId = shallowRef<WorkspaceBase["id"] | null>(null);
const isNavigatingToCreate = shallowRef(false);

const copyTargets = computed(() =>
  workspacesStore.workspaces.filter(
    (workspace) =>
      workspace.type === WORKSPACE_TYPES.NOTES &&
      workspace.id !== pendingCopySourceWorkspaceId.value,
  ),
);

/**
 * Reset the nested selected-copy destination flow.
 */
function resetSelectedCopy() {
  selectionActionsView.value = "actions";
  pendingCopyNotes.value = [];
  pendingCopySourceWorkspaceId.value = null;
  selectedCopyTargetId.value = null;
  isNavigatingToCreate.value = false;
}

watch(isSelectionActive, (isActive) => {
  if (!isActive) {
    resetSelectedCopy();
    resetSelectedChecklist();
  }
});

/**
 * Clear the captured checklist update and its confirmation state.
 */
function resetSelectedChecklist() {
  isDisableSelectedChecklistDialogOpen.value = false;
  pendingChecklistNoteIds.value = [];
  pendingChecklistWorkspaceId.value = null;
}

/**
 * Capture selected notes and either apply or confirm their checklist target.
 *
 * @param enabled - Checklist target for every selected note
 */
function requestSelectedChecklistUpdate(enabled: boolean) {
  const workspaceId = activeWorkspace.value?.id;
  if (
    !(workspaceId && hasValidSelectedNotes.value) ||
    isSelectionMutationPending.value
  ) {
    return;
  }

  const noteIds = selectedNotes.value.map(({ id }) => id);
  if (enabled) {
    setSelectedChecklist(workspaceId, noteIds, true);
    return;
  }

  pendingChecklistWorkspaceId.value = workspaceId;
  pendingChecklistNoteIds.value = noteIds;
  isSelectionActionsOpen.value = false;
  isDisableSelectedChecklistDialogOpen.value = true;
}

/**
 * Apply the captured destructive checklist disable operation.
 */
function confirmDisableSelectedChecklist() {
  const workspaceId = pendingChecklistWorkspaceId.value;
  if (!workspaceId) {
    return;
  }

  return setSelectedChecklist(
    workspaceId,
    pendingChecklistNoteIds.value,
    false,
  );
}

/**
 * Set checklist mode for the captured selected notes and refresh the source.
 *
 * @param workspaceId - Workspace captured with the selection
 * @param noteIds - Selected note ids
 * @param enabled - Checklist target for every selected note
 */
async function setSelectedChecklist(
  workspaceId: WorkspaceBase["id"],
  noteIds: readonly NoteBase["id"][],
  enabled: boolean,
) {
  if (noteIds.length === 0 || isSelectionMutationPending.value) {
    return;
  }

  isSelectionMutationPending.value = true;
  let isUpdated = false;

  await containerLoading.track(async () => {
    const result = await notesStore.setChecklistMany(
      workspaceId,
      noteIds.map((id) => ({
        enabled,
        id,
      })),
    );
    if (!result.ok) {
      return;
    }

    isUpdated = true;
    if (activeWorkspace.value?.id === workspaceId) {
      await __refresh();
    }
  });

  isSelectionMutationPending.value = false;
  if (!(isUpdated && activeWorkspace.value?.id === workspaceId)) {
    return;
  }

  toast.show({
    description: t(
      enabled
        ? "selection.enable_checklist_success"
        : "selection.disable_checklist_success",
    ),
    type: "success",
  });
  isSelectionActionsOpen.value = false;
  resetSelectedChecklist();
  selectionStore.reset();
}

/**
 * Capture selected notes in source display order and open the destination view.
 */
function openSelectedTransfer(operation: "copy" | "move") {
  const workspaceId = activeWorkspace.value?.id;
  if (
    !workspaceId ||
    selectedIds.value.length === 0 ||
    isSelectionMutationPending.value
  ) {
    return;
  }

  const selectedIdSet = new Set(selectedIds.value);
  const selectedNotes = sortedNotes.value.filter((note) =>
    selectedIdSet.has(note.id),
  );
  if (selectedNotes.length !== selectedIdSet.size) {
    return;
  }

  pendingCopyNotes.value = selectedNotes;
  pendingCopySourceWorkspaceId.value = workspaceId;
  selectionActionsView.value = operation;
}

/**
 * Copy the captured notes into an existing Notes workspace.
 *
 * @param targetWorkspaceId - Destination workspace id
 */
async function transferSelectedToWorkspace(
  targetWorkspaceId: WorkspaceBase["id"],
) {
  const sourceWorkspaceId = pendingCopySourceWorkspaceId.value;
  const noteIds = pendingCopyNotes.value.map((note) => note.id);
  const operation = selectionActionsView.value;
  if (
    !sourceWorkspaceId ||
    noteIds.length === 0 ||
    operation === "actions" ||
    isSelectionMutationPending.value
  ) {
    return;
  }

  selectedCopyTargetId.value = targetWorkspaceId;
  isSelectionMutationPending.value = true;
  const result = await notesStore[
    operation === "copy" ? "copyMany" : "moveMany"
  ](sourceWorkspaceId, noteIds, targetWorkspaceId);
  selectedCopyTargetId.value = null;

  if (!result.ok) {
    isSelectionMutationPending.value = false;
    return;
  }

  if (operation === "move" && activeWorkspace.value?.id === sourceWorkspaceId) {
    await __refresh();
  }
  isSelectionMutationPending.value = false;

  toast.show({
    description: t(`selection.${operation}_success`),
    type: "success",
  });
  isSelectionActionsOpen.value = false;
  resetSelectedCopy();

  if (activeWorkspace.value?.id === sourceWorkspaceId) {
    selectionStore.reset();
  }
}

/**
 * Store the captured notes as a creation preset and open workspace creation.
 */
async function transferSelectedToNewWorkspace() {
  const operation = selectionActionsView.value;
  if (
    pendingCopyNotes.value.length === 0 ||
    !pendingCopySourceWorkspaceId.value ||
    operation === "actions" ||
    isSelectionMutationPending.value
  ) {
    return;
  }

  isNavigatingToCreate.value = true;
  isSelectionMutationPending.value = true;
  if (operation === "copy") {
    creationStore.setPreset(toCreationPreset(pendingCopyNotes.value));
  } else {
    creationStore.setPostAction({
      data: {
        action: "moveNotes",
        noteIds: pendingCopyNotes.value.map((note) => note.id),
        sourceWorkspaceId: pendingCopySourceWorkspaceId.value,
      },
      type: WORKSPACE_TYPES.NOTES,
    });
  }

  const navigationResult = await navigateTo({
    path: localePath(PATHS.CREATE),
    query: {
      type: WORKSPACE_TYPES.NOTES,
    },
  });
  if (navigationResult === false) {
    creationStore.reset();
    isNavigatingToCreate.value = false;
    isSelectionMutationPending.value = false;
  }
}

/**
 * Duplicate the selected notes atomically and refresh authoritative data.
 *
 * @description
 * Success ends the selection session only when the same workspace remains
 * active after its refresh. Failure keeps every selected id for retry.
 */
async function duplicateSelectedNotes() {
  const workspaceId = activeWorkspace.value?.id;
  if (
    !workspaceId ||
    selectedIds.value.length === 0 ||
    isSelectionMutationPending.value
  ) {
    return;
  }

  const noteIds = [
    ...selectedIds.value,
  ];
  isSelectionActionsOpen.value = false;
  isSelectionMutationPending.value = true;
  let isDuplicated = false;

  await containerLoading.track(async () => {
    const result = await notesStore.duplicateMany(workspaceId, noteIds);
    if (!result.ok) {
      return;
    }

    isDuplicated = true;
    if (activeWorkspace.value?.id === workspaceId) {
      await __refresh();
    }
  });

  isSelectionMutationPending.value = false;

  if (!(isDuplicated && activeWorkspace.value?.id === workspaceId)) {
    return;
  }

  selectionStore.reset();
}

/**
 * Capture the selected ids and either request confirmation or delete directly.
 */
function requestSelectedDeletion() {
  if (selectedIds.value.length === 0 || isSelectionMutationPending.value) {
    return;
  }

  pendingDeleteIds.value = [
    ...selectedIds.value,
  ];
  isSelectionActionsOpen.value = false;

  if (notesFullWorkspace.value?.settings.deleteNotesWithoutConfirm === true) {
    deleteSelectedNotes();
    return;
  }

  isDeleteSelectedDialogOpen.value = true;
}

/**
 * Delete the captured selection atomically and refresh authoritative data.
 *
 * @description
 * Failure keeps the selection and confirmation open for retry. Success closes
 * selection mode only after the active workspace has been refreshed.
 */
async function deleteSelectedNotes() {
  const workspaceId = activeWorkspace.value?.id;
  if (
    !workspaceId ||
    pendingDeleteIds.value.length === 0 ||
    isSelectionMutationPending.value
  ) {
    return;
  }

  const noteIds = [
    ...pendingDeleteIds.value,
  ];
  isSelectionMutationPending.value = true;
  let isDeleted = false;

  await containerLoading.track(async () => {
    const result = await notesStore.removeMany(workspaceId, noteIds);
    if (!result.ok) {
      return;
    }

    isDeleted = true;
    if (activeWorkspace.value?.id === workspaceId) {
      await __refresh();
    }
  });

  isSelectionMutationPending.value = false;

  if (!isDeleted) {
    return;
  }

  isDeleteSelectedDialogOpen.value = false;
  pendingDeleteIds.value = [];
  selectionStore.reset();

  if (activeWorkspace.value?.id === workspaceId) {
    focusAddNoteControl();
  }
}

watch(
  () => notes.value.map((note) => note.id),
  (noteIds) => selectionStore.reconcile(noteIds),
  {
    immediate: true,
  },
);

/**
 * Notes in display order: without `afterId` first (in arrival order),
 * then the notes linked via `afterId` to their predecessors
 */
const sortedNotes = computed<NoteBaseWithValues[]>(() =>
  NotesHelper.sortByAfterId(notes.value),
);

const selectedNotes = computed(() => {
  const selectedIdSet = new Set(selectedIds.value);
  return sortedNotes.value.filter(({ id }) => selectedIdSet.has(id));
});
const hasValidSelectedNotes = computed(
  () =>
    selectedIds.value.length > 0 &&
    selectedNotes.value.length === new Set(selectedIds.value).size,
);
const canEnableSelectedChecklist = computed(
  () =>
    hasValidSelectedNotes.value &&
    selectedNotes.value.some(({ canBeComplete }) => !canBeComplete),
);
const canDisableSelectedChecklist = computed(
  () =>
    hasValidSelectedNotes.value &&
    selectedNotes.value.some(({ canBeComplete }) => canBeComplete),
);

/**
 * Notes drag & drop: during a drag the notes are rendered in the live
 * preview order (`displayNotes`), persisted as `afterId` links on drop
 */
const notesListRef = useTemplateRef<HTMLElement>("notesListRef");
const notesDragAndDrop = useNotesDragAndDrop({
  notes: sortedNotes,
  notesListRef,
  refresh,
});
const { displayNotes, onListDragover, onListDrop } = notesDragAndDrop;

provide(notesDragAndDropKey, notesDragAndDrop);

const completableValuesCount = computed(() =>
  notes.value.reduce(
    (acc, note) => acc + (note.canBeComplete ? note.values.length : 0),
    0,
  ),
);
const completedValuesCount = computed(() =>
  notes.value.reduce(
    (acc, note) =>
      acc +
      (note.canBeComplete ? note.values.filter((v) => v.complete).length : 0),
    0,
  ),
);

/**
 * Progress bar visibility comes from the full workspace settings (the list
 * response carries no type-specific settings)
 */
const isProgressBarVisible = computed(
  () => notesFullWorkspace.value?.settings.progressBar === true,
);

/**
 * Whether the note creation request is in flight
 *
 * @description
 * Puts the placeholder input into the loading state (spinner on its button,
 * blocked input) and blocks repeated submits until the creation is finished
 */
const isCreating = shallowRef(false);

/**
 * Create a new note and refresh the full workspace
 *
 * @description
 * The note is completable by default when the workspace progress bar is
 * enabled and is created with `afterId: null` (a new list head). The server
 * returns notes in insertion order, so the former first note would arrive
 * before the created one and head notes are sorted by arrival order — the
 * two would swap places. To keep the created note first, the former first
 * note is re-linked to it (`afterId` = the created note's id) right away,
 * before the refresh; the refresh then only normalizes any remaining
 * divergences
 *
 * @param name - name of the note to create
 */
async function createNote(name: string) {
  const workspaceId = activeWorkspace.value?.id;
  if (!workspaceId || isCreating.value) {
    return;
  }

  isCreating.value = true;

  await containerLoading.track(
    async () => {
      const result = await notesStore.create(workspaceId, [
        {
          id: null,
          name,
          canBeComplete: isProgressBarVisible.value,
          workspaceId,
          afterId: null,
          // Timestamps are generated by the server (null = nothing to put in
          // them) — this is the online path
          createdAt: null,
          updatedAt: null,
          values: [],
        },
      ]);

      if (!result.ok) {
        // The error toast is shown by the store request; the placeholder
        // stays open with the entered name, so the user can retry
        return;
      }

      const [createdNote] = result.data.success;
      const formerFirstNote = sortedNotes.value[0];

      if (createdNote && formerFirstNote) {
        // A background re-link — the following refresh normalizes the order
        // anyway, so its failure must not interrupt the user
        await notesStore.update(
          workspaceId,
          formerFirstNote.id,
          {
            afterId: createdNote.id,
          },
          {
            onError: "silent",
          },
        );
      }

      isNoteAdding.value = false;
      await __refresh();
    },
    {
      blocking: false,
    },
  );

  isCreating.value = false;
}
</script>

<style scoped>
.notes {
  display: flex;
  flex-direction: column;
  gap: var(--s-8);

  ul {
    display: grid;
    grid-template-columns: repeat(1, minmax(0, 1fr));
    grid-auto-flow: row dense;
    gap: var(--s-5);
    width: 100%;

    @media (width >= 32rem) {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
    @media (width >= 48rem) {
      grid-template-columns: repeat(3, minmax(0, 1fr));
    }
    @media (width >= 60rem) {
      grid-template-columns: repeat(4, minmax(0, 1fr));
    }
    @media (width >= 80rem) {
      grid-template-columns: repeat(5, minmax(0, 1fr));
    }
  }
}
</style>
