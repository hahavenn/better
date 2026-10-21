<template>
  <!-- biome-ignore lint/a11y/noNoninteractiveElementInteractions: native HTML5 drag-and-drop requires dragover on the drop target card; the keyboard alternative is the drag handle button (Alt + arrows) -->
  <li
    class="note"
    :class="[
      {
        dragging: isDragging,
        loading_outline: selected,
        selection_active: isSelectionActive,
        selected,
      },
      selected ? `loading_gradient-${selectionGradientType}` : undefined,
    ]"
    @dragover="onNoteCardDragover"
  >
    <template v-if="isDesktop && isNoteDragging">
      <span
        class="a11y_visible"
        :id="noteReorderHintId"
      >
        {{ t("reorder_hint") }}
      </span>
      <UiButton
        class="drag_handle"
        data-action-log="note.reorder"
        draggable="true"
        ref="dragHandleRef"
        :aria-describedby="noteReorderHintId"
        :aria-label="t('actions.drag_note')"
        :icon="{ icon: 'drag_indicator', palette, rotateTurn: 0.25 }"
        :no-background="true"
        :no-border="true"
        @dragend="notesDnd?.onDragend"
        @dragstart="notesDnd?.onDragstart(props.note.id, $event)"
        @keydown="onDragHandleKeydown"
      />
    </template>

    <header
      :style="{
        marginBottom: props.note.values.length > 0 && isValuesExpanded ? '' :  'var(--s-5)'
      }"
    >
      <UiCheckbox
        class="note_selection"
        data-action-log="note.selection.toggle"
        v-if="isSelectionActive"
        v-model="selected"
        :aria="{
          label: t('actions.select', {
            name: props.note.name ?? t('untitled'),
          }),
        }"
        :label-visible="false"
      />

      <UiEditableField
        ref="nameFieldRef"
        v-model:save-dialog-open="isNameSaveDialogOpen"
        :entity-label="t('name_entity')"
        :is-loading="isNameSaving"
        :value="props.note.name"
        @save="onNameSave"
      >
        <h3>{{ props.note.name ?? "" }}</h3>
      </UiEditableField>

      <div class="header_controls">
        <span
          class="text_small"
          v-if="completableValuesCount > 0"
          :aria-label="t('completion_count', {
            completed: completedValuesCount,
            total: completableValuesCount,
          })"
        >
          {{ `(${completedValuesCount}/${completableValuesCount})` }}
        </span>

        <UiDropdown
          ref="noteDropdownRef"
          :align="'right'"
          @open-change="onDropdownOpenChange"
        >
          <template #trigger="{ open, panelId, toggle }">
            <UiButton
              aria-haspopup="true"
              data-action-log="note.menu.toggle"
              :aria-controls="panelId"
              :aria-expanded="open"
              :aria-label="t('actions.menu')"
              :icon="{ icon: 'more', palette }"
              :no-background="true"
              :no-border="true"
              :square="true"
              @click="toggle"
            />
          </template>

          <template v-if="dropdownView === 'actions'">
            <UiButton
              data-action-log="note.name.edit"
              :content-align="'left'"
              :icon="{ icon: props.note.name ? 'edit' : 'add' }"
              :no-background="true"
              :no-border="true"
              :size="'--s-13'"
              @click="editName(); noteDropdownRef?.toggle();"
            >
              <span>
                {{
                  props.note.name
                    ? t("actions.edit_name")
                    : t("actions.add_name")
                }}
              </span>
            </UiButton>

            <UiButton
              data-action-log="noteValue.create.open"
              :content-align="'left'"
              :icon="{ icon: 'add' }"
              :no-background="true"
              :no-border="true"
              :size="'--s-13'"
              @click="addBtnClickHandler(); noteDropdownRef?.toggle();"
            >
              <span>{{ t("actions.add_value_short") }}</span>
            </UiButton>

            <UiButton
              data-action-log="note.duplicate"
              :content-align="'left'"
              :icon="{ icon: 'copy' }"
              :no-background="true"
              :no-border="true"
              :size="'--s-13'"
              @click="duplicateNote"
            >
              <span>{{ t("actions.duplicate_note") }}</span>
            </UiButton>

            <UiButton
              data-action-log="note.copy.open"
              :content-align="'left'"
              :icon="{ icon: 'copy' }"
              :no-background="true"
              :no-border="true"
              :size="'--s-13'"
              @click="dropdownView = 'copy'"
            >
              <span>{{ t("actions.copy_to") }}</span>
            </UiButton>

            <UiButton
              data-action-log="note.move.open"
              :content-align="'left'"
              :icon="{ icon: 'move_item' }"
              :no-background="true"
              :no-border="true"
              :size="'--s-13'"
              @click="dropdownView = 'move'"
            >
              <span>{{ t("actions.move_to") }}</span>
            </UiButton>

            <UiButton
              data-action-log="note.delete.request"
              :content-align="'left'"
              :icon="{ icon: 'delete', palette: 'red' }"
              :no-background="true"
              :no-border="true"
              :size="'--s-13'"
              @click="deleteNoteHandler"
            >
              <span>{{ t("actions.delete_note") }}</span>
            </UiButton>

            <UiDivider :thickness="'--s-1'" />

            <UiCheckbox
              data-action-log="note.completable.toggle"
              full-hover
              style="padding: var(--s-3);"
              v-model="noteCanBeComplete"
              :label="t('actions.can_be_complete')"
            />
          </template>

          <template v-else>
            <UiButton
              :content-align="'left'"
              :data-action-log="`note.${dropdownView}.back`"
              :disabled="isTransferPending"
              :icon="{ icon: 'arrow_back' }"
              :no-background="true"
              :no-border="true"
              :size="'--s-13'"
              @click="dropdownView = 'actions'"
            >
              {{ $t("action.back") }}
            </UiButton>

            <strong class="dropdown_heading">
              {{ transferWorkspaceHeading }}
            </strong>

            <UiDivider :thickness="'--s-1'" />

            <UiButton
              :content-align="'left'"
              :data-action-log="`note.${dropdownView}.createWorkspace`"
              :disabled="isTransferPending"
              :icon="{ icon: 'add' }"
              :is-loading="isNavigatingToCreate"
              :no-background="true"
              :size="'--s-13'"
              @click="transferToNewWorkspace"
            >
              {{ t("actions.create_workspace") }}
            </UiButton>

            <UiButton
              v-for="workspace in transferTargets"
              :key="workspace.id"
              :content-align="'left'"
              :data-action-log="`note.${dropdownView}`"
              :disabled="isTransferPending"
              :is-loading="selectedTargetId === workspace.id"
              :no-background="true"
              :no-border="true"
              :size="'--s-13'"
              @click="transferToWorkspace(workspace.id)"
            >
              {{ workspace.name ?? t("untitled_workspace") }}
            </UiButton>
          </template>
        </UiDropdown>
      </div>
    </header>

    <UiCustomScroll :palette>
      <ul ref="accordionElRef">
        <NoteValue
          v-for="noteValue in props.note.values"
          :key="noteValue.id"
          :can-be-complete="props.note.canBeComplete"
          :note-id="props.note.id"
          :note-value="noteValue"
          :palette="palette"
          @edit-start="recalculateAccordionHeight"
          @removed="focusAddValueButton"
        />

        <form
          v-show="isEnterNewValueVisible"
          ref="addValueFormRef"
          @focusout="addValueFormFocusoutHandler"
          @submit.prevent="addValueSubmitHandler"
        >
          <UiInput
            ref="enterNewValueRef"
            v-model="newValueValue"
            :button="{
              actionLog: 'noteValue.create',
              type: 'submit',
              ariaLabel: t('actions.add_value'),
            }"
            :icon="{ icon: 'check', palette }"
            :is-loading="isAddingValue"
            :label="t('new_value_label')"
            :palette="palette"
            @btnClick="addValueSubmitHandler"
            @cancel="cancelAddInputHandler"
            @emptyBackspace="cancelAddInputHandler"
            @enter="addValueSubmitHandler"
          />
        </form>
      </ul>
    </UiCustomScroll>

    <div class="controls">
      <UiButton
        data-action-log="note.expand.toggle"
        enable-multi-rounded
        v-if="isExpandable"
        ref="noteExpandBtnRef"
        :aria-label="
          isValuesExpanded
            ? t('actions.collapse')
            : t('actions.expand')
        "
        :icon="{
          icon: isValuesExpanded ? 'collapse' : 'expand',
          palette,
          scale: 0.8,
        }"
        :palette="palette"
        @click="expandBtnClickHandler"
      />
      <UiButton
        data-action-log="noteValue.create.open"
        enable-multi-rounded
        ref="addValueBtnRef"
        :aria-label="t('actions.add_value')"
        :aria-pressed="isEnterNewValueVisible"
        :icon="{
          icon: 'add',
          palette,
          rotateTurn: isEnterNewValueVisible ? -0.125 : 0,
        }"
        :palette="palette"
        @click="addBtnClickHandler"
      />
    </div>

    <UiConfirmDialog
      confirm-action-log="note.delete.confirm"
      type="danger"
      v-model="isDeleteDialogOpen"
      :cancel-label="$t('action.cancel')"
      :confirm-label="$t('action.delete')"
      :description="
        t('delete_confirm_description', {
          name: props.note.name ?? t('untitled'),
        })
      "
      :is-loading="isDeleting"
      :title="t('delete_confirm_title')"
      @confirm="deleteNote"
    />
  </li>
