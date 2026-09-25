<template>
  <li class="note">
    <header
      :style="{
        marginBottom: props.note.values.length > 0 && isValuesExpanded ? '' :  'var(--s-5)'
      }"
    >
      <UiEditableField
        ref="nameFieldRef"
        :entity-label="t('name_entity')"
        :value="props.note.name"
        @save="onNameSave"
      >
        <h3>{{ props.note.name ?? "" }}</h3>
      </UiEditableField>

      <div class="header_controls">
        <span
          class="text_small"
          v-if="completableValuesCount > 0"
        >
          {{ `(${completedValuesCount}/${completableValuesCount})` }}
        </span>

        <UiDropdown
          ref="noteDropdownRef"
          :align="'right'"
        >
          <!-- biome-ignore lint/correctness/noUndeclaredVariables: destructured slot props are valid Vue template syntax — Biome false positive, https://github.com/biomejs/biome/issues/11867 -->
          <template #trigger="{ open, toggle }">
            <!-- biome-ignore lint/correctness/noUndeclaredVariables: destructured slot props are valid Vue template syntax — Biome false positive, https://github.com/biomejs/biome/issues/11867 -->
            <UiButton
              :aria-expanded="open"
              :aria-label="t('actions.menu')"
              :no-background="true"
              :no-border="true"
              :square="true"
              @click="toggle"
            >
              <UiIcon
                :icon="'more'"
                :palette="palette"
              />
            </UiButton>
          </template>

          <UiButton
            :content-align="'left'"
            :no-background="true"
            :no-border="true"
            :size="'--s-13'"
            @click="editName(); noteDropdownRef?.toggle();"
          >
            <UiIcon
              :icon=" props.note.name ?'edit' : 'add'"
              :palette="palette"
            />
            <span>
              {{
                props.note.name ? t("actions.edit_name") : t("actions.add_name")
              }}
            </span>
          </UiButton>

          <UiButton
            :content-align="'left'"
            :no-background="true"
            :no-border="true"
            :size="'--s-13'"
            @click="addBtnClickHandler(); noteDropdownRef?.toggle();"
          >
            <UiIcon
              :icon="'add'"
              :palette="palette"
            />
            <span>{{ t("actions.add_value_short") }}</span>
          </UiButton>

          <UiButton
            :aria-label="t('actions.delete_note')"
            :content-align="'left'"
            :no-background="true"
            :no-border="true"
            :size="'--s-13'"
            @click="deleteNoteHandler"
          >
            <UiIcon
              :icon="'delete'"
              :palette="'red'"
            />
            <span>{{ t("actions.delete_note") }}</span>
          </UiButton>

          <UiDivider
            :palette="palette"
            :thickness="'--s-1'"
          />

          <UiCheckbox
            style="padding: var(--s-3);"
            v-model="noteCanBeComplete"
            :full-width="true"
            :label="t('actions.can_be_complete')"
            :palette="palette"
          />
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
          @removed="recalculateAccordionHeight"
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
              type: 'submit',
              ariaLabel: t('actions.add_value'),
            }"
            :label="t('new_value_label')"
            :palette="palette"
            @btnClick="addValueSubmitHandler"
            @cancel="cancelAddInputHandler"
            @emptyBackspace="cancelAddInputHandler"
            @enter="addValueSubmitHandler"
          >
            <template #icon>
              <UiIcon
                :icon="'check'"
                :palette="palette"
              />
            </template>
          </UiInput>
        </form>
      </ul>
    </UiCustomScroll>

    <div class="controls">
      <UiButton
        enable-multi-rounded
        v-if="isExpandable"
        ref="noteExpandBtnRef"
        :aria-label="
          isValuesExpanded
            ? t('actions.collapse')
            : t('actions.expand')
        "
        :palette="palette"
        @click="expandBtnClickHandler"
      >
        <UiIcon
          :icon="isValuesExpanded ? 'collapse' : 'expand'"
          :palette="palette"
          :scale="0.8"
        />
      </UiButton>
      <UiButton
        enable-multi-rounded
        :aria-label="t('actions.add_value')"
        :palette="palette"
        @click="addBtnClickHandler"
      >
        <UiIcon
          :icon="'add'"
          :palette="palette"
          :rotate-turn="isEnterNewValueVisible ? -0.125 : 0"
        />
      </UiButton>
    </div>

    <UiConfirmDialog
      type="danger"
      v-model="isDeleteDialogOpen"
      :cancel-label="$t('action.cancel')"
      :confirm-label="$t('action.delete')"
      :description="
        t('delete_confirm_description', {
          name: props.note.name ?? t('untitled'),
        })
      "
      :title="t('delete_confirm_title')"
      @confirm="deleteNote"
    />
  </li>
</template>

