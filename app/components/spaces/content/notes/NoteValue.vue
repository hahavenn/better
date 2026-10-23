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

      <template v-else-if="dropdownView === 'spaces'">
        <UiButton
          :content-align="'left'"
          :data-action-log="`noteValue.${transferOperation}.space.back`"
          :icon="{ icon: 'arrow_back' }"
          :no-background="true"
          :no-border="true"
          :size="'--s-13'"
          @click="backToActions"
        >
          {{ $t("action.back") }}
        </UiButton>

        <strong class="dropdown_heading">{{ transferSpaceHeading }}</strong>

        <UiDivider :thickness="'--s-1'" />

        <UiButton
          :content-align="'left'"
          :data-action-log="`noteValue.${transferOperation}.createSpace`"
          :icon="{ icon: 'add' }"
          :no-background="true"
          :size="'--s-13'"
          @click="transferToNewSpace"
        >
          {{ t("actions.create_space") }}
        </UiButton>

        <UiButton
          v-for="space in transferSpaces"
          :key="space.id"
          :aria-label="
            space.id === activeSpaceId
              ? t('current_space_a11y', {
                  name: space.name ?? t('untitled_space'),
                })
              : undefined
          "
          :content-align="'left'"
          :data-action-log="`noteValue.${transferOperation}.space.select`"
          :is-active="space.id === activeSpaceId"
          :no-background="true"
          :no-border="true"
          :size="'--s-13'"
          @click="selectSpace(space.id)"
        >
          <span
            class="space_target"
            :class="{ current: space.id === activeSpaceId }"
          >
            <UiIcon
              icon="chevron_right"
              v-if="space.id === activeSpaceId"
            />
            {{ space.name ?? t("untitled_space") }}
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
          @click="backToSpaces"
        >
          {{ $t("action.back") }}
        </UiButton>

        <strong class="dropdown_heading">
          {{
            t("notes_in_space", {
              name: selectedSpaceName,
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

import type { NotesCreationPostAction } from "~/components/spaces/creation/notes/types.js";
import type { AutoGeneratedPalettes } from "~/types/color/autoGeneratedPalettes.js";
import type { SpaceBase } from "~~/shared/types/spaces/core.js";
import type {
  NoteBase,
  NoteBaseWithValues,
} from "~~/shared/types/spaces/values/notes/index.js";
import type { NoteValueBase } from "~~/shared/types/spaces/values/notes/values/notesValues.js";

import PATHS from "~/constants/app/paths.js";
import { SPACE_TYPES } from "~~/shared/constants/spaces/types.js";

import toCreationPreset from "~/utils/spaces/values/notes/values/toCreationPreset.js";

import useSpaceCreationStore from "~/stores/spaces/creation.js";
import useSpacesStore from "~/stores/spaces/index.js";
import useNotesValuesStore from "~/stores/spaces/values/notes/values/notesValues.js";

import useActiveSpace from "~/composables/useActiveSpace.js";
import useContainerLoading from "~/composables/useContainerLoading.ts";
import useNotesFullSpace from "~/composables/useNotesFullSpace.js";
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

const activeSpace = useActiveSpace();
const activeSpaceId = computed(() => activeSpace.value?.id ?? null);

const containerLoading = useContainerLoading();

const notesValuesStore = useNotesValuesStore();
const spacesStore = useSpacesStore();
const creationStore = useSpaceCreationStore();
const toast = useToast();
const { spaces } = storeToRefs(spacesStore);

const valueFieldRef =
  useTemplateRef<InstanceType<typeof UiEditableField>>("valueFieldRef");

const completeState = shallowRef(props.noteValue.complete);

const borderColorFocus = computed(
  () => `var(--plt-${props.palette}-border-focus)`,
);

type TransferOperation = "copy" | "move";

const dropdownView = shallowRef<"actions" | "notes" | "spaces">("actions");
const transferOperation = shallowRef<TransferOperation | null>(null);
const targetNotes = shallowRef<NoteBaseWithValues[]>([]);
const selectedSpaceId = shallowRef<SpaceBase["id"] | null>(null);
const selectedTargetNoteId = shallowRef<NoteBase["id"] | null>(null);
const isTargetSpaceLoading = shallowRef(false);
const isNavigatingToCreate = shallowRef(false);
const isTransferPending = computed(
  () =>
    isTargetSpaceLoading.value ||
    selectedTargetNoteId.value !== null ||
    isNavigatingToCreate.value,
);
const transferSpaceHeading = computed(() =>
  transferOperation.value === "move"
    ? t("move_to_space_heading")
    : t("copy_to_space_heading"),
);
const transferSpaces = computed(() =>
  spaces.value.filter((space) => space.type === SPACE_TYPES.NOTES),
);
const selectedSpaceName = computed(() => {
  const space = spaces.value.find(({ id }) => id === selectedSpaceId.value);
  return space?.name ?? t("untitled_space");
});

/**
 * Update the note value's complete state and re-fetch the full space
 *
 * @description
 * The full entity is re-fetched after the update (no optimistic local
 * changes), so the local checkbox state is synced from the fresh data. The
 * checkbox flips itself before the request, so on failure its state is rolled
 * back to the stored one — the user can retry by toggling it again
 */
async function checkboxToggleHandler(state: boolean) {
  const spaceId = activeSpace.value?.id;
  if (!spaceId) {
    return;
  }

  await containerLoading.track(async () => {
    const result = await notesValuesStore.update(
      spaceId,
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
 * Update the note value's text and re-fetch the full space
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

  const spaceId = activeSpace.value?.id;
  if (!spaceId) {
    return;
  }

  await containerLoading.track(async () => {
    const result = await notesValuesStore.update(
      spaceId,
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
 * Duplicate the note value and re-fetch the full space
 *
 * @description
 * The dropdown is closed right away — the values list grows after the
 * refresh, the menu is no longer needed
 */
async function duplicateNoteValue() {
  const spaceId = activeSpace.value?.id;
  if (!spaceId) {
    return;
  }

  noteDropdownRef.value?.toggle();

  await containerLoading.track(async () => {
    const result = await notesValuesStore.duplicate(
      spaceId,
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
 * Open the space picker for a value transfer operation.
 *
 * @param operation - Copy or move
 */
function openTransfer(operation: TransferOperation) {
  transferOperation.value = operation;
  dropdownView.value = "spaces";
}

/** Return from target spaces to the note value actions. */
function backToActions() {
  transferOperation.value = null;
  dropdownView.value = "actions";
}

/**
 * Load and show notes from the selected space.
 *
 * @param spaceId - Selected space id
 */
async function selectSpace(spaceId: SpaceBase["id"]) {
  if (isTransferPending.value) {
    return;
  }

  if (spaceId === activeSpace.value?.id) {
    const currentNotes = notesFullSpace.value?.values ?? [];
    targetNotes.value = currentNotes.filter(({ id }) => id !== props.noteId);
    selectedSpaceId.value = spaceId;
    dropdownView.value = "notes";
    return;
  }

  isTargetSpaceLoading.value = true;
  const result = await spacesStore.getFull(spaceId);
  isTargetSpaceLoading.value = false;

  if (!(result.ok && result.data.type === SPACE_TYPES.NOTES)) {
    return;
  }

  targetNotes.value = result.data.values;
  selectedSpaceId.value = spaceId;
  dropdownView.value = "notes";
}

/**
 * Return from target notes to spaces.
 */
function backToSpaces() {
  targetNotes.value = [];
  selectedSpaceId.value = null;
  dropdownView.value = "spaces";
}

/**
 * Copy or move the value to an existing note.
 *
 * @param targetNoteId - Destination note id
 */
async function transferToNote(targetNoteId: NoteBase["id"]) {
  const sourceSpaceId = activeSpace.value?.id;
  const targetSpaceId = selectedSpaceId.value;
  const operation = transferOperation.value;
  if (
    !(sourceSpaceId && targetSpaceId && operation && !isTransferPending.value)
  ) {
    return;
  }

  selectedTargetNoteId.value = targetNoteId;
  const result = await notesValuesStore[operation](
    sourceSpaceId,
    props.noteId,
    props.noteValue.id,
    {
      targetNoteId,
      targetSpaceId,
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

  if (operation === "move" || targetSpaceId === sourceSpaceId) {
    await refreshInject?.();
  }

  selectedTargetNoteId.value = null;
  await nextTick();
  noteDropdownRef.value?.toggle();
}

/**
 * Store a copy preset or move intent and navigate to space creation.
 */
async function transferToNewSpace() {
  const operation = transferOperation.value;
  const sourceSpaceId = activeSpace.value?.id;
  if (!(operation && sourceSpaceId && !isTransferPending.value)) {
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
        sourceSpaceId,
      } satisfies NotesCreationPostAction,
      type: SPACE_TYPES.NOTES,
    });
  }

  const navigationResult = await navigateTo({
    path: localePath(PATHS.CREATE),
    query: {
      type: SPACE_TYPES.NOTES,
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
  selectedSpaceId.value = null;
  selectedTargetNoteId.value = null;
  isTargetSpaceLoading.value = false;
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
 * Full active space (notes with their values and settings), `null`
 * while it is not loaded yet
 */
const notesFullSpace = useNotesFullSpace();

/**
 * Do note values get deleted without a confirmation dialog
 */
const isDeleteNoteValuesWithoutConfirm = computed(
  () => notesFullSpace.value?.settings.deleteNoteValuesWithoutConfirm === true,
);

/**
 * Delete the note value and re-fetch the full space
 *
 * @description
 * The dialog stays open until the deletion finishes (see UiConfirmDialog),
 * then closes via the model. A repeated confirmation cannot start a second
 * deletion while the first one is still running. On failure it stays open, so
 * the user can retry the deletion
 */
async function deleteNoteValue() {
  const spaceId = activeSpace.value?.id;
  if (!spaceId || isDeleting.value) {
    return;
  }

  isDeleting.value = true;

  let isDeleted = false;

  await containerLoading.track(async () => {
    const result = await notesValuesStore.remove(
      spaceId,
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
 * dialog, depending on the space's `deleteNoteValuesWithoutConfirm`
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

    .space_target {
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
