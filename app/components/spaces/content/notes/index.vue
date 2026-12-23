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
          completed: completedItemsCount,
          total: completableItemsCount,
        }),
      }"
      :completed="completedItemsCount"
      :confetti="true"
      :total="completableItemsCount"
    />

    <!-- biome-ignore lint/a11y/noNoninteractiveElementInteractions: native HTML5 drag-and-drop requires dragover/drop on the container element; the keyboard alternative is the drag handle button (Alt + arrows) -->
    <ul
      ref="notesListRef"
      :aria-labelledby="notesHeadingId"
      :class="{
        empty: isNotesEmpty,
        masonry: isMasonryActive,
      }"
      @dragover="onListDragover"
      @drop="onListDrop"
    >
      <li
        class="empty_note_item"
        v-if="isNotesEmpty && !isNoteAdding"
      >
        <EmptyStateAction
          data-action-log="note.create.open"
          :action-label="t('empty.action')"
          :title="$t('spaces.empty_title')"
          @activate="openAddNote"
        />
      </li>

      <NotePlaceholder
        v-if="isNoteAdding && noteAddingPosition === 'start'"
        :class="{
          empty_note_item: isNotesEmpty,
        }"
        :is-loading="isCreating"
        @create="createNote"
      />

      <Note
        v-for="note in displayNotes"
        :key="note.id"
        v-model:item-selection-pending="isItemSelectionPending"
        :item-selection-active="
          isItemSelectionActive && activeItemSelectionNoteId === note.id
        "
        :note="note"
        :selected-item-ids="selectedItemIds"
        @item-selection-reset="resetItemSelection"
        @item-selection-start="startItemSelection"
        @item-selection-toggle="toggleItemSelection"
        @removed="focusAddNoteControl"
      />
    </ul>

    <div
      class="notes_end_actions"
      v-if="
        isEndNoteAdding ||
        (isMobile && notesFullSpace !== null && !isNotesEmpty && !isNoteAdding)
      "
      ref="endActionsRef"
    >
      <NotePlaceholder
        position="end"
        v-if="isEndNoteAdding"
        :is-loading="isCreating"
        @create="createNote"
      />
      <UiButton
        data-action-log="note.create.openAtEnd"
        v-else
        :icon="{
          icon: 'add',
        }"
        :id="ADD_NOTE_END_CONTROL_ID"
        @click="openAddNoteAtEnd"
      >
        {{ $t("spaces.notes.add_note") }}
      </UiButton>
    </div>

    <ContextBar
      close-action-log="note.dragMode.close"
      v-if="isNoteDragging"
      :close-label="t('drag_mode.close')"
      :is-loading="isNoteReordering"
      @close="notesUiStore.stopDragging"
    >
      <span
        class="drag_mode_summary"
        role="status"
      >
        {{ t("drag_mode.title") }}
      </span>
    </ContextBar>

    <SelectionActions
      delete-action-log="note.selection.delete.request"
      reset-action-log="note.selection.reset"
      v-if="isSelectionActive"
      v-model:open="isSelectionActionsOpen"
      :delete-action="requestSelectedDeletion"
      :is-loading="isSelectionMutationPending"
      :selected-count="selectedIds.length"
      @reset="selectionStore.close"
    >
      <template v-if="selectionActionsView === 'actions'">
        <UiButton
          data-action-log="note.selection.copy.open"
          :content-align="'left'"
          :disabled="selectedIds.length === 0"
          :icon="{
            icon: 'copy',
          }"
          :no-background="true"
          :no-border="true"
          :size="'--s-13'"
          @click="openSelectedTransfer('copy')"
        >
          {{ $t("action.copy_to") }}
        </UiButton>

        <UiButton
          data-action-log="note.selection.move.open"
          :content-align="'left'"
          :disabled="selectedIds.length === 0"
          :icon="{
            icon: 'move_item',
          }"
          :no-background="true"
          :no-border="true"
          :size="'--s-13'"
          @click="openSelectedTransfer('move')"
        >
          {{ $t("action.move_to") }}
        </UiButton>

        <UiButton
          data-action-log="note.selection.duplicate"
          :content-align="'left'"
          :disabled="selectedIds.length === 0"
          :icon="{
            icon: 'copy',
          }"
          :no-background="true"
          :no-border="true"
          :size="'--s-13'"
          @click="duplicateSelectedNotes"
        >
          {{ $t("action.duplicate") }}
        </UiButton>

        <UiButton
          data-action-log="note.selection.checklist.enable"
          :content-align="'left'"
          :disabled="!canEnableSelectedChecklist"
          :icon="{
            icon: 'check_box',
          }"
          :no-background="true"
          :no-border="true"
          :size="'--s-13'"
          @click="requestSelectedChecklistUpdate(true)"
        >
          {{ t("selection.enable_checklist") }}
        </UiButton>

        <UiButton
          data-action-log="note.selection.checklist.disable"
          :content-align="'left'"
          :disabled="!canDisableSelectedChecklist"
          :icon="{
            icon: 'check_box_outline_blank',
          }"
          :no-background="true"
          :no-border="true"
          :size="'--s-13'"
          @click="requestSelectedChecklistUpdate(false)"
        >
          {{ t("selection.disable_checklist") }}
        </UiButton>

        <UiButton
          data-action-log="note.selection.delete.request"
          palette="red"
          :content-align="'left'"
          :disabled="selectedIds.length === 0"
          :icon="{
            icon: 'delete',
            fixedState: true,
            palette: 'red',
            state: 'active',
          }"
          :no-background="true"
          :no-border="true"
          :size="'--s-13'"
          :use-thematic-palette="false"
          @click="requestSelectedDeletion"
        >
          {{ $t("action.delete") }}
        </UiButton>
      </template>

      <template v-else>
        <UiButton
          :content-align="'left'"
          :data-action-log="`note.selection.${selectionActionsView}.back`"
          :disabled="isSelectionMutationPending"
          :icon="{
            icon: 'arrow_back',
          }"
          :no-background="true"
          :no-border="true"
          :size="'--s-13'"
          @click="selectionActionsView = 'actions'"
        >
          {{ $t("action.back") }}
        </UiButton>

        <strong class="dropdown_heading">
          {{ t(`selection.${selectionActionsView}_to_space_heading`) }}
        </strong>

        <UiDivider :thickness="'--s-1'" />

        <UiButton
          :content-align="'left'"
          :data-action-log="`note.selection.${selectionActionsView}.createSpace`"
          :disabled="isSelectionMutationPending"
          :icon="{
            icon: 'add',
          }"
          :is-loading="isNavigatingToCreate"
          :no-background="true"
          :size="'--s-13'"
          @click="transferSelectedToNewSpace"
        >
          {{ t("selection.create_space") }}
        </UiButton>

        <UiButton
          v-for="space in copyTargets"
          :key="space.id"
          :content-align="'left'"
          :data-action-log="`note.selection.${selectionActionsView}.toSpace`"
          :disabled="isSelectionMutationPending"
          :is-loading="selectedCopyTargetId === space.id"
          :no-background="true"
          :no-border="true"
          :size="'--s-13'"
          @click="transferSelectedToSpace(space.id)"
        >
          {{ space.name ?? t("selection.untitled_space") }}
        </UiButton>
      </template>
    </SelectionActions>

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

    <UiConfirmDialog
      confirm-action-log="note.deleteAll.confirm"
      type="danger"
      v-model="isDeleteAllDialogOpen"
      :cancel-label="$t('action.cancel')"
      :confirm-label="$t('action.delete')"
      :description="t('delete_all_confirm_description')"
      :is-loading="isDeleteAllPending"
      :title="t('delete_all_confirm_title')"
      @confirm="deleteAllNotes"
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
  inject,
  nextTick,
  onBeforeUnmount,
  onMounted,
  onUnmounted,
  provide,
  shallowRef,
  useTemplateRef,
  watch,
} from "vue";
import { navigateTo, useI18n, useLocalePath } from "#imports";

