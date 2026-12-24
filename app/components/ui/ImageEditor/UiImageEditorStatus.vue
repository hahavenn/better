<template>
  <div class="image_status">
    <p role="status">{{ size.width }} × {{ size.height }} px</p>
    <fieldset
      class="tools"
      :disabled="disabled"
    >
      <legend class="a11y_visible">{{ t("zoom") }}</legend>
      <UiButton
        :aria-label="t('zoom_out')"
        :disabled="zoom <= 1"
        :icon="{
          icon: 'zoom_out',
        }"
        :no-background="true"
        :no-border="true"
        :square="true"
        @click="$emit('zoom', zoom / 1.25)"
      />
      <UiButton
        :aria-label="t('reset_zoom')"
        :no-background="true"
        :no-border="true"
        @click="$emit('zoom', 1)"
      >
        {{ Math.round(zoom * 100) }}%
      </UiButton>
      <UiButton
        :aria-label="t('zoom_in')"
        :disabled="zoom >= 8"
        :icon="{
          icon: 'zoom_in',
        }"
        :no-background="true"
        :no-border="true"
        :square="true"
        @click="$emit('zoom', zoom * 1.25)"
      />
    </fieldset>
    <UiImageEditorHistory
      :can-redo="canRedo"
      :can-undo="canUndo"
      :disabled="disabled"
      @redo="$emit('redo')"
      @reset="$emit('reset')"
      @undo="$emit('undo')"
    />
  </div>
</template>

<i18n
  lang="json"
  src="./UiImageEditorStatus.locales.json"
></i18n>

<script
  lang="ts"
  setup
>
import { useI18n } from "#imports";

import type { ImageEditorSize } from "~/types/media/imageEditor.js";

import UiButton from "~/components/ui/Button/UiButton.vue";
import UiImageEditorHistory from "./UiImageEditorHistory.vue";

defineProps<{
  size: ImageEditorSize;
  zoom: number;
  disabled: boolean;
  canUndo: boolean;
  canRedo: boolean;
}>();
defineEmits<{
  zoom: [
    value: number,
  ];
  undo: [];
  redo: [];
  reset: [];
}>();
const { t } = useI18n({
  useScope: "local",
});
</script>

<style scoped>
.image_status {
  flex-shrink: 0;
}
.image_status,
.tools {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: var(--s-4);
}
.tools {
  column-gap: var(--s-2);
  border: 0;
  padding: 0;
  min-width: 0;
}
.image_history {
  margin-inline-start: auto;
}
</style>
