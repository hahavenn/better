<template>
  <li
    :class="{
    noComplete: !props.canBeComplete
  }"
  >
    <UiCheckbox
      data-action-log="noteValue.complete.toggle"
      style="padding: 0;"
      v-if="props.canBeComplete"
      v-model="completeState"
      :aria="{ label: props.noteValue.value }"
      :fit-content="true"
      :label-visible="false"
      :palette="props.palette"
      @toggle="checkboxToggleHandler"
    />

    <span
      aria-hidden="true"
      class="bullet"
      v-else
    >
      •
    </span>

    <UiEditableField
      class="value_field"
      ref="valueFieldRef"
      :confirm-delete="false"
      :confirm-save="false"
      :entity-label="t('value_entity')"
      :offer-delete-on-empty="true"
      :value="props.noteValue.value"
      @delete="requestDeleteNoteValue"
      @edit-start="onEditStart"
      @save="onValueSave"
    >
      <button
        class="value_text"
        data-action-log="noteValue.edit"
        type="button"
        :class="{ completed: completeState }"
      >
        {{ props.noteValue.value }}
      </button>
    </UiEditableField>

    <UiDropdown
      class="value_actions"
      ref="noteDropdownRef"
      :align="'right'"
      :is-loading="isTransferPending"
      @open-change="onDropdownOpenChange"
    >
      <template #trigger="{ open, panelId, toggle }">
        <UiButton
          aria-haspopup="true"
          data-action-log="noteValue.menu.toggle"
          :aria-controls="panelId"
          :aria-expanded="open"
          :aria-label="t('actions.menu')"
          :icon="{ icon: 'more', palette: props.palette, scale: 0.8 }"
          :is-active="open"
          :no-background="true"
          :no-border="true"
          :size="'--s-10'"
          :square="true"
          @click="toggle"
        />
      </template>

      <template v-if="dropdownView === 'actions'">
        <UiButton
          data-action-log="noteValue.edit"
          :content-align="'left'"
          :icon="{ icon: 'edit' }"
          :no-background="true"
          :no-border="true"
          :size="'--s-13'"
          @click="editValue()"
        >
          <span>{{ t("actions.edit_value") }}</span>
        </UiButton>

        <UiButton
          data-action-log="noteValue.duplicate"
          :content-align="'left'"
          :icon="{ icon: 'copy' }"
          :no-background="true"
          :no-border="true"
          :size="'--s-13'"
          @click="duplicateNoteValue"
        >
          <span>{{ t("actions.duplicate_value") }}</span>
        </UiButton>

        <UiButton
          data-action-log="noteValue.copy.open"
          :content-align="'left'"
          :icon="{ icon: 'copy' }"
          :no-background="true"
          :no-border="true"
          :size="'--s-13'"
          @click="openTransfer('copy')"
        >
          <span>{{ t("actions.copy_to") }}</span>
        </UiButton>

        <UiButton
          data-action-log="noteValue.move.open"
          :content-align="'left'"
          :icon="{ icon: 'move_item' }"
          :no-background="true"
          :no-border="true"
          :size="'--s-13'"
          @click="openTransfer('move')"
        >
          <span>{{ t("actions.move_to") }}</span>
        </UiButton>

        <UiButton
          data-action-log="noteValue.delete.request"
          :content-align="'left'"
          :icon="{ icon: 'delete', palette: 'red' }"
          :no-background="true"
          :no-border="true"
          :size="'--s-13'"
          @click="deleteNoteValueHandler"
        >
          <span>{{ t("actions.delete_value") }}</span>
        </UiButton>
      </template>

      <template v-else-if="dropdownView === 'workspaces'">
        <UiButton
          :content-align="'left'"
          :data-action-log="`noteValue.${transferOperation}.workspace.back`"
          :icon="{ icon: 'arrow_back' }"
          :no-background="true"
          :no-border="true"
          :size="'--s-13'"
          @click="backToActions"
        >
          {{ $t("action.back") }}
        </UiButton>

        <strong class="dropdown_heading">{{ transferWorkspaceHeading }}</strong>

        <UiDivider :thickness="'--s-1'" />

        <UiButton
          :content-align="'left'"
          :data-action-log="`noteValue.${transferOperation}.createWorkspace`"
          :icon="{ icon: 'add' }"
          :no-background="true"
          :size="'--s-13'"
          @click="transferToNewWorkspace"
        >
          {{ t("actions.create_workspace") }}
        </UiButton>

        <UiButton
          v-for="workspace in transferWorkspaces"
          :key="workspace.id"
          :aria-label="
            workspace.id === activeWorkspaceId
              ? t('current_workspace_a11y', {
                  name: workspace.name ?? t('untitled_workspace'),
                })
              : undefined
          "
          :content-align="'left'"
          :data-action-log="`noteValue.${transferOperation}.workspace.select`"
          :is-active="workspace.id === activeWorkspaceId"
          :no-background="true"
          :no-border="true"
          :size="'--s-13'"
          @click="selectWorkspace(workspace.id)"
        >
          <span
            class="workspace_target"
            :class="{ current: workspace.id === activeWorkspaceId }"
          >
            <UiIcon
              icon="chevron_right"
              v-if="workspace.id === activeWorkspaceId"
            />
            {{ workspace.name ?? t("untitled_workspace") }}
          </span>
        </UiButton>
      </template>

      <template v-else>
        <UiButton
          :content-align="'left'"
          :data-action-log="`noteValue.${transferOperation}.back`"
          :icon="{ icon: 'arrow_back' }"
          :no-background="true"
          :no-border="true"
          :size="'--s-13'"
          @click="backToWorkspaces"
        >
          {{ $t("action.back") }}
        </UiButton>

        <strong class="dropdown_heading">
          {{
            t("notes_in_workspace", {
              name: selectedWorkspaceName,
            })
          }}
        </strong>

        <UiDivider :thickness="'--s-1'" />

        <p
          class="empty_targets"
          v-if="targetNotes.length === 0"
        >
          {{ t("no_target_notes") }}
        </p>

        <UiButton
          v-for="note in targetNotes"
          v-else
          :key="note.id"
          :content-align="'left'"
          :data-action-log="`noteValue.${transferOperation}`"
          :no-background="true"
          :no-border="true"
          :size="'--s-13'"
          @click="transferToNote(note.id)"
        >
          {{ note.name ?? t("untitled_note") }}
        </UiButton>
      </template>
    </UiDropdown>

    <UiConfirmDialog
      confirm-action-log="noteValue.delete.confirm"
      type="danger"
      v-model="isDeleteDialogOpen"
      :cancel-label="$t('action.cancel')"
      :confirm-label="$t('action.delete')"
      :description="
        t('delete_confirm_description', {
          value: props.noteValue.value,
        })
      "
      :is-loading="isDeleting"
      :title="t('delete_confirm_title')"
      @confirm="deleteNoteValue"
    />
  </li>
