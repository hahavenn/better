<template>
  <div class="application_settings">
    <AnimationsSettings />
    <ThemePaletteSettings />
  </div>
</template>

<script
  lang="ts"
  setup
>
import AnimationsSettings from "~/components/settings/application/AnimationsSettings.vue";
import ThemePaletteSettings from "~/components/settings/application/ThemePaletteSettings.vue";
</script>

<style scoped>
.application_settings {
  display: flex;
  flex-direction: column;
  gap: var(--s-8);
}
</style>
