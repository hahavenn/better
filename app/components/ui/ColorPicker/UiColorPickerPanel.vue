<template>
  <fieldset
    class="ui_color_picker_panel"
    :disabled="props.disabled"
  >
    <legend class="a11y_visible">{{ t("label") }}</legend>
    <fieldset class="square_group">
      <legend class="a11y_visible">{{ t("square") }}</legend>
      <div
        class="color_square"
        ref="squareRef"
        :style="{
          backgroundColor: `hsl(${hsv.hue} 100% 50%)`,
        }"
      >
        <label class="a11y_visible">
          {{ t("saturation") }}
          <input
            max="100"
            min="0"
            step="1"
            type="range"
            :value="hsv.saturation"
            @change="acceptChange"
            @input="changeAxis('saturation', $event)"
          >
        </label>
        <label class="a11y_visible">
          {{ t("brightness") }}
          <input
            max="100"
            min="0"
            step="1"
            type="range"
            :value="hsv.value"
            @change="acceptChange"
            @input="changeAxis('value', $event)"
          >
        </label>
        <span
          aria-hidden="true"
          class="square_marker"
          :style="{
            left: `${hsv.saturation}%`,
            top: `${100 - hsv.value}%`,
          }"
        />
      </div>
    </fieldset>
    <label
      class="hue_control"
      :for="hueSliderId"
    >
      <span class="a11y_visible">{{ t("hue") }}</span>
      <UiSlider
        :background="HUE_BACKGROUND"
        :disabled="props.disabled"
        :id="hueSliderId"
        :label="t('hue')"
        :max="360"
        :model-value="hsv.hue"
        :palette="props.palette"
        :thumb-background="`hsl(${hsv.hue} 100% 50%)`"
        :use-thematic-palette="props.useThematicPalette"
        @change="acceptChange"
        @update:model-value="updateAxis('hue', $event)"
      />
    </label>
    <label
      class="opacity_control"
      :for="opacitySliderId"
    >
      <span class="a11y_visible">{{ t("opacity") }}</span>
      <UiSlider
        :background="opacityBackground"
        :disabled="props.disabled"
        :id="opacitySliderId"
        :label="t('opacity')"
        :model-value="alpha"
        :palette="props.palette"
        :thumb-background="opacityThumbBackground"
        :use-thematic-palette="props.useThematicPalette"
        :value-text="`${alpha}%`"
        @change="acceptChange"
        @update:model-value="changeOpacity"
      />
    </label>
    <div class="color_fields">
      <div
        class="color_channel"
        v-for="field in fields"
        :key="field.key"
      >
        <span
          aria-hidden="true"
          v-if="field.key !== 'hex'"
          >{{
            field.caption
          }}</span
        >
        <UiInput
          step="any"
          :disabled="props.disabled"
          :label="field.label"
          :max="field.max"
          :min="0"
          :model-value="buffers[field.key]"
          :palette="props.palette"
          :spellcheck="false"
          :type="field.key === 'hex' ? 'text' : 'number'"
          :use-thematic-palette="props.useThematicPalette"
          @beforeinput="guardFieldInput(field.key, $event)"
          @change="acceptChange"
          @enter="acceptChange"
          @input.capture="filterFieldInput(field.key, $event)"
          @update:model-value="editField(field.key, $event)"
        />
      </div>
    </div>
    <div class="picker_actions">
      <UiButton
        class="format_button"
        :aria-label="
          t('switch_format', {
            format: format.toUpperCase(),
          })
        "
        :disabled="props.disabled"
        :icon="{
          icon: 'change_circle',
        }"
        :palette="props.palette"
        :use-thematic-palette="props.useThematicPalette"
        @click="nextFormat"
        >{{
          format.toUpperCase()
        }}</UiButton
      >
      <span
        class="color_sample"
        role="img"
        :aria-label="t('preview')"
      >
        <span
          :style="{
            backgroundColor: selectedHex,
            opacity: alpha / 100,
          }"
        />
      </span>
      <UiButton
        class="copy_button"
        :aria-label="t('copy')"
        :disabled="props.disabled"
        :icon="{
          icon: 'copy',
        }"
        :is-loading="copying"
        :no-background="true"
        :palette="props.palette"
        :square="true"
        :title="t('copy')"
        :use-thematic-palette="props.useThematicPalette"
        @click="copyColor"
      />
      <UiButton
        class="confirm_button"
        :aria-label="t('confirm')"
        :disabled="props.disabled"
        :icon="{
          icon: 'check',
        }"
        :palette="props.palette"
        :square="true"
        :title="t('confirm')"
        :use-thematic-palette="props.useThematicPalette"
        @click="confirmColor"
      />
    </div>
  </fieldset>