</template>

<i18n
  lang="json"
  src="./Note.locales.json"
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
import type { NoteBaseWithValues } from "~~/shared/types/workspaces/values/notes/index.js";

import PATHS from "~/constants/app/paths.js";
import { WORKSPACE_TYPES } from "~~/shared/constants/workspaces/types.js";
import { NOTES_VALUES_TYPES } from "~~/shared/constants/workspaces/values/notes/values/notesValues.js";

import toCreationPreset from "~/utils/workspaces/values/notes/toCreationPreset.js";

import useSelectionStore from "~/stores/selection/index.js";
import useWorkspaceCreationStore from "~/stores/workspaces/creation.js";
import useWorkspacesStore from "~/stores/workspaces/index.js";
import useNotesStore from "~/stores/workspaces/values/notes/index.ts";
import useNotesUiStore from "~/stores/workspaces/values/notes/ui.ts";
import useNotesValuesStore from "~/stores/workspaces/values/notes/values/notesValues.js";

import useAccordionElement from "~/composables/useAccordionElement.js";
import useActiveWorkspace from "~/composables/useActiveWorkspace.js";
import useBreakpoints from "~/composables/useBreakpoints.ts";
import useContainerLoading from "~/composables/useContainerLoading.ts";
import useLoadingGradient from "~/composables/useLoadingGradient.ts";
import useNotesFullWorkspace from "~/composables/useNotesFullWorkspace.js";
import useToast from "~/composables/useToast.js";