</template>

<i18n
  lang="json"
  src="./NoteValue.locales.json"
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
  shallowRef,
  useTemplateRef,
  watch,
} from "vue";
import { navigateTo, useI18n, useLocalePath } from "#imports";

import type { NotesCreationPostAction } from "~/components/workspaces/creation/notes/types.js";
import type { AutoGeneratedPalettes } from "~/types/color/autoGeneratedPalettes.js";
import type { WorkspaceBase } from "~~/shared/types/workspaces/core.js";
import type {
  NoteBase,
  NoteBaseWithValues,
} from "~~/shared/types/workspaces/values/notes/index.js";
import type { NoteValueBase } from "~~/shared/types/workspaces/values/notes/values/notesValues.js";

import PATHS from "~/constants/app/paths.js";
import { WORKSPACE_TYPES } from "~~/shared/constants/workspaces/types.js";

import toCreationPreset from "~/utils/workspaces/values/notes/values/toCreationPreset.js";

import useWorkspaceCreationStore from "~/stores/workspaces/creation.js";
import useWorkspacesStore from "~/stores/workspaces/index.js";
import useNotesValuesStore from "~/stores/workspaces/values/notes/values/notesValues.js";

import useActiveWorkspace from "~/composables/useActiveWorkspace.js";
import useContainerLoading from "~/composables/useContainerLoading.ts";
import useNotesFullWorkspace from "~/composables/useNotesFullWorkspace.js";
import useToast from "~/composables/useToast.js";

import { notesRefreshKey } from "./provideInject.js";

import UiButton from "~/components/ui/Button/UiButton.vue";
import UiCheckbox from "~/components/ui/Checkbox/UiCheckbox.vue";
import UiConfirmDialog from "~/components/ui/ConfirmDialog/UiConfirmDialog.vue";
import UiDivider from "~/components/ui/Divider/UiDivider.vue";
import UiDropdown from "~/components/ui/Dropdown/UiDropdown.vue";
import UiEditableField from "~/components/ui/EditableField/UiEditableField.vue";
import UiIcon from "~/components/ui/Icon/UiIcon.vue";

const { t } = useI18n({
  useScope: "local",
});
const localePath = useLocalePath();

