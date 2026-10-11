<template>
  <SettingsSubsection :title="$t('settings.account.credentials.title')">
    <p>{{ $t("settings.account.credentials.placeholder") }}</p>
  </SettingsSubsection>
</template>

<script
  lang="ts"
  setup
>
import SettingsSubsection from "~/components/settings/SettingsSubsection.vue";
</script>