import type { SafeFetchOnError } from "~/types/fetch/safeFetch.js";
import type { SpaceBase } from "~~/shared/types/spaces/core.js";
import type {
  NoteBase,
  NoteBaseWithItems,
} from "~~/shared/types/spaces/values/notes/index.js";

import PATHS from "~/constants/app/paths.js";
import {
  ADD_NOTE_CONTROL_ID,
  ADD_NOTE_END_CONTROL_ID,
} from "~/constants/spaces/domIds.js";
import { NOTES_TUTORIAL_EVENTS } from "~/constants/spaces/tutorialEvents/notes.js";
import { SPACE_TYPES } from "~~/shared/constants/spaces/types.js";

import toCreationPreset from "~/utils/spaces/values/notes/toCreationPreset.js";
import NotesHelper from "~~/shared/helpers/spaces/values/notes/index.js";

import useSelectionStore from "~/stores/selection/index.js";
import useSpaceCreationStore from "~/stores/spaces/creation.js";
import useSpacesStore from "~/stores/spaces/index.ts";
import useNotesStore from "~/stores/spaces/values/notes/index.ts";
import useNotesUiStore from "~/stores/spaces/values/notes/ui.ts";

import useActiveSpace from "~/composables/useActiveSpace.js";
import useBreakpoints from "~/composables/useBreakpoints.ts";
import useContainerLoading from "~/composables/useContainerLoading.ts";
import useNotesDragAndDrop from "~/composables/useNotesDragAndDrop.js";
import useNotesFullSpace from "~/composables/useNotesFullSpace.js";
import useNotesMasonry from "~/composables/useNotesMasonry.ts";
import useSelectionContext from "~/composables/useSelectionContext.js";
import useToast from "~/composables/useToast.js";

