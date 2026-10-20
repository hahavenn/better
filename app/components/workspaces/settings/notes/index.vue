<template>
  <UiCheckbox
    v-model="workspaceProgressBar"
    :label="t('progress_bar')"
  />

  <UiCheckbox
    v-if="isDesktop"
    v-model="workspaceCollapseOnOpen"
    :label="t('default_expanded')"
  />

  <UiCheckbox
    v-model="workspaceDeleteNotesWithoutConfirm"
    :label="t('delete_notes_without_confirm')"
  />

  <UiCheckbox
    v-model="workspaceDeleteNoteValuesWithoutConfirm"
    :label="t('delete_note_values_without_confirm')"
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
import { computed } from "vue";
import { useI18n } from "#imports";

import type { NotesSettings } from "~~/shared/types/workspaces/settings/notes.ts";

import useBreakpoints from "~/composables/useBreakpoints.ts";

const { t } = useI18n({
  useScope: "local",
});

const { isDesktop } = useBreakpoints();

/**
 * `notes` workspace settings
 *
 * @description
 * `null` while settings are not initialized yet; an object of the type's
 * settings otherwise
 */
const settingsModel = defineModel<NotesSettings | null>({
  required: true,
});

/**
 * Notes workspace progress bar setting
 */
const workspaceProgressBar = computed<boolean>({
  get: () => settingsModel.value?.progressBar ?? false,
  set: (value) => {
    updateSettings({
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
 * and tablet the setting keeps its stored value untouched
 */
const workspaceCollapseOnOpen = computed<boolean>({
  get: () => !(settingsModel.value?.defaultExpanded ?? true),
  set: (value) => {
    updateSettings({
      defaultExpanded: !value,
    });
  },
});

/**
 * Notes workspace delete-notes-without-confirm setting
 */
const workspaceDeleteNotesWithoutConfirm = computed<boolean>({
  get: () => settingsModel.value?.deleteNotesWithoutConfirm ?? false,
  set: (value) => {
    updateSettings({
      deleteNotesWithoutConfirm: value,
    });
  },
});

/**
 * Notes workspace delete-note-values-without-confirm setting
 */
const workspaceDeleteNoteValuesWithoutConfirm = computed<boolean>({
  get: () => settingsModel.value?.deleteNoteValuesWithoutConfirm ?? false,
  set: (value) => {
    updateSettings({
      deleteNoteValuesWithoutConfirm: value,
    });
  },
});

/**
 * Merge a partial settings update into the model, keeping the other fields
 *
 * @description
 * The model holds the whole settings object — a toggle must not drop the
 * fields it does not touch
 *
 * @param partial - Settings fields to update
 */
function updateSettings(partial: Partial<NotesSettings>) {
  settingsModel.value = {
    defaultExpanded: settingsModel.value?.defaultExpanded ?? true,
    deleteNoteValuesWithoutConfirm:
      settingsModel.value?.deleteNoteValuesWithoutConfirm ?? false,
    deleteNotesWithoutConfirm:
      settingsModel.value?.deleteNotesWithoutConfirm ?? false,
    progressBar: settingsModel.value?.progressBar ?? false,
    ...partial,
  };
}
</script>
