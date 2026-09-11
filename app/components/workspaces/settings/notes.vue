<template>
  <UiCheckbox
    v-model="workspaceProgressBar"
    :label="t('progress_bar')"
  />
</template>

<i18n lang="json">
{
  "en": {
    "progress_bar": "Progress bar"
  },
  "ru": {
    "progress_bar": "Шкала прогресса"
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

const workspaceProgressBar = computed<boolean>({
  get: () => settingsModel.value?.progressBar ?? false,
  set: (value) => {
    settingsModel.value = {
      progressBar: value,
    };
  },
});
</script>
