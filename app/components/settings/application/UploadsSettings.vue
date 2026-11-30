<template>
  <SettingsSubsection
    :id="SETTINGS_SECTIONS.application.subsections.uploads.id"
    :title="$t(SETTINGS_SECTIONS.application.subsections.uploads.titleKey)"
  >
    <UiCheckbox
      data-action-log="userSettings.uploadsAutoExpandEnabled.toggle"
      v-model="uploadsAutoExpandEnabled"
      :disabled="userSettingsStore.isSaving"
      :label="t('auto_expand')"
    />
  </SettingsSubsection>
</template>

<i18n
  lang="json"
  src="./UploadsSettings.locales.json"
></i18n>

<script
  lang="ts"
  setup
>
import { computed, useI18n } from "#imports";

import SETTINGS_SECTIONS from "~/constants/settings/sections";

import useUserSettingsStore from "~/stores/userSettings/index.js";

import SettingsSubsection from "~/components/settings/SettingsSubsection.vue";
import UiCheckbox from "~/components/ui/Checkbox/UiCheckbox.vue";

const { t } = useI18n({
  useScope: "local",
});
const userSettingsStore = useUserSettingsStore();
const uploadsAutoExpandEnabled = computed({
  get: () => userSettingsStore.settings.uploadsAutoExpandEnabled,
  set: (value: boolean) => {
    userSettingsStore.update("uploadsAutoExpandEnabled", value);
  },
});
</script>
