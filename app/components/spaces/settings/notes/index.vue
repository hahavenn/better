<template>
  <UiCheckbox
    v-model="spaceProgressBar"
    :label="t('progress_bar')"
  />

  <UiCheckbox
    v-if="isDesktop"
    v-model="spaceCollapseOnOpen"
    :label="t('default_expanded')"
  />

  <UiCheckbox
    v-model="spaceDeleteNotesWithoutConfirm"
    :label="t('delete_notes_without_confirm')"
  />

  <UiCheckbox
    v-model="spaceDeleteNoteValuesWithoutConfirm"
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

import type { NotesSettings } from "~~/shared/types/spaces/settings/notes";

import useBreakpoints from "~/composables/useBreakpoints.ts";

const { t } = useI18n({
  useScope: "local",
});

const { isDesktop } = useBreakpoints();

/**
 * `notes` space settings
 *
 * @description
 * `null` while settings are not initialized yet; an object of the type's
 * settings otherwise
 */
const settingsModel = defineModel<NotesSettings | null>({
  required: true,
});

/**
 * Notes space progress bar setting
 */
const spaceProgressBar = computed<boolean>({
  get: () => settingsModel.value?.progressBar ?? false,
  set: (value) => {
    updateSettings({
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
 * Desktop-only setting: the checkbox is rendered on desktop only, on mobile
 * and tablet the setting keeps its stored value untouched
 */
const spaceCollapseOnOpen = computed<boolean>({
  get: () => !(settingsModel.value?.defaultExpanded ?? true),
  set: (value) => {
    updateSettings({
      defaultExpanded: !value,
    });
  },
});

/**
 * Notes space delete-notes-without-confirm setting
 */
const spaceDeleteNotesWithoutConfirm = computed<boolean>({
  get: () => settingsModel.value?.deleteNotesWithoutConfirm ?? false,
  set: (value) => {
    updateSettings({
      deleteNotesWithoutConfirm: value,
    });
  },
});

/**
 * Notes space delete-note-values-without-confirm setting
 */
const spaceDeleteNoteValuesWithoutConfirm = computed<boolean>({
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
