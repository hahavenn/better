<template>
  <UiButton
    :aria-label="t('flip_horizontal')"
    :icon="{
      icon: 'flip',
    }"
    :no-background="true"
    :no-border="true"
    :square="true"
    @click="$emit('flip', 'horizontal')"
  />
  <UiButton
    :aria-label="t('flip_vertical')"
    :icon="{
      icon: 'flip',
      rotateTurn: 0.25,
    }"
    :no-background="true"
    :no-border="true"
    :square="true"
    @click="$emit('flip', 'vertical')"
  />
  <UiButton
    :aria-label="t('rotate_left')"
    :icon="{
      icon: 'rotate_ninety_left',
    }"
    :no-background="true"
    :no-border="true"
    :square="true"
    @click="$emit('rotate', -90)"
  />
  <UiButton
    :aria-label="t('rotate_right')"
    :icon="{
      icon: 'rotate_ninety_right',
    }"
    :no-background="true"
    :no-border="true"
    :square="true"
    @click="$emit('rotate', 90)"
  />
  <div class="numeric_setting">
    <template v-if="!mobile">
      <span>{{ t("angle") }}°:</span>
      <div class="setting_value">
        <UiInput
          type="number"
          v-model="angleInput"
          :label="t('angle')"
          :max="180"
          :min="-180"
          :step="1"
          @change="$emit('accept-angle', $event)"
          @input="$emit('preview-input', $event)"
        />
      </div>
    </template>
    <UiSlider
      background="var(--plt-neutral-bg-default)"
      class="angle_range"
      thumb-background="var(--surface-default)"
      :label="t('angle')"
      :max="180"
      :min="-180"
      :model-value="angle"
      :step="1"
      :value-text="`${angle}°`"
      @change="$emit('action', 'rotate.preview')"
      @update:model-value="$emit('preview-angle', $event)"
    />
  </div>
  <UiImageEditorToolConfirmation
    v-if="tool === 'pan'"
    :can-confirm="canConfirm"
    @confirm="$emit('confirm')"
  />
</template>

<i18n
  lang="json"
  src="./UiImageEditorTransformSettings.locales.json"
></i18n>

<script
  lang="ts"
  setup
>
import { useI18n } from "#imports";

import type { ImageEditorTool } from "~/types/media/imageEditor.js";

import UiButton from "~/components/ui/Button/UiButton.vue";
import UiInput from "~/components/ui/Input/UiInput.vue";
import UiSlider from "~/components/ui/Slider/UiSlider.vue";
import UiImageEditorToolConfirmation from "./UiImageEditorToolConfirmation.vue";

defineProps<{
  mobile: boolean;
  angle: number;
  tool: ImageEditorTool;
  canConfirm: boolean;
}>();
const angleInput = defineModel<string>("angleInput", {
  required: true,
});
defineEmits<{
  flip: [
    axis: "horizontal" | "vertical",
  ];
  rotate: [
    degrees: number,
  ];
  "accept-angle": [
    event: Event,
  ];
  "preview-input": [
    event: Event,
  ];
  "preview-angle": [
    value: number,
  ];
  action: [
    name: string,
  ];
  confirm: [];
}>();
const { t } = useI18n({
  useScope: "local",
});
</script>

<style
  scoped
  src="./settings.css"
></style>

<style scoped>
:deep(input[type="number"]) {
  appearance: textfield;
  font-variant-numeric: tabular-nums;
  text-align: right;
  &::-webkit-inner-spin-button,
  &::-webkit-outer-spin-button {
    margin: 0;
    appearance: none;
  }
}

.angle_range {
  width: 16rem;
  max-width: 100%;
}
</style>