const props = defineProps<{
  canBeComplete: NoteBase["canBeComplete"];
  noteId: NoteBase["id"];
  noteValue: NoteValueBase;
  palette: AutoGeneratedPalettes;
}>();

const emit = defineEmits<{
  /**
   * The value text edit mode started — the textarea grows the note's
   * accordion content, so the parent has to recalculate its height
   */
  editStart: [];

  /** The note value was deleted — the parent has to restore focus */
  removed: [];
}>();

const refreshInject = inject(notesRefreshKey);

const activeWorkspace = useActiveWorkspace();
const activeWorkspaceId = computed(() => activeWorkspace.value?.id ?? null);

const containerLoading = useContainerLoading();

const notesValuesStore = useNotesValuesStore();
const workspacesStore = useWorkspacesStore();
const creationStore = useWorkspaceCreationStore();
const toast = useToast();
const { workspaces } = storeToRefs(workspacesStore);

const valueFieldRef =
  useTemplateRef<InstanceType<typeof UiEditableField>>("valueFieldRef");

const completeState = shallowRef(props.noteValue.complete);

const borderColorFocus = computed(
  () => `var(--plt-${props.palette}-border-focus)`,
);

type TransferOperation = "copy" | "move";

const dropdownView = shallowRef<"actions" | "notes" | "workspaces">("actions");
const transferOperation = shallowRef<TransferOperation | null>(null);
const targetNotes = shallowRef<NoteBaseWithValues[]>([]);
const selectedWorkspaceId = shallowRef<WorkspaceBase["id"] | null>(null);
const selectedTargetNoteId = shallowRef<NoteBase["id"] | null>(null);
const isTargetWorkspaceLoading = shallowRef(false);
const isNavigatingToCreate = shallowRef(false);
const isTransferPending = computed(
  () =>
    isTargetWorkspaceLoading.value ||
    selectedTargetNoteId.value !== null ||
    isNavigatingToCreate.value,
);
const transferWorkspaceHeading = computed(() =>
  transferOperation.value === "move"
    ? t("move_to_workspace_heading")
    : t("copy_to_workspace_heading"),
);
const transferWorkspaces = computed(() =>
  workspaces.value.filter(
    (workspace) => workspace.type === WORKSPACE_TYPES.NOTES,
  ),
);
const selectedWorkspaceName = computed(() => {
  const workspace = workspaces.value.find(
    ({ id }) => id === selectedWorkspaceId.value,
  );
  return workspace?.name ?? t("untitled_workspace");
});

/**
 * Update the note value's complete state and re-fetch the full workspace
 *
 * @description
 * The full entity is re-fetched after the update (no optimistic local
 * changes), so the local checkbox state is synced from the fresh data. The
 * checkbox flips itself before the request, so on failure its state is rolled
 * back to the stored one — the user can retry by toggling it again
 */
async function checkboxToggleHandler(state: boolean) {
  const workspaceId = activeWorkspace.value?.id;
  if (!workspaceId) {
    return;
  }

  await containerLoading.track(async () => {
    const result = await notesValuesStore.update(
      workspaceId,
      props.noteId,
      props.noteValue.id,
      {
        complete: state,
      },
    );

    if (!result.ok) {
      completeState.value = props.noteValue.complete;
      return;
    }

    await refreshInject?.();
  });
}

/**
 * Update the note value's text and re-fetch the full workspace
 *
 * @description
 * The full entity is re-fetched after the update (no optimistic local
 * changes). An empty value is not sent to the server (the schema doesn't
 * allow it) — the edit is discarded instead. On failure the edit mode is
 * re-entered with the entered text, so the user can retry without retyping
 *
 * @param value - New (already trimmed) value text
 */
async function onValueSave(value: string) {
  if (value.length === 0) {
    return;
  }

  const workspaceId = activeWorkspace.value?.id;
  if (!workspaceId) {
    return;
  }

  await containerLoading.track(async () => {
    const result = await notesValuesStore.update(
      workspaceId,
      props.noteId,
      props.noteValue.id,
      {
        value,
      },
    );

    if (!result.ok) {
      valueFieldRef.value?.startEditing(value);
      return;
    }

    await refreshInject?.();
  });
}

/**
 * Forward the started edit mode to the parent — the textarea grows the
 * note's accordion content, so the parent recalculates its height
 */
function onEditStart() {
  emit("editStart");
}

/**
 * Enter the value text edit mode (keyboard entry via the focused text)
 */
function startEditing() {
  valueFieldRef.value?.startEditing();
}

