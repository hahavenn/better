<template>
  <SettingsSubsection :title="$t('settings.application.motion.title')">
    <UiCheckbox
      data-action-log="userSettings.animationsDisabled.toggle"
      v-model="animationsDisabled"
      :disabled="userSettingsStore.isSaving"
      :label="$t('settings.application.motion.disable')"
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
import UiCheckbox from "~/components/ui/Checkbox/UiCheckbox.vue";

const userSettingsStore = useUserSettingsStore();
const animationsDisabled = computed({
  get: () => userSettingsStore.settings.animationsDisabled,
  set: (value: boolean) => {
    userSettingsStore.update("animationsDisabled", value);
  },
});
</script>
