<template>
  <SettingsSubsection :title="t('title')">
    <UiCheckbox
      data-action-log="userSettings.animationsDisabled.toggle"
      v-model="animationsDisabled"
      :disabled="userSettingsStore.isSaving"
      :label="t('disable')"
    />
  </SettingsSubsection>
</template>

<i18n
  lang="json"
  src="./AnimationsSettings.locales.json"
></i18n>

<script
  lang="ts"
  setup
>
import { computed, useI18n } from "#imports";

import useUserSettingsStore from "~/stores/userSettings/index.js";

import SettingsSubsection from "~/components/settings/SettingsSubsection.vue";
import UiCheckbox from "~/components/ui/Checkbox/UiCheckbox.vue";

const { t } = useI18n({
  useScope: "local",
});
const userSettingsStore = useUserSettingsStore();
const animationsDisabled = computed({
  get: () => userSettingsStore.settings.animationsDisabled,
  set: (value: boolean) => {
    userSettingsStore.update("animationsDisabled", value);
  },
});
</script>