import { notesDragAndDropKey, notesRefreshKey } from "./provideInject.js";

import UiButton from "~/components/ui/Button/UiButton.vue";
import UiCheckbox from "~/components/ui/Checkbox/UiCheckbox.vue";
import UiConfirmDialog from "~/components/ui/ConfirmDialog/UiConfirmDialog.vue";
import UiCustomScroll from "~/components/ui/CustomScroll/UiCustomScroll.vue";
import UiDivider from "~/components/ui/Divider/UiDivider.vue";
import UiDropdown from "~/components/ui/Dropdown/UiDropdown.vue";
import UiEditableField from "~/components/ui/EditableField/UiEditableField.vue";
import UiInput from "~/components/ui/Input/UiInput.vue";
import NoteValue from "./NoteValue.vue";

const { t } = useI18n({
  useScope: "local",
});
const localePath = useLocalePath();
const { isMobile, isDesktop } = useBreakpoints();
const activeWorkspace = useActiveWorkspace();
const containerLoading = useContainerLoading();
const creationStore = useWorkspaceCreationStore();
const notesStore = useNotesStore();
const notesValuesStore = useNotesValuesStore();
const toast = useToast();
const { workspaces } = storeToRefs(useWorkspacesStore());
const selectionStore = useSelectionStore();
const { isActive: isSelectionActive, selectedIds } =
  storeToRefs(selectionStore);

