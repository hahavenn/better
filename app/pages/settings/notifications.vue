<template>
  <SettingsSubsection
    :id="SETTINGS_SECTIONS.notifications.subsections.toasts.id"
    :title="$t(SETTINGS_SECTIONS.notifications.subsections.toasts.titleKey)"
  >
    <UiAlert>{{ t("required_notice") }}</UiAlert>

    <UiCheckbox
      data-action-log="userSettings.successToastsEnabled.toggle"
      v-model="successToastsEnabled"
      :disabled="userSettingsStore.isSaving"
      :label="t('toasts.success.label')"
    />

    <UiCheckbox
      data-action-log="userSettings.infoToastsEnabled.toggle"
      v-model="infoToastsEnabled"
      :disabled="userSettingsStore.isSaving"
      :label="t('toasts.info.label')"
    />
  </SettingsSubsection>
</template>

<i18n
  lang="json"
  src="./notifications.locales.json"
></i18n>

<script
  lang="ts"
  setup
>
import { computed, useI18n } from "#imports";

import SETTINGS_SECTIONS from "~/constants/settings/sections";

import useUserSettingsStore from "~/stores/userSettings/index.js";

import SettingsSubsection from "~/components/settings/SettingsSubsection.vue";
import UiAlert from "~/components/ui/Alert/UiAlert.vue";
import UiCheckbox from "~/components/ui/Checkbox/UiCheckbox.vue";

const { t } = useI18n({
  useScope: "local",
});
const userSettingsStore = useUserSettingsStore();
const infoToastsEnabled = computed({
  get: () => userSettingsStore.settings.infoToastsEnabled,
  set: (value: boolean) => {
    userSettingsStore.update("infoToastsEnabled", value);
  },
});
const successToastsEnabled = computed({
  get: () => userSettingsStore.settings.successToastsEnabled,
  set: (value: boolean) => {
    userSettingsStore.update("successToastsEnabled", value);
  },
});
</script>