import { SpaceTutorialEventChannelKey } from "~/components/spaces/tutorial/provideInject.js";
import { notesDragAndDropKey, notesRefreshKey } from "./provideInject.js";

import ContextBar from "~/components/shared/ContextBar/ContextBar.vue";
import EmptyStateAction from "~/components/shared/EmptyStateAction/EmptyStateAction.vue";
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

const spacesStore = useSpacesStore();
const creationStore = useSpaceCreationStore();
const notesStore = useNotesStore();
const selectionStore = useSelectionStore();
const {
  isActive: isSelectionActive,
  isPending: isSelectionMutationPending,
  selectedIds,
} = storeToRefs(selectionStore);
const {
  isActive: isItemSelectionActive,
  isPending: isItemSelectionPending,
  selectedIds: selectedItemIds,
  activate: activateItemSelection,
  reconcile: reconcileItemSelection,
  reset: resetLocalItemSelection,
  selectAll: selectAllItems,
  toggle: toggleSelectedItem,
} = useSelectionContext();
const activeItemSelectionNoteId = shallowRef<NoteBase["id"] | null>(null);
const activeSpace = useActiveSpace();
const containerLoading = useContainerLoading();
const toast = useToast();
const tutorialEventChannel = inject(SpaceTutorialEventChannelKey, null);

const notesUiStore = useNotesUiStore();
const {
  isDeleteAllDialogOpen,
  isNoteAdding,
  isNoteCreating: isCreating,
  isNoteDragging,
  isNoteReordering,
  noteAddingPosition,
} = storeToRefs(notesUiStore);

const { isMobile } = useBreakpoints();
const isEndNoteAdding = computed(
  () => isNoteAdding.value && noteAddingPosition.value === "end",
);
const endActionsRef = useTemplateRef<HTMLElement>("endActionsRef");
let notesGeneration = 0;

const notesHeadingId = computed(() => `notes_${activeSpace.value?.id}`);

function focusAddNoteControl() {
  nextTick(() => document.getElementById(ADD_NOTE_CONTROL_ID)?.focus());
}

/**
 * Open the existing add-note form from the empty-state card.
 */