/**
 * Enter the value text edit mode via the dropdown option
 *
 * @description
 * The dropdown is closed before entering the edit mode — the textarea
 * replaces the text and grows the accordion, the menu is no longer needed
 */
function editValue() {
  noteDropdownRef.value?.toggle();
  startEditing();
}

/**
 * Duplicate the note value and re-fetch the full workspace
 *
 * @description
 * The dropdown is closed right away — the values list grows after the
 * refresh, the menu is no longer needed
 */
async function duplicateNoteValue() {
  const workspaceId = activeWorkspace.value?.id;
  if (!workspaceId) {
    return;
  }

  noteDropdownRef.value?.toggle();

  await containerLoading.track(async () => {
    const result = await notesValuesStore.duplicate(
      workspaceId,
      props.noteId,
      props.noteValue.id,
    );
    if (!result.ok) {
      return;
    }

    await refreshInject?.();
  });
}

const noteDropdownRef =
  useTemplateRef<InstanceType<typeof UiDropdown>>("noteDropdownRef");

/**
 * Open the workspace picker for a value transfer operation.
 *
 * @param operation - Copy or move
 */
function openTransfer(operation: TransferOperation) {
  transferOperation.value = operation;
  dropdownView.value = "workspaces";
}

/** Return from target workspaces to the note value actions. */
function backToActions() {
  transferOperation.value = null;
  dropdownView.value = "actions";
}

/**
 * Load and show notes from the selected workspace.
 *
 * @param workspaceId - Selected workspace id
 */
async function selectWorkspace(workspaceId: WorkspaceBase["id"]) {
  if (isTransferPending.value) {
    return;
  }

  if (workspaceId === activeWorkspace.value?.id) {
    const currentNotes = notesFullWorkspace.value?.values ?? [];
    targetNotes.value = currentNotes.filter(({ id }) => id !== props.noteId);
    selectedWorkspaceId.value = workspaceId;
    dropdownView.value = "notes";
    return;
  }

  isTargetWorkspaceLoading.value = true;
  const result = await workspacesStore.getFull(workspaceId);
  isTargetWorkspaceLoading.value = false;

  if (!(result.ok && result.data.type === WORKSPACE_TYPES.NOTES)) {
    return;
  }

  targetNotes.value = result.data.values;
  selectedWorkspaceId.value = workspaceId;
  dropdownView.value = "notes";
}

/**
 * Return from target notes to workspaces.
 */
function backToWorkspaces() {
  targetNotes.value = [];
  selectedWorkspaceId.value = null;
  dropdownView.value = "workspaces";
}

/**
 * Copy or move the value to an existing note.
 *
 * @param targetNoteId - Destination note id
 */
async function transferToNote(targetNoteId: NoteBase["id"]) {
  const sourceWorkspaceId = activeWorkspace.value?.id;
  const targetWorkspaceId = selectedWorkspaceId.value;
  const operation = transferOperation.value;
  if (
    !(
      sourceWorkspaceId &&
      targetWorkspaceId &&
      operation &&
      !isTransferPending.value
    )
  ) {
    return;
  }

  selectedTargetNoteId.value = targetNoteId;
  const result = await notesValuesStore[operation](
    sourceWorkspaceId,
    props.noteId,
    props.noteValue.id,
    {
      targetNoteId,
      targetWorkspaceId,
    },
  );

  if (!result.ok) {
    selectedTargetNoteId.value = null;
    return;
  }

  toast.show({
    description: t(operation === "copy" ? "copy_success" : "move_success"),
    type: "success",
  });

  if (operation === "move" || targetWorkspaceId === sourceWorkspaceId) {
    await refreshInject?.();
  }

  selectedTargetNoteId.value = null;
  await nextTick();
  noteDropdownRef.value?.toggle();
}

/**
 * Store a copy preset or move intent and navigate to workspace creation.
 */