</template>

<script
  lang="ts"
  setup
>
import {
  computed,
  onScopeDispose,
  ref,
  shallowRef,
  useId,
  useTemplateRef,
  watch,
} from "vue";
import { useEventListener, useI18n } from "#imports";

import type {
  ColorPickerHsv,
  UiColorPickerFormat,
  UiColorPickerPanelProps,
  UiColorPickerValue,
} from "./types.js";

import autoGeneratedDefaultPalette from "~/constants/color/autoGeneratedDefaultPalette";

import color from "~/utils/color/picker/index.js";
import abortable from "~/utils/fetch/abortable.js";

import useToast from "~/composables/useToast.js";

import UiButton from "~/components/ui/Button/UiButton.vue";
import UiInput from "~/components/ui/Input/UiInput.vue";
import UiSlider from "~/components/ui/Slider/UiSlider.vue";

type FieldKey =
  | "hex"
  | "red"
  | "green"
  | "blue"
  | "hue"
  | "saturation"
  | "lightness";

const HUE_BACKGROUND =
  "linear-gradient(to right, #f00, #ff0, #0f0, #0ff, #00f, #f0f, #f00)";
const CHECKER_BACKGROUND =
  "repeating-conic-gradient(var(--surface-page) 0% 25%, var(--surface-default) 0% 50%) 0 / var(--s-5) var(--s-5)";

const HEX_INPUT_PATTERN = /^#?[\da-f]{0,6}$/i;
const CHANNEL_INPUT_PATTERN = /^\d+(?:\.\d*)?$/;
const CHANNEL_CHARACTERS_PATTERN = /^[\d.]*$/;

const CHANNEL_CAPTIONS = {
  red: "R",
  green: "G",
  blue: "B",
  hue: "H (°)",
  saturation: "S (%)",
  lightness: "L (%)",
};

const props = withDefaults(defineProps<UiColorPickerPanelProps>(), {
  palette: autoGeneratedDefaultPalette,
  useThematicPalette: true,
});
const model = defineModel<UiColorPickerValue>({
  required: true,
});
const format = defineModel<UiColorPickerFormat>("format", {
  default: "hex",
});
const emit = defineEmits<{
  confirm: [
    value: UiColorPickerValue,
  ];
  copy: [];
  change: [
    value: UiColorPickerValue,
  ];
}>();
const { t } = useI18n({
  useScope: "local",
});
const toast = useToast();
const copying = shallowRef(false);
let copyController: AbortController | null = null;
const hsv = shallowRef<ColorPickerHsv>({
  hue: 0,
  saturation: 100,
  value: 100,
});
const alpha = shallowRef(100);
const hueSliderId = useId();
const opacitySliderId = useId();
const squareRef = useTemplateRef<HTMLDivElement>("squareRef");
const buffers = ref<Record<FieldKey, string>>({
  hex: "",
  red: "",
  green: "",
  blue: "",
  hue: "",
  saturation: "",
  lightness: "",
});
const selectedHex = computed(() => color.toHex(hsv.value));
const opacityBackground = computed(
  () =>
    `linear-gradient(to right, transparent, ${selectedHex.value}), ${CHECKER_BACKGROUND}`,
);
const opacityThumbBackground = computed(() => {
  const fill = `color-mix(in srgb, ${selectedHex.value} ${alpha.value}%, transparent)`;
  return `linear-gradient(${fill}, ${fill}), ${CHECKER_BACKGROUND}`;
});
const fields = computed<
  Array<{
    key: FieldKey;
    label: string;
    caption: string;
    max: number;
  }>
>(() => {
  if (format.value === "hex") {
    return [
      {
        key: "hex",
        label: "HEX",
        caption: "HEX",
        max: 0,
      },
    ];
  }
  const keys =
    format.value === "rgb"
      ? ([
          "red",
          "green",
          "blue",
        ] as const)
      : ([
          "hue",
          "saturation",
          "lightness",
        ] as const);
  return keys.map((key) => ({
    key,
    label: t(key),
    caption: CHANNEL_CAPTIONS[key],
    max: key === "hue" ? 360 : format.value === "rgb" ? 255 : 100,
  }));
});
let pointerId: number | null = null;
let lastAccepted = "";

/**
 * Synchronize representation buffers after an external or geometric change.
 */
function syncBuffers() {
  const rgb = color.toRgb(hsv.value);
  const hsl = color.toHsl(hsv.value);
  buffers.value = {
    hex: selectedHex.value,
    red: String(rgb.red),
    green: String(rgb.green),
    blue: String(rgb.blue),
    hue: String(Math.round(hsl.hue * 10) / 10),
    saturation: String(Math.round(hsl.saturation * 10) / 10),
    lightness: String(Math.round(hsl.lightness * 10) / 10),
  };
}