const props = defineProps<{
  note: NoteBaseWithValues;
}>();

const selected = computed({
  get: () => selectedIds.value.includes(props.note.id),
  set: (value: boolean) => selectionStore.toggle(props.note.id, value),
});
const selectionGradientType = useLoadingGradient(selected);

const emit = defineEmits<{
  removed: [];
}>();

const palette: AutoGeneratedPalettes = "neutral";

type TransferOperation = "copy" | "move";

const dropdownView = shallowRef<"actions" | TransferOperation>("actions");
const transferWorkspaceHeading = computed(() =>
  dropdownView.value === "move"
    ? t("move_to_workspace_heading")
    : t("copy_to_workspace_heading"),
);
const isDropdownOpen = shallowRef(false);
const selectedTargetId = shallowRef<WorkspaceBase["id"] | null>(null);
const isNavigatingToCreate = shallowRef(false);
const isTransferPending = computed(
  () => selectedTargetId.value !== null || isNavigatingToCreate.value,
);
const transferTargets = computed(() =>
  workspaces.value.filter(
    (workspace) =>
      workspace.type === WORKSPACE_TYPES.NOTES &&
      workspace.id !== activeWorkspace.value?.id,
  ),
);

const refreshInject = inject(notesRefreshKey);
const notesDnd = inject(notesDragAndDropKey);
const { expansionRequest, isNoteDragging } = storeToRefs(useNotesUiStore());

/**
 * Is this note card currently being dragged (collapsed into a placeholder)
 */
const isDragging = computed(
  () => notesDnd?.draggedNoteId.value === props.note.id,
);

/**
 * DOM id of the drag handle reorder hint, referenced by `aria-describedby`
 */
const noteReorderHintId = computed(() => `note_${props.note.id}_reorder_hint`);

const completableValuesCount = computed(() =>
  props.note.canBeComplete ? props.note.values.length : 0,
);
const completedValuesCount = computed(() =>
  props.note.canBeComplete
    ? props.note.values.filter((v) => v.complete).length
    : 0,
);

const noteExpandBtnRef = useTemplateRef<HTMLButtonElement>("noteExpandBtnRef");
const addValueBtnRef =
  useTemplateRef<InstanceType<typeof UiButton>>("addValueBtnRef");

const isExpandable = computed(() => props.note.values.length > 0);

/**
 * Full active workspace (notes with their values and settings), `null`
 * while it is not loaded yet
 */
const notesFullWorkspace = useNotesFullWorkspace();

const accordionElRef = useTemplateRef("accordionElRef");
const {
  expanded: isValuesExpanded,
  recalculateHeight: recalculateAccordionHeight,
  scrollToBottom: scrollAccordionToBottom,
} = useAccordionElement({
  accordionEl: accordionElRef,
  accordionId: `noteValues_${props.note.id}`,
  ariaLabel: t("values_list_label"),
  // Mobile always starts collapsed; tablet and desktop follow the
  // workspace's `defaultExpanded` setting (`true` while the full workspace
  // is not loaded yet — matches the default setting value)
  expanded: isMobile.value
    ? false
    : (notesFullWorkspace.value?.settings.defaultExpanded ?? true),
  expandToggleEl: noteExpandBtnRef,
});

