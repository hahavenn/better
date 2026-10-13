<template>
  <SettingsSubsection :title="$t('settings.notifications.toasts.title')">
    <UiAlert>{{ $t("settings.notifications.required_notice") }}</UiAlert>

    <UiCheckbox
      data-action-log="userSettings.successToastsEnabled.toggle"
      v-model="successToastsEnabled"
      :disabled="userSettingsStore.isSaving"
      :label="$t('settings.notifications.toasts.success.label')"
    />

    <UiCheckbox
      data-action-log="userSettings.infoToastsEnabled.toggle"
      v-model="infoToastsEnabled"
      :disabled="userSettingsStore.isSaving"
      :label="$t('settings.notifications.toasts.info.label')"
    />
  </SettingsSubsection>
</template>

<script
  lang="ts"
  setup
>
import { computed } from "#imports";

import useUserSettingsStore from "~/stores/userSettings/index.js";

import SettingsSubsection from "~/components/settings/SettingsSubsection.vue";
import UiAlert from "~/components/ui/Alert/UiAlert.vue";
import UiCheckbox from "~/components/ui/Checkbox/UiCheckbox.vue";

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