<i18n lang="json">
{
  "en": {
    "new_value_label": "Enter new note value",
    "name_entity": "note name",
    "untitled": "Untitled note",
    "values_list_label": "Note values",

    "actions": {
      "add_value": "Add note value",
      "add_value_short": "Add value",
      "edit_name": "Edit name",
      "add_name": "Add name",
      "collapse": "Collapse note values",
      "expand": "Expand note values",
      "menu": "Note actions",
      "can_be_complete": "Checklist",
      "delete_note": "Delete note"
    },

    "delete_confirm_title": "Delete note",
    "delete_confirm_description": "Are you sure you want to delete the note \"{name}\"? This action cannot be undone"
  },
  "ru": {
    "new_value_label": "Введите новое значение заметки",
    "name_entity": "название заметки",
    "untitled": "Заметка без названия",
    "values_list_label": "Значения заметки",

    "actions": {
      "add_value": "Добавить значение заметки",
      "add_value_short": "Добавить значение",
      "edit_name": "Изменить название",
      "add_name": "Добавить название",
      "collapse": "Свернуть значения заметки",
      "expand": "Развернуть значения заметки",
      "menu": "Действия с заметкой",
      "can_be_complete": "Чек-лист",
      "delete_note": "Удалить заметку"
    },

    "delete_confirm_title": "Удалить заметку",
    "delete_confirm_description": "Вы уверены, что хотите удалить заметку «{name}»? Это действие нельзя отменить"
  }
}
</i18n>

<script
  lang="ts"
  setup
>
import {
  computed,
  inject,
  nextTick,
  shallowRef,
  useTemplateRef,
  watch,
} from "vue";
import { useI18n } from "#imports";

import type { AutoGeneratedPalettes } from "~/types/color/autoGeneratedPalettes.js";
import type { NoteBaseWithValues } from "~~/shared/types/workspaces/values/notes/index.js";

import { WORKSPACE_TYPES } from "~~/shared/constants/workspaces/types.js";
import { NOTES_VALUES_TYPES } from "~~/shared/constants/workspaces/values/notes/values/notesValues.js";

import useNotesStore from "~/stores/workspaces/values/notes/index.ts";
import useNotesValuesStore from "~/stores/workspaces/values/notes/values/notesValues.js";

import useAccordionElement from "~/composables/useAccordionElement.js";
import useActiveWorkspace from "~/composables/useActiveWorkspace.js";
import useBreakpoints from "~/composables/useBreakpoints.ts";

import { notesRefreshKey } from "./provideInject.js";

import UiButton from "~/components/ui/Button/UiButton.vue";
import UiCheckbox from "~/components/ui/Checkbox/UiCheckbox.vue";
import UiConfirmDialog from "~/components/ui/ConfirmDialog/UiConfirmDialog.vue";
import UiCustomScroll from "~/components/ui/CustomScroll/UiCustomScroll.vue";
import UiDivider from "~/components/ui/Divider/UiDivider.vue";
import UiDropdown from "~/components/ui/Dropdown/UiDropdown.vue";
import UiEditableField from "~/components/ui/EditableField/UiEditableField.vue";
import UiIcon from "~/components/ui/Icon/UiIcon.vue";
import UiInput from "~/components/ui/Input/UiInput.vue";
import NoteValue from "./NoteValue.vue";

const { t } = useI18n({
  useScope: "local",
});
const { isMobile } = useBreakpoints();
const activeWorkspace = useActiveWorkspace();
const notesStore = useNotesStore();
const notesValuesStore = useNotesValuesStore();

const props = defineProps<{
  note: NoteBaseWithValues;
}>();

const palette: AutoGeneratedPalettes = "neutral";

const refreshInject = inject(notesRefreshKey);

const completableValuesCount = computed(() =>
  props.note.canBeComplete ? props.note.values.length : 0,
);
const completedValuesCount = computed(() =>
  props.note.canBeComplete
    ? props.note.values.filter((v) => v.complete).length
    : 0,
);

const noteExpandBtnRef = useTemplateRef<HTMLButtonElement>("noteExpandBtnRef");

const isExpandable = computed(() => props.note.values.length > 0);
const accordionElRef = useTemplateRef("accordionElRef");
const {
  expanded: isValuesExpanded,
  recalculateHeight: recalculateAccordionHeight,
  scrollToBottom: scrollAccordionToBottom,
} = useAccordionElement({
  accordionEl: accordionElRef,
  accordionId: `noteValues_${props.note.id}`,
  ariaLabel: t("values_list_label"),
  expanded: !isMobile.value,
  expandToggleEl: noteExpandBtnRef,
});

const addValueFormRef = useTemplateRef("addValueFormRef");
const enterNewValueRef = useTemplateRef("enterNewValueRef");
const nameFieldRef =
  useTemplateRef<InstanceType<typeof UiEditableField>>("nameFieldRef");
const noteDropdownRef =
  useTemplateRef<InstanceType<typeof UiDropdown>>("noteDropdownRef");