watch(
  () => props.note.values.length,
  () => recalculateAccordionHeight(),
  {
    flush: "post",
  },
);

const addValueFormRef = useTemplateRef("addValueFormRef");
const enterNewValueRef = useTemplateRef("enterNewValueRef");
const nameFieldRef =
  useTemplateRef<InstanceType<typeof UiEditableField>>("nameFieldRef");
const noteDropdownRef =
  useTemplateRef<InstanceType<typeof UiDropdown>>("noteDropdownRef");
const dragHandleRef =
  useTemplateRef<InstanceType<typeof UiButton>>("dragHandleRef");
const newValueValue = shallowRef("");
const isEnterNewValueVisible = shallowRef(false);

watch(expansionRequest, (request) => {
  if (request === null) {
    return;
  }

  isValuesExpanded.value = request.expanded;
  if (!request.expanded) {
    isEnterNewValueVisible.value = false;
  }
});

/**
 * Whether the note value creation request is in flight
 *
 * @description
 * Puts the add-value input into the loading state (spinner on its button,
 * blocked input) and blocks repeated submits until the creation is finished
 */
const isAddingValue = shallowRef(false);
watch(isEnterNewValueVisible, (v) => {
  if (!v) {
    newValueValue.value = "";
    return;
  }

  // The shown form grows the accordion's content — sync the height, so
  // the input fits without an inner scrollbar, then bring the form to the
  // center of the screen, so it appears right in front of the user
  nextTick(() => {
    recalculateAccordionHeight();
    addValueFormRef.value?.scrollIntoView({
      behavior: "smooth",
      block: "center",
    });
  });
});

/**
 * Hide the add-value form when focus leaves it
 *
 * @description
 * `focusout` bubbles (unlike `blur`), so the whole form is covered. Focus
 * moves between the form's own elements (input, submit button) without
 * hiding it — checked via `relatedTarget`
 */
function addValueFormFocusoutHandler(event: FocusEvent) {
  // While the value is being added the input is `inert`, which blurs it
  // programmatically — the user has not left the form, so it must stay open
  if (isAddingValue.value) {
    return;
  }

  const formEl = addValueFormRef.value;

  if (
    formEl === null ||
    (event.relatedTarget instanceof Node &&
      formEl.contains(event.relatedTarget))
  ) {
    return;
  }

  isEnterNewValueVisible.value = false;
}

function expandBtnClickHandler() {
  isValuesExpanded.value = !isValuesExpanded.value;

  if (!isValuesExpanded.value) {
    isEnterNewValueVisible.value = false;
  } else if (isEnterNewValueVisible.value) {
    scrollAccordionToBottom();
  }
}
function addBtnClickHandler() {
  isEnterNewValueVisible.value = !isEnterNewValueVisible.value;

  if (!isValuesExpanded.value) {
    isValuesExpanded.value = true;
  }

  if (isEnterNewValueVisible.value) {
    setTimeout(() => {
      recalculateAccordionHeight();
      addValueFormRef.value?.scrollIntoView({
        behavior: "smooth",
        block: "center",
      });
      enterNewValueRef.value?.focus({
        preventScroll: true,
      });
    }, 50);
  }
}
function cancelAddInputHandler() {
  isEnterNewValueVisible.value = false;
  nextTick(() => addValueBtnRef.value?.focus());
}

/** Move focus to the add-value button after a value is removed */
function focusAddValueButton() {
  nextTick(() => addValueBtnRef.value?.focus());
}

/**
 * Create a new text note value and re-fetch the full workspace
 *
 * @description
 * The form stays open after a successful creation, so the user can add
 * several values in a row; the input is cleared instead. The whole round trip
 * runs inside `containerLoading.track` with `blocking: false` — the workspace
 * area shows the updating outline, but its content stays interactive: the
 * form must keep the focus and allow typing the next value
 */
