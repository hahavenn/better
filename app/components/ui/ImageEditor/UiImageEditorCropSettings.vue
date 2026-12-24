<template>
  <div class="settings crop_settings">
    <fieldset
      class="tools"
      v-if="!lockedRatio"
    >
      <legend class="a11y_visible">
        {{ t("ratio")
        }}<template v-if="ratio === 'free'">: {{ t("free") }}</template>
      </legend>
      <UiButton
        v-for="option in CROP_RATIOS"
        :key="option.id"
        :aria-pressed="ratio === option.id"
        :is-active="ratio === option.id"
        :no-background="ratio !== option.id"
        :no-border="ratio !== option.id"
        @click="$emit('ratio', option.id)"
      >
        {{ option.name }}
      </UiButton>
    </fieldset>
    <template v-if="lockedRatio">
      <UiButton
        :aria-label="t('zoom_out')"
        :icon="{
          icon: 'zoom_out',
        }"
        :no-background="true"
        :no-border="true"
        :square="true"
        @click="$emit('scale', 1 / 1.25)"
      />
      <UiButton
        :aria-label="t('zoom_in')"
        :icon="{
          icon: 'zoom_in',
        }"
        :no-background="true"
        :no-border="true"
        :square="true"
        @click="$emit('scale', 1.25)"
      />
    </template>
    <template v-if="!mobile">
      <div class="numeric_setting">
        <span>X:</span>
        <UiInput
          class="crop_input"
          label="X"
          type="number"
          v-model="inputs.x"
          :max="size.width - crop.width"
          :min="0"
          :step="1"
          @change="$emit('normalize')"
          @input="$emit('preview', 'x', $event)"
        />
      </div>
      <div class="numeric_setting">
        <span>Y:</span>
        <UiInput
          class="crop_input"
          label="Y"
          type="number"
          v-model="inputs.y"
          :max="size.height - crop.height"
          :min="0"
          :step="1"
          @change="$emit('normalize')"
          @input="$emit('preview', 'y', $event)"
        />
      </div>
      <div class="numeric_setting">
        <span>{{ t("width") }}:</span>
        <UiInput
          class="crop_input"
          type="number"
          v-model="inputs.width"
          :label="t('width')"
          :max="size.width"
          :min="1"
          :step="1"
          @change="$emit('resize', 'width')"
          @input="$emit('preview', 'width', $event)"
        />
      </div>
      <div class="numeric_setting">
        <span>{{ t("height") }}:</span>
        <UiInput
          class="crop_input"
          type="number"
          v-model="inputs.height"
          :label="t('height')"
          :max="size.height"
          :min="1"
          :step="1"
          @change="$emit('resize', 'height')"
          @input="$emit('preview', 'height', $event)"
        />
      </div>
    </template>
    <UiImageEditorToolConfirmation
      :can-confirm="canConfirm"
      :label="t('apply_crop')"
      @confirm="$emit('confirm')"
    />
  </div>
</template>

<i18n
  lang="json"
  src="./UiImageEditorCropSettings.locales.json"
></i18n>

<script
  lang="ts"
  setup
>
import { useI18n } from "#imports";

import type {
  ImageEditorRect,
  ImageEditorSize,
} from "~/types/media/imageEditor.js";

import UiButton from "~/components/ui/Button/UiButton.vue";
import UiInput from "~/components/ui/Input/UiInput.vue";
import UiImageEditorToolConfirmation from "./UiImageEditorToolConfirmation.vue";

const CROP_RATIOS = [
  {
    id: "1",
    name: "1:1",
  },
  {
    id: `${4 / 3}`,
    name: "4:3",
  },
  {
    id: `${3 / 4}`,
    name: "3:4",
  },
  {
    id: `${16 / 9}`,
    name: "16:9",
  },
  {
    id: `${9 / 16}`,
    name: "9:16",
  },
] as const;
defineProps<{
  /**
   * Use compact mobile controls without the native-pixel numeric fields.
   */
  mobile: boolean;
  /**
   * Current image dimensions in native pixels, used as crop input bounds.
   */
  size: ImageEditorSize;
  /**
   * Working crop position and dimensions in native image pixels.
   */
  crop: ImageEditorRect;
  /**
   * Selected width-to-height ratio encoded as a number string, or "free".
   */
  ratio: string;
  /**
   * Replace aspect-ratio choices with zoom controls for a required final ratio.
   */
  lockedRatio: boolean;
  /**
   * Allow confirming the current working crop into editor history.
   */
  canConfirm: boolean;
}>();
const inputs = defineModel<Record<keyof ImageEditorRect, string>>("inputs", {
  required: true,
});
defineEmits<{
  ratio: [
    value: string,
  ];
  normalize: [];
  preview: [
    axis: keyof ImageEditorRect,
    event: Event,
  ];
  resize: [
    axis: "width" | "height",
  ];
  confirm: [];
  scale: [
    factor: number,
  ];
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

.crop_settings {
  @media (width < 48rem) {
    display: contents;
  }
}
</style>
