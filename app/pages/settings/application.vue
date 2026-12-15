<template>
  <div class="application_settings">
    <AnimationsSettings />
    <UiDivider />
    <DateTimeSettings />
    <UiDivider />
    <ThemePaletteSettings />
    <UiDivider />
    <UploadsSettings />
  </div>
</template>

<script
  lang="ts"
  setup
>
import AnimationsSettings from "~/components/settings/application/AnimationsSettings.vue";
import DateTimeSettings from "~/components/settings/application/DateTimeSettings.vue";
import ThemePaletteSettings from "~/components/settings/application/ThemePaletteSettings.vue";
import UploadsSettings from "~/components/settings/application/UploadsSettings.vue";
import UiDivider from "~/components/ui/Divider/UiDivider.vue";
</script>

<style scoped>
.application_settings {
  display: flex;
  flex-direction: column;
  gap: var(--s-8);
}
</style>