function openAddNote() {
  if (isCreating.value) {
    return;
  }
  noteAddingPosition.value = "start";
  isNoteAdding.value = true;
}

/**
 * Reveal the creation form after the complete mobile notes grid.
 */
function openAddNoteAtEnd() {
  if (isCreating.value) {
    return;
  }
  noteAddingPosition.value = "end";
  isNoteAdding.value = true;
  nextTick(() => {
    if (isEndNoteAdding.value) {
      endActionsRef.value?.scrollIntoView({
        behavior: "instant",
        block: "nearest",
      });
    }
  });
}

/**
 * Full active space (notes with their items and settings), `null`
 * while it is not loaded yet
 */
const notesFullSpace = useNotesFullSpace();

/**
 * Re-fetch the full space data (notes with their items) and normalize
 * the notes order
 *
 * @description
 * A background re-fetch: the space area only shows the updating outline,
 * the content stays interactive. Operations that must block the area wrap
 * this call in their own blocking `containerLoading.track`. A failed refresh
 * is reported as a warning by default — the action that triggered it has
 * already succeeded
 *
 * @param onError - Error reaction of the request (see `SafeFetchOnError`)
 * @return Whether authoritative data was refreshed successfully
 */
async function __refresh(
  onError: SafeFetchOnError = "warning",
): Promise<boolean> {
  const spaceId = activeSpace.value?.id;
  if (!spaceId) {
    return false;
  }

  const generation = notesGeneration;
  const result = await spacesStore.fetchFull(spaceId, {
    onError,
  });
  if (
    !result.ok ||
    generation !== notesGeneration ||
    activeSpace.value?.id !== spaceId
  ) {
    return false;
  }

  await normalizeNotesOrder();

  return true;
}

/**
 * Re-fetch the full space data while the space area shows the
 * updating outline
 */
async function refresh(): Promise<void> {
  await containerLoading.track(__refresh, {
    blocking: false,
  });
}

/**
 * Load the full space data on mount and on the active space change
 *
 * @description
 * Unlike `refresh`, a failure here is the initial content load — it is
 * reported as an error, not as a failed background refresh
 */