async function transferToNewWorkspace() {
  const operation = transferOperation.value;
  const sourceWorkspaceId = activeWorkspace.value?.id;
  if (!(operation && sourceWorkspaceId && !isTransferPending.value)) {
    return;
  }

  isNavigatingToCreate.value = true;
  if (operation === "copy") {
    creationStore.setPreset(toCreationPreset(props.noteValue));
  } else {
    creationStore.setPostAction({
      data: {
        action: "moveNoteValue",
        noteId: props.noteId,
        noteValueId: props.noteValue.id,
        sourceWorkspaceId,
      } satisfies NotesCreationPostAction,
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
  }
}

/**
 * Reset internal transfer navigation after the dropdown closes.
 *
 * @param open - Current dropdown state
 */
function onDropdownOpenChange(open: boolean) {
  if (open) {
    return;
  }

  dropdownView.value = "actions";
  transferOperation.value = null;
  targetNotes.value = [];
  selectedWorkspaceId.value = null;
  selectedTargetNoteId.value = null;
  isTargetWorkspaceLoading.value = false;
  isNavigatingToCreate.value = false;
}

const isDeleteDialogOpen = shallowRef(false);
/**
 * Whether the note value deletion request is in flight
 *
 * @description
 * Puts the delete dialog into the loading state (loader on the confirm button,
 * closing blocked) and blocks repeated confirmations until the delete +
 * refetch round trip is finished
 */
const isDeleting = shallowRef(false);

/**
 * Full active workspace (notes with their values and settings), `null`
 * while it is not loaded yet
 */
const notesFullWorkspace = useNotesFullWorkspace();

/**
 * Do note values get deleted without a confirmation dialog
 */
const isDeleteNoteValuesWithoutConfirm = computed(
  () =>
    notesFullWorkspace.value?.settings.deleteNoteValuesWithoutConfirm === true,
);

/**
 * Delete the note value and re-fetch the full workspace
 *
 * @description
 * The dialog stays open until the deletion finishes (see UiConfirmDialog),
 * then closes via the model. A repeated confirmation cannot start a second
 * deletion while the first one is still running. On failure it stays open, so
 * the user can retry the deletion
 */
async function deleteNoteValue() {
  const workspaceId = activeWorkspace.value?.id;
  if (!workspaceId || isDeleting.value) {
    return;
  }

  isDeleting.value = true;

  let isDeleted = false;

  await containerLoading.track(async () => {
    const result = await notesValuesStore.remove(
      workspaceId,
      props.noteId,
      props.noteValue.id,
    );
    if (!result.ok) {
      return;
    }

    isDeleted = true;

    await refreshInject?.();
  });

  isDeleting.value = false;

  // Keep the dialog open so the user can retry the deletion
  if (!isDeleted) {
    return;
  }

  isDeleteDialogOpen.value = false;
  emit("removed");
}

/**
 * Request the deletion of the value — right away or via the confirmation
 * dialog, depending on the workspace's `deleteNoteValuesWithoutConfirm`
 * setting
 *
 * @description
 * Shared by the dropdown option and the Backspace request of the editable
 * field (the field itself does not confirm the deletion, see `confirmDelete`
 * on `UiEditableField`) — so the user is never asked to confirm twice
 */
function requestDeleteNoteValue() {
  if (isDeleteNoteValuesWithoutConfirm.value) {
    deleteNoteValue();

    return;
  }

  isDeleteDialogOpen.value = true;
}

/**
 * Delete the note value via the dropdown option
 *
 * @description
 * The dropdown is closed right away — otherwise it would remain open behind
 * the dialog after the latter is dismissed
 */
function deleteNoteValueHandler() {
  noteDropdownRef.value?.toggle();
  requestDeleteNoteValue();
}

watch(
  () => props.noteValue.complete,
  (v, o) => {
    if (v !== o) {
      completeState.value = v;
    }
  },
);
</script>

<style scoped>
li {
  display: flex;
  gap: var(--s-4);
  align-items: flex-start;

  margin-inline: var(--s-6);

  &:first-of-type {
    margin-top: var(--s-5);
  }
  &:last-of-type {
    margin-bottom: var(--s-5);
  }

  &.noComplete {
    padding-left: var(--s-3);
  }

  .bullet {
    flex-shrink: 0;
  }

  .value_field {
    flex: 1;
    min-width: 0;

    .value_text {
      padding: 0;

      font: inherit;
      text-align: left;
      color: inherit;

      cursor: text;
      overflow-wrap: anywhere;

      background-color: transparent;

      border: none;

      &:focus-visible {
        outline: var(--outline-1) solid v-bind(borderColorFocus);
        outline-offset: var(--s-2);
        border-radius: var(--br-1);
      }

      &.completed {
        text-decoration: line-through;
      }
    }
  }

  .value_actions {
    flex-shrink: 0;

    .dropdown_heading,
    .empty_targets {
      padding: var(--s-3);
    }

    .dropdown_heading {
      display: -webkit-box;
      overflow: hidden;
      overflow-wrap: anywhere;
      line-clamp: 2;
      -webkit-box-orient: vertical;
      -webkit-line-clamp: 2;
    }

    .workspace_target {
      display: flex;
      gap: var(--s-3);
      align-items: center;

      &.current {
        font-weight: 700;
      }
    }
  }
}
</style>
