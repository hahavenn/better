<template>
  <fieldset
    class="tools image_history"
    :disabled="disabled"
  >
    <legend class="a11y_visible">{{ t("history") }}</legend>
    <UiButton
      :aria-label="t('undo')"
      :disabled="!canUndo"
      :icon="{
        icon: 'undo',
      }"
      :no-background="true"
      :no-border="true"
      :square="true"
      @click="$emit('undo')"
    />
    <UiButton
      :aria-label="t('redo')"
      :disabled="!canRedo"
      :icon="{
        icon: 'redo',
      }"
      :no-background="true"
      :no-border="true"
      :square="true"
      @click="$emit('redo')"
    />
    <UiButton
      :aria-label="t('reset')"
      :disabled="!canUndo"
      :icon="{
        icon: 'replay',
      }"
      :no-background="true"
      :no-border="true"
      :square="true"
      @click="$emit('reset')"
    />
  </fieldset>
</template>

<i18n
  lang="json"
  src="./UiImageEditorHistory.locales.json"
></i18n>

<script
  lang="ts"
  setup
>
import { useI18n } from "#imports";

import UiButton from "~/components/ui/Button/UiButton.vue";

defineProps<{
  disabled: boolean;
  canUndo: boolean;
  canRedo: boolean;
}>();
defineEmits<{
  undo: [];
  redo: [];
  reset: [];
}>();
const { t } = useI18n({
  useScope: "local",
});
</script>

<style scoped>
.tools {
  flex-shrink: 0;
  display: flex;
  align-items: center;
  flex-wrap: nowrap;
  gap: var(--s-2);
  border: 0;
  padding: 0;
  min-width: 0;
}
</style>
