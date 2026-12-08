<template>
  <div class="settings text_settings">
    <UiColorPicker
      v-model="color"
      :disabled="disabled"
      :label="t('text_color')"
      @change="$emit('action', 'text.color')"
      @confirm="$emit('action', 'text.color.confirm')"
      @copy="$emit('action', 'text.color.copy')"
      @open-change="$emit('picker-open', $event, 'color')"
      @update:format="$emit('action', 'text.color.format')"
    />
    <UiCheckbox
      v-model="backgroundEnabled"
      :fit-content="true"
      :label="t('text_background')"
      @toggle="$emit('action', 'text.background')"
    />
    <UiColorPicker
      v-if="backgroundEnabled"
      v-model="background"
      :disabled="disabled"
      :label="t('text_background_color')"
      @change="$emit('action', 'text.background.color')"
      @confirm="$emit('action', 'text.background.confirm')"
      @copy="$emit('action', 'text.background.copy')"
      @open-change="$emit('picker-open', $event, 'background')"
      @update:format="$emit('action', 'text.background.format')"
    />
    <UiImageEditorToolConfirmation
      :can-confirm="canConfirm"
      @confirm="$emit('confirm')"
    />
  </div>
</template>

<i18n
  lang="json"
  src="./UiImageEditorTextSettings.locales.json"
></i18n>

<script
  lang="ts"
  setup
>
import { useI18n } from "#imports";

import type { UiColorPickerValue } from "~/components/ui/ColorPicker/types.js";

import UiCheckbox from "~/components/ui/Checkbox/UiCheckbox.vue";
import UiColorPicker from "~/components/ui/ColorPicker/UiColorPicker.vue";
import UiImageEditorToolConfirmation from "./UiImageEditorToolConfirmation.vue";

defineProps<{
  disabled: boolean;
  canConfirm: boolean;
}>();
const color = defineModel<UiColorPickerValue>("color", {
  required: true,
});
const background = defineModel<UiColorPickerValue>("background", {
  required: true,
});
const backgroundEnabled = defineModel<boolean>("backgroundEnabled", {
  required: true,
});
defineEmits<{
  action: [
    name: string,
  ];
  confirm: [];
  "picker-open": [
    open: boolean,
    target: "color" | "background",
  ];
}>();
const { t } = useI18n({
  useScope: "local",
});
</script>

<style scoped>
.settings {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: var(--s-4);
}
</style>