/**
 * Publish one atomic color without changing the current input buffers.
 */
function publish() {
  model.value = {
    hex: selectedHex.value,
    opacity: alpha.value,
  };
}

/**
 * Emit a semantic completion only when the selected value actually changed.
 */
function acceptChange() {
  if (props.disabled) {
    return;
  }
  syncBuffers();
  const value = {
    hex: selectedHex.value,
    opacity: alpha.value,
  };
  const key = JSON.stringify(value);
  if (key === lastAccepted) {
    return;
  }
  lastAccepted = key;
  emit("change", value);
}

/**
 * Finish editing and confirm the current canonical color.
 */
function confirmColor() {
  if (props.disabled) {
    return;
  }
  releasePointer();
  acceptChange();
  emit("confirm", {
    hex: selectedHex.value,
    opacity: alpha.value,
  });
}

/**
 * Preserve useful hue and saturation when RGB cannot represent them.
 *
 * @param next - Decoded external or typed color.
 */
function adopt(next: ColorPickerHsv) {
  hsv.value = {
    hue: next.saturation ? next.hue : hsv.value.hue,
    saturation: next.value ? next.saturation : hsv.value.saturation,
    value: next.value,
  };
}

/**
 * Check editable text without accepting values outside a color channel.
 *
 * @param key - Channel being edited.
 * @param value - Candidate text, including a temporary empty field.
 * @return Whether the candidate may remain in the input.
 */
function isAllowedFieldText(key: FieldKey, value: string): boolean {
  if (key === "hex") {
    return HEX_INPUT_PATTERN.test(value);
  }
  const max =
    key === "hue"
      ? 360
      : key === "saturation" || key === "lightness"
        ? 100
        : 255;
  return (
    value === "" || (CHANNEL_INPUT_PATTERN.test(value) && Number(value) <= max)
  );
}

/**
 * Stop invalid typing before the browser changes the field.
 *
 * @param key - Channel being edited.
 * @param event - Native beforeinput event bubbling from UiInput.
 */
function guardFieldInput(key: FieldKey, event: InputEvent) {
  const input = event.target;
  if (!(input instanceof HTMLInputElement) || event.data === null) {
    return;
  }
  if (key !== "hex") {
    if (!CHANNEL_CHARACTERS_PATTERN.test(event.data)) {
      event.preventDefault();
    }
    return;
  }
  const start = input.selectionStart ?? input.value.length;
  const end = input.selectionEnd ?? start;
  const candidate =
    input.value.slice(0, start) + event.data + input.value.slice(end);
  if (!isAllowedFieldText(key, candidate)) {
    event.preventDefault();
  }
}

/**
 * Restore rejected paste, range overflow or native bad input before v-model.
 *
 * @param key - Channel being edited.
 * @param event - Native input event captured on the UiInput wrapper.
 */
function filterFieldInput(key: FieldKey, event: Event) {
  const input = event.target;
  if (!(input instanceof HTMLInputElement)) {
    return;
  }
  if (
    props.disabled ||
    input.validity.badInput ||
    !isAllowedFieldText(key, input.value)
  ) {
    input.value = buffers.value[key];
  }
}

/**
 * Publish complete color values while retaining allowed editing prefixes.
 *
 * @param key - Channel being edited.
 * @param value - Filtered native input text.
 */
function editField(key: FieldKey, value: string) {
  if (props.disabled || !isAllowedFieldText(key, value)) {
    return;
  }
  buffers.value[key] = value;
  if (key === "hex") {
    const next = color.fromHex(value);
    if (!next) {
      return;
    }
    adopt(next);
  } else {
    if (fields.value.some((field) => buffers.value[field.key] === "")) {
      return;
    }
    if (format.value === "rgb") {
      const channels = [
        "red",
        "green",
        "blue",
      ] as const;
      const next = color.fromHex(
        channels
          .map((channel) =>
            Math.round(Number(buffers.value[channel]))
              .toString(16)
              .padStart(2, "0"),
          )
          .join(""),
      );
      if (next) {
        adopt(next);
      }
    } else {
      hsv.value = color.fromHsl({
        hue: Number(buffers.value.hue),
        saturation: Number(buffers.value.saturation),
        lightness: Number(buffers.value.lightness),
      });
    }
  }
  publish();
}

/**
 * Cycle the displayed representation without quantizing or changing the color.
 */
