<template>
  <UiSubsections>
    <AnimationsSettings />
    <UiDivider />
    <DateTimeSettings />
    <UiDivider />
    <ThemePaletteSettings />
    <UiDivider />
    <UploadsSettings />
  </UiSubsections>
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
import UiSubsections from "~/components/ui/SidebarLayout/UiSubsections.vue";
</script>