async function load(): Promise<void> {
  await containerLoading.track(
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
  const spaceId = activeSpace.value?.id;
  if (!spaceId) {
    return;
  }

  const generation = notesGeneration;
  const updates = NotesHelper.getAfterIdUpdates(sortedNotes.value);

  for (const { noteId, afterId } of updates) {
    if (generation !== notesGeneration || activeSpace.value?.id !== spaceId) {
      return;
    }
    // biome-ignore lint/performance/noAwaitInLoops: updates are sequential by design — a chain is re-linked in order
    await notesStore.update(
      spaceId,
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
onBeforeUnmount(() => {
  notesGeneration += 1;
});
onUnmounted(() => {
  notesUiStore.reset();
  resetItemSelection();
});
watch(
  () => activeSpace.value?.id,
  () => {
    notesGeneration += 1;
    // The "add note" and "drag" modes belong to the previous space —
    // reset them
    notesUiStore.reset();
    isSelectionActionsOpen.value = false;
    resetSelectedCopy();
    isDeleteSelectedDialogOpen.value = false;
    pendingDeleteIds.value = [];
    resetItemSelection();
    load();
  },
);

/** Start selection for one note and optionally preselect every item. */
function startItemSelection(noteId: NoteBase["id"], selectAll: boolean) {
  const note = notes.value.find(({ id }) => id === noteId);
  if (!note || note.items.length === 0) {
    return;
  }

  if (!activateItemSelection()) {
    return;
  }
  activeItemSelectionNoteId.value = noteId;
  if (selectAll) {
    selectAllItems(note.items.map(({ id }) => id));
  }
}

/** Toggle one item in the active note selection. */
function toggleItemSelection(noteItemId: string, selected: boolean) {
  toggleSelectedItem(noteItemId, selected);
}

/** End the active item-selection session. */
function resetItemSelection() {
  activeItemSelectionNoteId.value = null;
  resetLocalItemSelection();
}

provide(notesRefreshKey, refresh);

const notes = computed<NoteBaseWithItems[]>(
  () => notesFullSpace.value?.values ?? [],
);

watch(
  isItemSelectionActive,
  (isActive) => {
    if (!isActive) {
      activeItemSelectionNoteId.value = null;
    }
  },
  {
    flush: "sync",
  },
);
watch(
  [
    isSelectionActive,
    isItemSelectionActive,
    isNoteDragging,
  ],
  (active, previous) => {
    if (
      previous.some((wasActive, index) => wasActive && !active[index]) &&
      document.activeElement instanceof HTMLElement &&
      document.activeElement.closest(
        "[data-context-bar], [data-note-drag-handle]",
      ) !== null
    ) {
      focusAddNoteControl();
    }
  },
  {
    flush: "sync",
  },
);
watch(
  () => {
    const activeNote = notes.value.find(
      ({ id }) => id === activeItemSelectionNoteId.value,
    );
    return activeNote?.items.map(({ id }) => id) ?? null;
  },
  (validIds) => {
    if (validIds === null) {
      resetItemSelection();
      return;
    }
    reconcileItemSelection(validIds);
  },
);

const isSelectionActionsOpen = shallowRef(false);
const isDeleteAllPending = shallowRef(false);
const isDeleteSelectedDialogOpen = shallowRef(false);
const pendingDeleteIds = shallowRef<NoteBase["id"][]>([]);
const selectionActionsView = shallowRef<"actions" | "copy" | "move">("actions");
const pendingCopyNotes = shallowRef<NoteBaseWithItems[]>([]);
const pendingCopySourceSpaceId = shallowRef<SpaceBase["id"] | null>(null);
const selectedCopyTargetId = shallowRef<SpaceBase["id"] | null>(null);
const isNavigatingToCreate = shallowRef(false);

const copyTargets = computed(() =>
  spacesStore.spaces.filter(
    (space) =>
      space.type === SPACE_TYPES.NOTES &&
      space.id !== pendingCopySourceSpaceId.value,
  ),
);

/**
 * Reset the nested selected-copy destination flow.
 */
function resetSelectedCopy() {
  selectionActionsView.value = "actions";
  pendingCopyNotes.value = [];
  pendingCopySourceSpaceId.value = null;
  selectedCopyTargetId.value = null;
  isNavigatingToCreate.value = false;
}

watch(
  isSelectionActive,
  (isActive) => {
    if (!isActive) {
      isSelectionActionsOpen.value = false;
      isDeleteSelectedDialogOpen.value = false;
      pendingDeleteIds.value = [];
      resetSelectedCopy();
    }
  },
  {
    flush: "sync",
  },
);

/**
 * Capture selected notes and apply their checklist target immediately.
 *
 * @param enabled - Checklist target for every selected note
 */
function requestSelectedChecklistUpdate(enabled: boolean) {
  const spaceId = activeSpace.value?.id;
  if (
    !(spaceId && hasValidSelectedNotes.value) ||
    isSelectionMutationPending.value
  ) {
    return;
  }

  const noteIds = selectedNotes.value.map(({ id }) => id);
  return setSelectedChecklist(spaceId, noteIds, enabled);
}

/**
 * Set checklist mode for the captured selected notes and refresh the source.
 *
 * @param spaceId - Space captured with the selection
 * @param noteIds - Selected note ids
 * @param enabled - Checklist target for every selected note
 */
async function setSelectedChecklist(
  spaceId: SpaceBase["id"],
  noteIds: readonly NoteBase["id"][],
  enabled: boolean,
) {
  if (noteIds.length === 0 || isSelectionMutationPending.value) {
    return;
  }

  const isCurrent = selectionStore.capture();
  isSelectionMutationPending.value = true;
  let isUpdated = false;

  await containerLoading.track(async () => {
    const result = await notesStore.setChecklistMany(
      spaceId,
      noteIds.map((id) => ({
        enabled,
        id,
      })),
    );
    if (!(result.ok && isCurrent())) {
      return;
    }

    isUpdated = true;
    if (activeSpace.value?.id === spaceId) {
      await __refresh();
    }
  });

  if (!isCurrent()) {
    return;
  }
  isSelectionMutationPending.value = false;
  if (!(isUpdated && activeSpace.value?.id === spaceId)) {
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
  selectionStore.reset();
}

/**
 * Capture selected notes in source display order and open the destination view.
 */
function openSelectedTransfer(operation: "copy" | "move") {
  const spaceId = activeSpace.value?.id;
  if (
    !spaceId ||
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
  pendingCopySourceSpaceId.value = spaceId;
  selectionActionsView.value = operation;
}

/**
 * Copy the captured notes into an existing Notes space.
 *
 * @param targetSpaceId - Destination space id
 */
async function transferSelectedToSpace(targetSpaceId: SpaceBase["id"]) {
  const sourceSpaceId = pendingCopySourceSpaceId.value;
  const noteIds = pendingCopyNotes.value.map((note) => note.id);
  const operation = selectionActionsView.value;
  if (
    !sourceSpaceId ||
    noteIds.length === 0 ||
    operation === "actions" ||
    isSelectionMutationPending.value
  ) {
    return;
  }

  selectedCopyTargetId.value = targetSpaceId;
  const isCurrent = selectionStore.capture();
  isSelectionMutationPending.value = true;
  const result = await notesStore[
    operation === "copy" ? "copyMany" : "moveMany"
  ](sourceSpaceId, noteIds, targetSpaceId);
  if (!isCurrent()) {
    return;
  }
  selectedCopyTargetId.value = null;

  if (!result.ok) {
    isSelectionMutationPending.value = false;
    return;
  }

  if (operation === "move" && activeSpace.value?.id === sourceSpaceId) {
    await __refresh();
  }
  if (!isCurrent()) {
    return;
  }
  isSelectionMutationPending.value = false;

  toast.show({
    description: t(`selection.${operation}_success`),
    type: "success",
  });
  isSelectionActionsOpen.value = false;
  resetSelectedCopy();

  if (activeSpace.value?.id === sourceSpaceId) {
    selectionStore.reset();
  }
}

/**
 * Store the captured notes as a creation preset and open space creation.
 */
async function transferSelectedToNewSpace() {
  const operation = selectionActionsView.value;
  if (
    pendingCopyNotes.value.length === 0 ||
    !pendingCopySourceSpaceId.value ||
    operation === "actions" ||
    isSelectionMutationPending.value
  ) {
    return;
  }

  isNavigatingToCreate.value = true;
  const isCurrent = selectionStore.capture();
  isSelectionMutationPending.value = true;
  if (operation === "copy") {
    creationStore.setPreset(toCreationPreset(pendingCopyNotes.value));
  } else {
    creationStore.setPostAction({
      data: {
        action: "moveNotes",
        noteIds: pendingCopyNotes.value.map((note) => note.id),
        sourceSpaceId: pendingCopySourceSpaceId.value,
      },
      type: SPACE_TYPES.NOTES,
    });
  }

  const navigationResult = await navigateTo({
    path: localePath(PATHS.CREATE),
    query: {
      type: SPACE_TYPES.NOTES,
    },
  });
  if (!isCurrent()) {
    return;
  }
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
 * Success ends the selection session only when the same space remains
 * active after its refresh. Failure keeps every selected id for retry.
 */
async function duplicateSelectedNotes() {
  const spaceId = activeSpace.value?.id;
  if (
    !spaceId ||
    selectedIds.value.length === 0 ||
    isSelectionMutationPending.value
  ) {
    return;
  }

  const noteIds = [
    ...selectedIds.value,
  ];
  isSelectionActionsOpen.value = false;
  const isCurrent = selectionStore.capture();
  isSelectionMutationPending.value = true;
  let isDuplicated = false;

  await containerLoading.track(async () => {
    const result = await notesStore.duplicateMany(spaceId, noteIds);
    if (!(result.ok && isCurrent())) {
      return;
    }

    isDuplicated = true;
    if (activeSpace.value?.id === spaceId) {
      await __refresh();
    }
  });

  if (!isCurrent()) {
    return;
  }
  isSelectionMutationPending.value = false;

  if (!(isDuplicated && activeSpace.value?.id === spaceId)) {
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

  if (notesFullSpace.value?.settings.deleteNotesWithoutConfirm === true) {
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
 * selection mode only after the active space has been refreshed.
 */
async function deleteSelectedNotes() {
  const spaceId = activeSpace.value?.id;
  if (
    !spaceId ||
    pendingDeleteIds.value.length === 0 ||
    isSelectionMutationPending.value
  ) {
    return;
  }

  const noteIds = [
    ...pendingDeleteIds.value,
  ];
  const isCurrent = selectionStore.capture();
  isSelectionMutationPending.value = true;
  let isDeleted = false;

  await containerLoading.track(async () => {
    const result = await notesStore.removeMany(spaceId, noteIds);
    if (!(result.ok && isCurrent())) {
      return;
    }

    isDeleted = true;
    if (activeSpace.value?.id === spaceId) {
      await __refresh();
    }
  });

  if (!isCurrent()) {
    return;
  }
  isSelectionMutationPending.value = false;

  if (!isDeleted) {
    return;
  }

  isDeleteSelectedDialogOpen.value = false;
  pendingDeleteIds.value = [];
  selectionStore.reset();

  if (activeSpace.value?.id === spaceId) {
    focusAddNoteControl();
  }
}

/**
 * Delete every note atomically and refresh the active space.
 *
 * @description
 * The dialog is always required for this destructive bulk action. Failure
 * keeps it open for retry; success resets any note selection only while the
 * same space remains active.
 */
async function deleteAllNotes() {
  const spaceId = activeSpace.value?.id;
  if (!spaceId || isDeleteAllPending.value) {
    return;
  }

  isDeleteAllPending.value = true;
  let isDeleted = false;

  await containerLoading.track(async () => {
    const result = await notesStore.removeAll(spaceId);
    if (!result.ok) {
      return;
    }

    isDeleted = true;
    if (activeSpace.value?.id === spaceId) {
      await __refresh();
    }
  });

  isDeleteAllPending.value = false;
  if (!isDeleted) {
    return;
  }

  isDeleteAllDialogOpen.value = false;
  if (activeSpace.value?.id !== spaceId) {
    return;
  }

  selectionStore.reset();
  focusAddNoteControl();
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
const sortedNotes = computed<NoteBaseWithItems[]>(() =>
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
const { isActive: isMasonryActive } = useNotesMasonry({
  listRef: notesListRef,
});
const notesDragAndDrop = useNotesDragAndDrop({
  notes: sortedNotes,
  notesListRef,
  refresh,
});
const { displayNotes, onListDragover, onListDrop } = notesDragAndDrop;

/**
 * Whether the loaded active space has no notes to render.
 *
 * @description
 * Waiting for the full entity prevents a false empty state while the initial
 * request is still in flight.
 */
const isNotesEmpty = computed(
  () => notesFullSpace.value !== null && displayNotes.value.length === 0,
);

provide(notesDragAndDropKey, notesDragAndDrop);

const completableItemsCount = computed(() =>
  notes.value.reduce(
    (acc, note) => acc + (note.canBeComplete ? note.items.length : 0),
    0,
  ),
);
const completedItemsCount = computed(() =>
  notes.value.reduce(
    (acc, note) =>
      acc +
      (note.canBeComplete
        ? note.items.filter((item) => item.complete).length
        : 0),
    0,
  ),
);

/**
 * Progress bar visibility comes from the full space settings (the list
 * response carries no type-specific settings)
 */
const isProgressBarVisible = computed(
  () => notesFullSpace.value?.settings.progressBar === true,
);

/**
 * Create a note at the insertion point selected by its opening control.
 *
 * @description
 * The upper form creates a new head and re-links the previous first note.
 * The mobile footer instead links directly to the last note, preserving its
 * final position through refresh. Capture the origin and generation before
 * awaiting requests so old completions cannot alter a different space's UI.
 *
 * @param name - Name of the note to create, or null for an untitled note
 */
async function createNote(name: string | null) {
  const spaceId = activeSpace.value?.id;
  if (!spaceId || isCreating.value) {
    return;
  }

  const generation = notesGeneration;
  const position = noteAddingPosition.value;
  const afterId =
    position === "end" ? (sortedNotes.value.at(-1)?.id ?? null) : null;
  const isCurrent = () =>
    notesGeneration === generation && activeSpace.value?.id === spaceId;
  let wasCreated = false;
  let wasRefreshed = false;
  isCreating.value = true;

  try {
    await containerLoading.track(
      async () => {
        const result = await notesStore.create(spaceId, [
          {
            id: null,
            name,
            canBeComplete: isProgressBarVisible.value,
            palette: null,
            spaceId,
            afterId,
            // The online path delegates timestamp generation to the server.
            createdAt: null,
            updatedAt: null,
            items: [],
          },
        ]);

        if (!(result.ok && isCurrent())) {
          return;
        }

        const [createdNote] = result.data.success;
        if (!createdNote) {
          return;
        }
        wasCreated = true;

        const formerFirstNote =
          position === "start" ? sortedNotes.value[0] : null;
        if (formerFirstNote) {
          await notesStore.update(
            spaceId,
            formerFirstNote.id,
            {
              afterId: createdNote.id,
            },
            {
              onError: "silent",
            },
          );
          if (!isCurrent()) {
            return;
          }
        }

        wasRefreshed = await __refresh();
        if (isCurrent()) {
          isNoteAdding.value = false;
          isCreating.value = false;
        }
      },
      {
        blocking: false,
      },
    );
  } finally {
    if (isCurrent()) {
      isCreating.value = false;
    }
  }

  if (!(wasCreated && isCurrent())) {
    return;
  }
  await nextTick();
  if (!isCurrent()) {
    return;
  }

  if (position === "end") {
    const target =
      document.getElementById(ADD_NOTE_END_CONTROL_ID) ??
      document.getElementById(ADD_NOTE_CONTROL_ID);
    target?.focus({
      preventScroll: true,
    });
  }
  if (wasRefreshed) {
    tutorialEventChannel?.emit(NOTES_TUTORIAL_EVENTS.NOTE_CREATED);
  }
}
</script>

<style scoped>
.drag_mode_summary {
  align-self: center;
  overflow: hidden;
  padding-inline: var(--s-6);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.notes {
  display: flex;
  flex-grow: 1;
  flex-direction: column;
  gap: var(--s-8);

  min-height: 0;

  .notes_end_actions {
    width: 100%;
  }

  ul {
    --notes-column-count: 1;
    --notes-gap: var(--s-5);

    display: grid;
    grid-template-columns: repeat(var(--notes-column-count), minmax(0, 1fr));
    grid-auto-flow: row dense;
    gap: var(--notes-gap);
    width: 100%;

    &.masonry {
      grid-auto-rows: var(--s-1);
      row-gap: var(--s-0);
      align-items: start;
    }

    @media (width >= 41rem) {
      --notes-column-count: 2;
    }
    @media (width >= 58rem) {
      --notes-column-count: 3;
    }
    @media (width >= 80rem) {
      --notes-column-count: 4;
    }
    @media (width >= 99rem) {
      --notes-column-count: 5;
    }

    &.empty {
      --notes-column-count: 1;

      grid-template-columns: minmax(0, 1fr);

      @media (width >= 48rem) {
        flex-grow: 1;
        grid-template-columns: minmax(0, var(--s-18));
        align-content: center;
        justify-content: center;
      }
    }

    .empty_note_item {
      width: 100%;
    }
  }
}
</style>