function nextFormat() {
  if (props.disabled) {
    return;
  }
  acceptChange();
  format.value =
    format.value === "hex" ? "rgb" : format.value === "rgb" ? "hsl" : "hex";
}

/**
 * Serialize the selected color and optional alpha as a CSS color.
 *
 * @return Text matching the active HEX, RGB or HSL representation.
 */
function getClipboardText(): string {
  if (format.value === "hex") {
    return (
      selectedHex.value +
      (alpha.value < 100
        ? Math.round((alpha.value * 255) / 100)
            .toString(16)
            .padStart(2, "0")
        : "")
    );
  }
  const rgb = color.toRgb(hsv.value);
  const hsl = color.toHsl(hsv.value);
  const channels =
    format.value === "rgb"
      ? [
          rgb.red,
          rgb.green,
          rgb.blue,
        ]
      : [
          Math.round(hsl.hue * 10) / 10,
          `${Math.round(hsl.saturation * 10) / 10}%`,
          `${Math.round(hsl.lightness * 10) / 10}%`,
        ];
  if (alpha.value < 100) {
    return `${format.value}a(${[
      ...channels,
      alpha.value / 100,
    ].join(", ")})`;
  }
  return `${format.value}(${channels.join(", ")})`;
}

/**
 * Release clipboard waiters and suppress feedback after panel disposal.
 */
function cancelCopy() {
  copyController?.abort();
  copyController = null;
  copying.value = false;
}

/**
 * Copy a CSS color in the click stack and report the browser result.
 *
 * @return Completion while this panel still owns the operation.
 */
async function copyColor() {
  if (props.disabled || copying.value) {
    return;
  }
  acceptChange();
  const value = getClipboardText();
  const controller = new AbortController();
  copyController = controller;
  copying.value = true;
  emit("copy");
  try {
    if (!navigator.clipboard?.writeText) {
      throw new DOMException("Text clipboard unavailable", "NotSupportedError");
    }
    await abortable(
      () => navigator.clipboard.writeText(value),
      controller.signal,
    );
    if (!controller.signal.aborted) {
      toast.show({
        type: "success",
        description: t("copied"),
      });
    }
  } catch (error) {
    if (!controller.signal.aborted) {
      const key =
        error instanceof DOMException && error.name === "NotSupportedError"
          ? "text_unavailable"
          : error instanceof DOMException &&
              (error.name === "NotAllowedError" ||
                error.name === "SecurityError")
            ? "denied"
            : "failed";
      toast.show({
        type: "error",
        description: t(`clipboard.${key}`),
      });
    }
  } finally {
    controller.abort();
    if (copyController === controller) {
      copyController = null;
      copying.value = false;
    }
  }
}

/**
 * Adapt native hidden ranges to the same numeric axis update as UiSlider.
 *
 * @param axis - HSV axis controlled by the input.
 * @param event - Native range input event.
 */
function changeAxis(axis: keyof ColorPickerHsv, event: Event) {
  updateAxis(axis, (event.target as HTMLInputElement).valueAsNumber);
}

/**
 * Synchronize numeric representations after an axis update.
 *
 * @param axis - HSV axis controlled by the slider.
 * @param value - Current numeric slider value.
 */
function updateAxis(axis: keyof ColorPickerHsv, value: number) {
  if (props.disabled) {
    return;
  }
  hsv.value = {
    ...hsv.value,
    [axis]: value,
  };
  syncBuffers();
  publish();
}

/**
 * Publish the opacity slider without changing an incomplete color input.
 *
 * @param value - Current opacity percentage.
 */
function changeOpacity(value: number) {
  if (props.disabled) {
    return;
  }
  alpha.value = value;
  publish();
}

/**
 * Update square coordinates using its current layout bounds, including zoom.
 *
 * @param event - Captured pointer event.
 */
function movePointer(event: PointerEvent) {
  const square = squareRef.value;
  if (props.disabled || pointerId !== event.pointerId || !square) {
    return;
  }
  const rect = square.getBoundingClientRect();
  if (!(rect.width && rect.height)) {
    return;
  }
  hsv.value = {
    ...hsv.value,
    saturation: Math.min(
      100,
      Math.max(0, ((event.clientX - rect.left) / rect.width) * 100),
    ),
    value: Math.min(
      100,
      Math.max(0, (1 - (event.clientY - rect.top) / rect.height) * 100),
    ),
  };
  syncBuffers();
  publish();
}

/**
 * Release the square-owned pointer capture on every exit path.
 */