const newValueValue = shallowRef("");
const isEnterNewValueVisible = shallowRef(false);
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
}

/**
 * Create a new text note value and re-fetch the full workspace
 *
 * @description
 * The form stays open after a successful creation, so the user can add
 * several values in a row; the input is cleared instead
 */
async function addValueSubmitHandler() {
  const value = newValueValue.value.trim();
  if (value.length === 0) {
    return;
  }

  const workspaceId = activeWorkspace.value?.id;
  if (!workspaceId) {
    return;
  }

  const result = await notesValuesStore.create(workspaceId, props.note.id, [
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
  ]);

  if (result.ok) {
    newValueValue.value = "";
    await refreshInject?.();

    // The values list grew after the refresh — sync the accordion height
    // (content-based, without an inner scrollbar), bring the form back to
    // the center of the screen, then return focus to it: the form stays
    // open for the next value (focus moved to the submit button on click,
    // which would otherwise trigger `focusout` and hide the form)
    await nextTick();
    recalculateAccordionHeight();
    addValueFormRef.value?.scrollIntoView({
      behavior: "smooth",
      block: "center",
    });
    enterNewValueRef.value?.focus({
      preventScroll: true,
    });
  }
}

/**
 * Note 'canBeComplete' toggle
 *
 * @description
 * The setter is invoked by the dropdown checkbox; every toggle is saved
 * right away via the notes PATCH endpoint, then the full workspace is
 * re-fetched to sync the value counts and the values' checkboxes
 */
const noteCanBeComplete = computed<boolean>({
  get: () => props.note.canBeComplete,
  set: async (value) => {
    const workspaceId = activeWorkspace.value?.id;
    if (!workspaceId) {
      return;
    }

    const result = await notesStore.update(workspaceId, props.note.id, {
      canBeComplete: value,
    });

    if (!result.ok) {
      return;
    }

    await refreshInject?.();
  },
});

/**
 * Update the note name and re-fetch the full workspace
 *
 * @description
 * An empty value clears the name (`null` — the note becomes untitled),
 * following the workspace fields behavior
 *
 * @param value - New (already trimmed) name value
 */
async function onNameSave(value: string) {
  const workspaceId = activeWorkspace.value?.id;
  if (!workspaceId) {
    return;
  }

  await notesStore.update(workspaceId, props.note.id, {
    name: value.length > 0 ? value : null,
  });
  await refreshInject?.();
}

/**
 * Start the note name edit mode via the dropdown option
 */
function editName() {
  nameFieldRef.value?.startEditing();
}

const isDeleteDialogOpen = shallowRef(false);

/**
 * Full active workspace (notes with their values and settings)
 *
 * @description
 * The full workspace is provided by the workspaces store via
 * `useActiveWorkspace()`; until it is loaded, the composable returns the
 * base workspace, which has no `settings`
 */
const notesFullWorkspace = computed(() => {
  const workspace = activeWorkspace.value;
  return workspace?.type === WORKSPACE_TYPES.NOTES && "settings" in workspace
    ? workspace
    : null;
});

/**
 * Do notes and their values get deleted without a confirmation dialog
 */
const isDeleteWithoutConfirm = computed(
  () => notesFullWorkspace.value?.settings.deleteWithoutConfirm === true,
);

/**
 * Delete the note and re-fetch the full workspace
 *
 * @description
 * The dialog stays open until the deletion finishes (see UiConfirmDialog),
 * then closes via the model
 */
async function deleteNote() {
  const workspaceId = activeWorkspace.value?.id;
  if (!workspaceId) {
    return;
  }

  await notesStore.remove(workspaceId, props.note.id);
  await refreshInject?.();

  isDeleteDialogOpen.value = false;
}

/**
 * Delete the note — right away or via the confirmation dialog, depending on
 * the workspace's `deleteWithoutConfirm` setting
 *
 * @description
 * The dropdown is closed right away — otherwise it would remain open behind
 * the dialog after the latter is dismissed
 */
function deleteNoteHandler() {
  noteDropdownRef.value?.toggle();

  if (isDeleteWithoutConfirm.value) {
    deleteNote();
    return;
  }

  isDeleteDialogOpen.value = true;
}

const bgColorDefault = computed(() => `var(--plt-${palette}-bg-default)`);

const textColorDefault = computed(() => `var(--plt-${palette}-text-default)`);

const borderColorDefault = computed(
  () => `var(--plt-${palette}-border-default)`,
);
</script>

<style scoped>
.note {
  display: flex;
  flex-direction: column;

  height: fit-content;
  padding: var(--s-6) 0;

  color: v-bind(textColorDefault);
  background: v-bind(bgColorDefault);
  border-color: v-bind(borderColorDefault);
  border-style: solid;
  border-width: var(--s-1);

  border-radius: var(--s-7);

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
  }
}
</style>
