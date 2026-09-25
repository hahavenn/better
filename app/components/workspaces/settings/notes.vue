<template>
  <UiCheckbox
    v-model="workspaceProgressBar"
    :label="t('progress_bar')"
  />

  <UiCheckbox
    v-model="workspaceDeleteWithoutConfirm"
    :label="t('delete_without_confirm')"
  />
</template>

<i18n lang="json">
{
  "en": {
    "progress_bar": "Progress bar",
    "delete_without_confirm": "Delete notes without confirmation"
  },
  "ru": {
    "progress_bar": "Шкала прогресса",
    "delete_without_confirm": "Удалять заметки без подтверждения"
  }
}
</i18n>

<script
  lang="ts"
  setup
>
import { computed } from "vue";
import { useI18n } from "#imports";

import type { NotesSettings } from "~~/shared/types/workspaces/settings/notes.ts";

const { t } = useI18n({
  useScope: "local",
});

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
 * Notes workspace delete-without-confirm setting
 */
const workspaceDeleteWithoutConfirm = computed<boolean>({
  get: () => settingsModel.value?.deleteWithoutConfirm ?? false,
  set: (value) => {
    updateSettings({
      deleteWithoutConfirm: value,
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
    progressBar: settingsModel.value?.progressBar ?? false,
    deleteWithoutConfirm: settingsModel.value?.deleteWithoutConfirm ?? false,
    ...partial,
  };
}
</script>