function releasePointer() {
  const captured = pointerId;
  pointerId = null;
  const square = squareRef.value;
  if (captured !== null && square?.hasPointerCapture(captured)) {
    square.releasePointerCapture(captured);
  }
}
useEventListener(squareRef, "pointerdown", (event: PointerEvent) => {
  if (
    props.disabled ||
    pointerId !== null ||
    !event.isPrimary ||
    event.button !== 0
  ) {
    return;
  }
  event.preventDefault();
  squareRef.value?.querySelector("input")?.focus({
    preventScroll: true,
  });
  pointerId = event.pointerId;
  squareRef.value?.setPointerCapture(pointerId);
  movePointer(event);
});
useEventListener(squareRef, "pointermove", movePointer);
useEventListener(
  squareRef,
  [
    "pointerup",
    "pointercancel",
    "lostpointercapture",
  ],
  (event: PointerEvent) => {
    if (event.pointerId === pointerId) {
      releasePointer();
      acceptChange();
    }
  },
);
watch(
  () => props.disabled,
  (disabled) => {
    if (disabled) {
      cancelCopy();
      releasePointer();
    }
  },
);
watch(format, syncBuffers);
watch(
  () =>
    [
      model.value.hex,
      model.value.opacity,
    ] as const,
  ([hex, opacity]) => {
    const next = color.fromHex(hex);
    const boundedOpacity = Number.isFinite(opacity)
      ? Math.round(Math.min(100, Math.max(0, opacity)))
      : 100;
    if (
      next &&
      color.toHex(next) === selectedHex.value &&
      boundedOpacity === alpha.value
    ) {
      return;
    }
    releasePointer();
    if (next) {
      adopt(next);
    }
    alpha.value = boundedOpacity;
    syncBuffers();
    lastAccepted = JSON.stringify({
      hex: selectedHex.value,
      opacity: alpha.value,
    });
  },
  {
    immediate: true,
  },
);
onScopeDispose(() => {
  cancelCopy();
  releasePointer();
  acceptChange();
});
// Populate buffers even when the initial model is the default red.
syncBuffers();
lastAccepted = JSON.stringify({
  hex: selectedHex.value,
  opacity: alpha.value,
});
</script>

<i18n
  lang="json"
  src="./UiColorPickerPanel.locales.json"
></i18n>

<style scoped>
.ui_color_picker_panel {
  display: flex;
  flex-direction: column;
  gap: var(--s-5);
  min-width: 0;
  width: 100%;
  border: 0;
  /* Keep the edge marker and its shadow inside the scrollable panel. */
  padding: var(--s-5);

  .square_group {
    min-width: 0;
    padding: 0;
    margin: var(--s-4) 0;
    border: 0;
  }
  .color_square {
    position: relative;
    width: 100%;
    min-width: 0;
    aspect-ratio: 1;
    padding: 0;
    border: 0;
    border-radius: var(--br-2);
    background-image:
      linear-gradient(to top, #000, transparent),
      linear-gradient(to right, #fff, transparent);
    touch-action: none;
    cursor: crosshair;
    transition: none;
    &:focus-within {
      outline: var(--outline-1) solid var(--plt-neutral-border-focus);
      outline-offset: var(--s-2);
    }
  }
  .square_marker {
    position: absolute;
    width: var(--s-7);
    height: var(--s-7);
    border: var(--s-2) solid #fff;
    border-radius: 50%;
    box-shadow: 0 0 0 var(--s-1) #000;
    transform: translate(-50%, -50%);
    pointer-events: none;
    transition: none;
  }
  .hue_control {
    display: flex;
    flex-direction: column;
    gap: var(--s-3);
  }
  .color_fields {
    display: flex;
    gap: var(--s-3);
    > * {
      flex: 1;
      min-width: 0;
    }
  }
  .color_channel {
    display: flex;
    flex-direction: column;
    gap: var(--s-3);
  }
  .picker_actions {
    display: grid;
    grid-template-columns: calc(var(--s-17) + var(--s-12)) minmax(0, 1fr) auto auto;
    align-items: stretch;
    gap: var(--s-5);
  }
  .copy_button {
    justify-self: end;
  }
  .opacity_control {
    display: flex;
    flex-direction: column;
    gap: var(--s-3);
    min-width: 0;
  }
  .color_sample {
    justify-self: end;
    aspect-ratio: 1;
    height: 100%;
    overflow: hidden;
    border: var(--s-1) solid var(--plt-neutral-border-default);
    border-radius: var(--br-1);
    background:
      repeating-conic-gradient(
        var(--surface-page) 0% 25%,
        var(--surface-default) 0% 50%
      )
      0 / var(--s-5) var(--s-5);
    > span {
      display: block;
      width: 100%;
      height: 100%;
    }
  }
  &:disabled {
    .color_square {
      cursor: default;
    }
  }
}
</style>