async function addValueSubmitHandler() {
  if (isAddingValue.value) {
    return;
  }

  const value = newValueValue.value.trim();
  if (value.length === 0) {
    return;
  }

  const workspaceId = activeWorkspace.value?.id;
  if (!workspaceId) {
    return;
  }

  isAddingValue.value = true;

  const result = await containerLoading.track(
    () =>
      notesValuesStore.create(workspaceId, props.note.id, [
        {
          id: null,
          noteId: props.note.id,
          type: NOTES_VALUES_TYPES.TEXT,
          value,
          complete: false,
          // Timestamps are generated by the server (null = nothing to put in
          // them) — this is the online path; @todo: once offline creation is
          // implemented, provide client-side timestamps here for offline sync
          createdAt: null,
          updatedAt: null,
        },
      ]),
    {
      blocking: false,
    },
  );

  // Released before the refresh and the focus restore: the input must not
  // stay blocked (`inert`) while the code returns the focus to it
  isAddingValue.value = false;

  if (!result.ok) {
    // The error toast is shown by the store request; the entered value is
    // kept, so the user can retry by submitting again
    return;
  }

  newValueValue.value = "";
  await refreshInject?.();

  // The values list grew after the refresh. The length watcher syncs the
  // accordion height; bring the form back to the center of the screen, then
  // return focus to it so the form stays open for the next value (focus moved
  // to the submit button on click, which would otherwise trigger `focusout`
  // and hide the form)
  await nextTick();
  addValueFormRef.value?.scrollIntoView({
    behavior: "smooth",
    block: "center",
  });
  enterNewValueRef.value?.focus({
    preventScroll: true,
  });
}

/**
 * Note 'canBeComplete' toggle
 *
 * @description
 * The setter is invoked by the dropdown checkbox; every toggle is saved
 * right away via the notes PATCH endpoint, then the full workspace is
 * re-fetched to sync the value counts and the values' checkboxes. The
 * checkbox reflects the stored value (it is not optimistic), so a failed
 * update leaves it unchanged and the user can retry by toggling it again
 */
const noteCanBeComplete = computed<boolean>({
  get: () => props.note.canBeComplete,
  set: async (value) => {
    const workspaceId = activeWorkspace.value?.id;
    if (!workspaceId) {
      return;
    }

    await containerLoading.track(async () => {
      const result = await notesStore.update(workspaceId, props.note.id, {
        canBeComplete: value,
      });

      if (!result.ok) {
        return;
      }

      await refreshInject?.();
    });
  },
});

/**
 * Visibility of the note name save confirmation dialog
 *
 * @description
 * The dialog is owned by this component: a confirmed save only emits `save`
 * from `UiEditableField`, and the dialog is closed here once the request is
 * finished (see `onNameSave`)
 */
const isNameSaveDialogOpen = shallowRef(false);

/**
 * Whether the note name save request is in flight
 */
const isNameSaving = shallowRef(false);

/**
 * Update the note name and re-fetch the full workspace
 *
 * @description
 * An empty value clears the name (`null` — the note becomes untitled),
 * following the workspace fields behavior. The save confirmation dialog is
 * closed only on success: on failure it stays open with the edited text (and
 * the field stays in the edit mode), so the user can retry the save
 *
 * @param value - New (already trimmed) name value
 */
async function onNameSave(value: string) {
  const workspaceId = activeWorkspace.value?.id;

  if (workspaceId && !isNameSaving.value) {
    isNameSaving.value = true;

    let isSaved = false;

    await containerLoading.track(async () => {
      const result = await notesStore.update(workspaceId, props.note.id, {
        name: value.length > 0 ? value : null,
      });

      if (!result.ok) {
        return;
      }

      isSaved = true;

      await refreshInject?.();
    });

    isNameSaving.value = false;

    // Keep the dialog open (and the field in the edit mode) for a retry
    if (!isSaved) {
      return;
    }
  }

  isNameSaveDialogOpen.value = false;
}

/**
 * Start the note name edit mode via the dropdown option
 */
function editName() {
  nameFieldRef.value?.startEditing();
}

/**
 * Live-preview the dragged note position over this card
 *
 * @param event - Dragover event on the note card
 */
function onNoteCardDragover(event: DragEvent) {
  notesDnd?.onNoteDragover(props.note, event);
}

/**
 * Move the note with Alt + arrows (keyboard alternative to drag & drop)
 *
 * @description
 * Left/right move by one position, up/down by one grid row (the column
 * count is resolved inside the composable). The focus is restored on the
 * handle after the card is moved to its new position (the DOM node is
 * re-inserted by the reorder)
 *
 * @param event - Keydown event on the drag handle
 */
async function onDragHandleKeydown(event: KeyboardEvent) {
  if (!event.altKey) {
    return;
  }

  const direction: "up" | "down" | "left" | "right" | null =
    event.key === "ArrowUp"
      ? "up"
      : event.key === "ArrowDown"
        ? "down"
        : event.key === "ArrowLeft"
          ? "left"
          : event.key === "ArrowRight"
            ? "right"
            : null;
  if (direction === null) {
    return;
  }
  event.preventDefault();

  await notesDnd?.moveNote(props.note.id, direction);

  await nextTick();
  dragHandleRef.value?.focus();
}

/**
 * Duplicate the note and re-fetch the full workspace
 *
 * @description
 * The dropdown is closed right away — the notes list grows after the
 * refresh, the menu is no longer needed
 */
async function duplicateNote() {
  const workspaceId = activeWorkspace.value?.id;
  if (!workspaceId) {
    return;
  }

  noteDropdownRef.value?.toggle();

  await containerLoading.track(async () => {
    const result = await notesStore.duplicate(workspaceId, props.note.id);
    if (!result.ok) {
      return;
    }

    await refreshInject?.();
  });
}

/**
 * Reset the dropdown to its outer actions when it closes.
 *
 * @param open - Current dropdown state
 */
function onDropdownOpenChange(open: boolean) {
  isDropdownOpen.value = open;
  if (!open) {
    dropdownView.value = "actions";
  }
}

/**
 * Copy or move the note to an existing notes workspace.
 *
 * @param targetWorkspaceId - Destination workspace id
 */
async function transferToWorkspace(targetWorkspaceId: WorkspaceBase["id"]) {
  const sourceWorkspaceId = activeWorkspace.value?.id;
  const operation =
    dropdownView.value === "actions" ? null : dropdownView.value;
  if (!(sourceWorkspaceId && operation && !isTransferPending.value)) {
    return;
  }

  selectedTargetId.value = targetWorkspaceId;
  const result = await notesStore[operation](
    sourceWorkspaceId,
    props.note.id,
    targetWorkspaceId,
  );

  if (!result.ok) {
    selectedTargetId.value = null;
    return;
  }

  toast.show({
    description: t(operation === "copy" ? "copy_success" : "move_success"),
    type: "success",
  });

  if (isDropdownOpen.value) {
    noteDropdownRef.value?.toggle();
  }

  if (operation === "move") {
    await refreshInject?.();
  }

  selectedTargetId.value = null;
}

/**
 * Store a copy preset or move intent and navigate to workspace creation.
 */
async function transferToNewWorkspace() {
  const operation =
    dropdownView.value === "actions" ? null : dropdownView.value;
  const sourceWorkspaceId = activeWorkspace.value?.id;
  if (!(operation && sourceWorkspaceId && !isTransferPending.value)) {
    return;
  }

  isNavigatingToCreate.value = true;
  if (operation === "copy") {
    creationStore.setPreset(toCreationPreset(props.note));
  } else {
    creationStore.setPostAction({
      data: {
        action: "moveNote",
        noteId: props.note.id,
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

const isDeleteDialogOpen = shallowRef(false);
/**
 * Whether the note deletion request is in flight
 *
 * @description
 * Puts the delete dialog into the loading state (loader on the confirm button,
 * closing blocked) and blocks repeated confirmations until the delete +
 * refetch round trip is finished
 */
const isDeleting = shallowRef(false);

/**
 * Do notes get deleted without a confirmation dialog
 */
const isDeleteNotesWithoutConfirm = computed(
  () => notesFullWorkspace.value?.settings.deleteNotesWithoutConfirm === true,
);

/**
 * Delete the note and re-fetch the full workspace
 *
 * @description
 * The dialog stays open until the deletion finishes (see UiConfirmDialog),
 * then closes via the model. A repeated confirmation cannot start a second
 * deletion while the first one is still running. On failure it stays open, so
 * the user can retry the deletion
 */
async function deleteNote() {
  const workspaceId = activeWorkspace.value?.id;
  if (!workspaceId || isDeleting.value) {
    return;
  }

  isDeleting.value = true;

  let isDeleted = false;

  await containerLoading.track(async () => {
    const result = await notesStore.remove(workspaceId, props.note.id);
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
 * Delete the note — right away or via the confirmation dialog, depending on
 * the workspace's `deleteNotesWithoutConfirm` setting
 *
 * @description
 * The dropdown is closed right away — otherwise it would remain open behind
 * the dialog after the latter is dismissed
 */
function deleteNoteHandler() {
  noteDropdownRef.value?.toggle();

  if (isDeleteNotesWithoutConfirm.value) {
    deleteNote();
    return;
  }

  isDeleteDialogOpen.value = true;
}

const bgColorDefault = computed(() => `var(--plt-${palette}-bg-default)`);

const textColorDefault = computed(() => `var(--plt-${palette}-text-default)`);
</script>

<style scoped>
.note {
  position: relative;

  display: flex;
  flex-direction: column;

  height: fit-content;
  padding: var(--s-6) 0;

  color: v-bind(textColorDefault);
  background: v-bind(bgColorDefault);
  border: var(--s-2) solid transparent;

  border-radius: var(--s-7);

  &.selected {
    --loader-outline-width: var(--s-2);

    cursor: default;
  }

  .drag_handle {
    align-self: center;

    width: var(--s-16);
    min-height: var(--s-9);
    height: var(--s-9);
    margin-bottom: var(--s-3);

    cursor: grab;

    &:active {
      cursor: grabbing;
    }
  }

  header {
    display: flex;
    gap: var(--s-5);
    align-items: flex-start;
    justify-content: space-between;

    padding-inline: var(--s-6);
  }

  h3 {
    overflow-wrap: anywhere;
    cursor: text;

    color: v-bind(textColorDefault);
  }

  ul {
    display: flex;
    flex-direction: column;
    gap: var(--s-3);
    overflow: auto;
  }

  form {
    flex-shrink: 0;

    margin-inline: var(--s-6);
    margin-bottom: var(--s-5);
  }

  .controls {
    display: flex;
    gap: var(--s-3);
    align-items: center;

    width: 100%;

    padding-inline: var(--s-6);
  }

  .header_controls {
    display: flex;
    flex-shrink: 0;
    gap: var(--s-3);
    align-items: center;

    .dropdown_heading {
      padding: var(--s-3);
    }
  }

  &.selection_active {
    header {
      padding-inline-start: calc(var(--s-6) + var(--s-10) + var(--s-5));
    }

    .note_selection {
      position: absolute;
      inset: var(--s-0);
      z-index: 1;

      align-items: flex-start;

      width: 100%;
      max-width: none;
      padding: var(--s-6);

      cursor: pointer;
      border-radius: inherit;
    }
  }

  /* The dragged card collapses into a placeholder: the content is hidden
     entirely, so the height shrinks naturally to the handle (fit-content,
     no explicit height). Kept after the plain selectors — its nested
     selectors are more specific */
  &.dragging {
    header,
    ul,
    .controls {
      display: none;
    }
  }
}
</style>
