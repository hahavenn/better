<template>
  <DefineDrawingTools>
    <UiButton
      v-for="option in DRAWING_TOOLS"
      :key="option.id"
      :aria-label="t(option.id)"
      :aria-pressed="tool === option.id"
      :icon="{
        icon: option.icon,
      }"
      :is-active="tool === option.id"
      :no-background="tool !== option.id"
      :no-border="tool !== option.id"
      :square="true"
      :title="t(option.id)"
      @click="selectTool(option.id)"
    />
  </DefineDrawingTools>
  <DefineTransformTools v-slot="{ cropOnly }">
    <template
      v-for="option in cropOnly ? CROP_TOOLS : TRANSFORM_TOOLS"
      :key="option.id"
    >
      <UiButton
        :aria-label="t(option.id)"
        :aria-pressed="tool === option.id"
        :icon="{
          icon: option.icon,
        }"
        :is-active="tool === option.id"
        :no-background="tool !== option.id"
        :no-border="tool !== option.id"
        :square="true"
        :title="t(option.id)"
        @click="selectTool(option.id)"
      />
      <UiButton
        aria-keyshortcuts="F"
        v-if="option.id === 'pan' && isDesktop"
        :aria-label="t(desktopFullscreen ? 'exit_fullscreen' : 'fullscreen')"
        :aria-pressed="desktopFullscreen"
        :icon="{
          icon: desktopFullscreen ? 'fullscreen_exit' : 'fullscreen',
        }"
        :is-active="desktopFullscreen"
        :no-background="!desktopFullscreen"
        :no-border="!desktopFullscreen"
        :square="true"
        :title="`${t(desktopFullscreen ? 'exit_fullscreen' : 'fullscreen')} (F)`"
        @click="$emit('toggle-fullscreen')"
      />
    </template>
  </DefineTransformTools>
  <DefineStrokeSettings>
    <UiImageEditorStrokeSettings
      v-if="tool === 'brush' || tool === 'eraser' || tool === 'arrow'"
      v-model:thickness="thickness"
      :can-confirm="hasToolChanges"
      :color="pickerValue"
      :disabled="disabled"
      :tool="tool"
      @action="action"
      @color-change="acceptPickerChange"
      @confirm="confirmTool"
      @picker-open="pickerOpenChanged"
      @update:color="updatePicker"
    />
  </DefineStrokeSettings>
  <DefineCropSettings>
    <UiImageEditorCropSettings
      v-if="tool === 'crop'"
      v-model:inputs="cropInputs"
      :can-confirm="hasToolChanges"
      :crop="crop"
      :locked-ratio="lockedRatio"
      :mobile="isMobile"
      :ratio="ratio"
      :size="size"
      @confirm="confirmTool"
      @normalize="normalizeCrop"
      @preview="previewCropInput"
      @ratio="toggleRatio"
      @resize="resizeCrop"
      @scale="scaleCrop"
    />
  </DefineCropSettings>
  <DefineTransformSettings>
    <UiImageEditorTransformSettings
      v-model:angle-input="angleInput"
      :angle="angle"
      :can-confirm="hasToolChanges"
      :mobile="isMobile"
      :tool="tool"
      @accept-angle="acceptAngleInput"
      @action="action"
      @confirm="confirmTool"
      @flip="flip"
      @preview-angle="previewAngleValue"
      @preview-input="previewAngle"
      @rotate="rotateQuarterTurn"
    />
  </DefineTransformSettings>
  <fieldset
    class="editor_controls"
    ref="controlsRef"
    :disabled="disabled"
  >
    <legend class="a11y_visible">{{ t("tools") }}</legend>
    <template v-if="isMobile">
      <UiCustomScroll v-if="transformSettingsOpen || tool !== 'pan'">
        <fieldset
          class="mobile_settings"
          :class="{
            scrollable: transformSettingsOpen || tool === 'crop',
            compact: compactControls,
          }"
          :id="mobileSettingsId"
        >
          <legend class="a11y_visible">
            {{
              t(
                transformSettingsOpen
                  ? "rotate"
                  : tool === "crop"
                    ? "crop"
                    : "tool_settings",
              )
            }}
          </legend>
          <template v-if="transformSettingsOpen">
            <fieldset class="tools">
              <legend class="a11y_visible">{{ t("transform") }}</legend>
              <ReuseTransformSettings />
            </fieldset>
          </template>
          <fieldset
            class="tools"
            v-else-if="tool === 'crop'"
          >
            <legend class="a11y_visible">{{ t("crop") }}</legend>
            <ReuseCropSettings />
          </fieldset>
          <template v-else>
            <div
              class="settings"
              v-if="tool !== 'arrow' && tool !== 'text'"
            >
              <ReuseStrokeSettings />
            </div>
            <UiImageEditorTextSettings
              v-if="tool === 'text'"
              v-model:color="textColor"
              v-model:background="textBackground"
              v-model:background-enabled="textBackgroundEnabled"
              :can-confirm="hasToolChanges"
              :disabled="disabled"
              @action="action"
              @confirm="confirmTool"
              @picker-open="textPickerChanged"
            />
            <UiImageEditorArrowSettings
              v-if="tool === 'arrow'"
              :can-confirm="hasToolChanges"
              :curved="curved"
              :dashed="dashed"
              :double-head="doubleHead"
              @confirm="confirmTool"
              @toggle-curve="toggleArrowCurve"
              @toggle-style="toggleArrowStyle"
            >
              <ReuseStrokeSettings v-if="isMobile" />
            </UiImageEditorArrowSettings>
          </template>
        </fieldset>
      </UiCustomScroll>
      <UiCustomScroll>
        <fieldset class="tools mobile_tool_row">
          <legend class="a11y_visible">{{ t("tools") }}</legend>
          <UiButton
            :aria-label="t('pan')"
            :aria-pressed="tool === 'pan' && !transformSettingsOpen"
            :icon="{
              icon: 'pan_tool',
            }"
            :is-active="tool === 'pan' && !transformSettingsOpen"
            :no-background="tool !== 'pan' || transformSettingsOpen"
            :no-border="tool !== 'pan' || transformSettingsOpen"
            :square="true"
            :title="t('pan')"
            @click="selectTool('pan')"
          />
          <ReuseDrawingTools />
          <ReuseTransformTools :crop-only="true" />
          <UiButton
            :aria-controls="
              transformSettingsOpen ? mobileSettingsId : undefined
            "
            :aria-expanded="transformSettingsOpen"
            :aria-label="t('rotate')"
            :icon="{
              icon: 'screen_rotation_alt',
            }"
            :is-active="transformSettingsOpen"
            :no-background="!transformSettingsOpen"
            :no-border="!transformSettingsOpen"
            :square="true"
            :title="t('rotate')"
            @click="toggleTransformSettings"
          />
        </fieldset>
      </UiCustomScroll>
    </template>
    <template v-else>
      <fieldset class="tools">
        <legend class="a11y_visible">{{ t("tools") }}</legend>
        <ReuseDrawingTools />
        <ReuseTransformTools
          v-if="compactControls"
          :crop-only="false"
        />
        <UiDropdown
          align="left"
          v-if="settingsInDropdown"
          v-model:open="toolSettingsOpen"
          @open-change="toolSettingsChanged"
        >
          <template #trigger="{ open, panelId, toggle }">
            <UiButton
              :aria-controls="open ? panelId : undefined"
              :aria-expanded="open"
              :aria-label="t('tool_settings')"
              :icon="{
                icon: 'chevron_right',
                rotateTurn: open ? 0.75 : 0.25,
              }"
              :no-background="true"
              :no-border="true"
              :title="t('tool_settings')"
              @click="toggle"
              >{{
                t("tool_settings")
              }}</UiButton
            >
          </template>
          <fieldset
            class="editor_settings"
            :disabled="disabled"
          >
            <legend class="a11y_visible">{{ t("tool_settings") }}</legend>
            <fieldset class="tools">
              <legend class="a11y_visible">{{ t("transform") }}</legend>
              <ReuseTransformSettings />
            </fieldset>
            <UiDivider
              thickness="--s-1"
              v-if="tool === 'crop'"
            />
            <ReuseCropSettings />
          </fieldset>
        </UiDropdown>
      </fieldset>
      <UiDivider
        thickness="--s-1"
        v-if="hasDrawingSettings || !settingsInDropdown"
      />
      <div
        class="settings drawing_settings"
        v-if="hasDrawingSettings"
      >
        <ReuseStrokeSettings />
        <UiImageEditorTextSettings
          v-if="tool === 'text'"
          v-model:color="textColor"
          v-model:background="textBackground"
          v-model:background-enabled="textBackgroundEnabled"
          :can-confirm="hasToolChanges"
          :disabled="disabled"
          @action="action"
          @confirm="confirmTool"
          @picker-open="textPickerChanged"
        />
        <UiImageEditorArrowSettings
          v-if="tool === 'arrow'"
          :can-confirm="hasToolChanges"
          :curved="curved"
          :dashed="dashed"
          :double-head="doubleHead"
          @confirm="confirmTool"
          @toggle-curve="toggleArrowCurve"
          @toggle-style="toggleArrowStyle"
        >
          <ReuseStrokeSettings v-if="isMobile" />
        </UiImageEditorArrowSettings>
      </div>
      <UiDivider
        thickness="--s-1"
        v-if="hasDrawingSettings && !settingsInDropdown"
      />
      <fieldset
        class="tools transform_tools"
        v-if="!settingsInDropdown"
      >
        <legend class="a11y_visible">{{ t("transform") }}</legend>
        <ReuseTransformTools :crop-only="false" />
        <ReuseTransformSettings />
      </fieldset>
      <UiDivider
        thickness="--s-1"
        v-if="tool === 'crop' && !settingsInDropdown"
      />
      <ReuseCropSettings v-if="!settingsInDropdown" />
    </template>
  </fieldset>
</template>

<i18n
  lang="json"
  src="./UiImageEditorToolbar.locales.json"
></i18n>

<script
  lang="ts"
  setup
>
import { computed, toRefs, useId, useTemplateRef } from "vue";
import { createReusableTemplate, useI18n, useMediaQuery } from "#imports";

import type useImageEditorSession from "~/composables/useImageEditorSession.js";

import UiButton from "~/components/ui/Button/UiButton.vue";
import UiCustomScroll from "~/components/ui/CustomScroll/UiCustomScroll.vue";
import UiDivider from "~/components/ui/Divider/UiDivider.vue";
import UiDropdown from "~/components/ui/Dropdown/UiDropdown.vue";
import UiImageEditorArrowSettings from "./UiImageEditorArrowSettings.vue";
import UiImageEditorCropSettings from "./UiImageEditorCropSettings.vue";
import UiImageEditorStrokeSettings from "./UiImageEditorStrokeSettings.vue";
import UiImageEditorTextSettings from "./UiImageEditorTextSettings.vue";
import UiImageEditorTransformSettings from "./UiImageEditorTransformSettings.vue";

const props = defineProps<{
  /**
   * Editor-owned tool state and operations shared by the toolbar controls.
   */
  session: ReturnType<typeof useImageEditorSession>;
  /**
   * Render the mobile tool row and collapsible settings layout.
   */
  mobile: boolean;
  /**
   * Compact control groups when the available toolbar width is constrained.
   */
  compact: boolean;
  /**
   * Reflect the current desktop fullscreen state in its toggle control.
   */
  fullscreen: boolean;
}>();
defineEmits<{
  "toggle-fullscreen": [];
}>();
const {
  mobile: isMobile,
  compact: compactControls,
  fullscreen: desktopFullscreen,
} = toRefs(props);
const {
  tool,
  toolSettingsOpen,
  transformSettingsOpen,
  loading,
  busy,
  bitmap,
  thickness,
  pickerValue,
  textColor,
  textBackground,
  textBackgroundEnabled,
  curved,
  doubleHead,
  dashed,
  cropInputs,
  size,
  crop,
  ratio,
  lockedRatio,
  scaleCrop,
  angleInput,
  angle,
  hasToolChanges,
  action,
  updatePicker,
  acceptPickerChange,
  pickerOpenChanged,
  textPickerChanged,
  toolSettingsChanged,
  toggleTransformSettings,
  selectTool,
  confirmTool,
  toggleArrowCurve,
  toggleArrowStyle,
  toggleRatio,
  normalizeCrop,
  previewCropInput,
  resizeCrop,
  flip,
  rotateQuarterTurn,
  acceptAngleInput,
  previewAngle,
  previewAngleValue,
} = props.session;
const disabled = computed(() => loading.value || busy.value || !bitmap.value);
const { t } = useI18n({
  useScope: "local",
});
const mobileSettingsId = `image-editor-settings-${useId()}`;
const controlsRef = useTemplateRef<HTMLFieldSetElement>("controlsRef");
const isDesktop = useMediaQuery("(width >= 80rem)");
const [DefineDrawingTools, ReuseDrawingTools] = createReusableTemplate({
  inheritAttrs: false,
});

const [DefineStrokeSettings, ReuseStrokeSettings] = createReusableTemplate({
  inheritAttrs: false,
});

const [DefineCropSettings, ReuseCropSettings] = createReusableTemplate({
  inheritAttrs: false,
});

const [DefineTransformTools, ReuseTransformTools] = createReusableTemplate<{
  cropOnly: boolean;
}>({
  inheritAttrs: false,
});

const [DefineTransformSettings, ReuseTransformSettings] =
  createReusableTemplate({
    inheritAttrs: false,
  });

const DRAWING_TOOLS = [
  {
    id: "brush",
    icon: "brush",
  },
  {
    id: "eraser",
    icon: "ink_eraser",
  },
  {
    id: "arrow",
    icon: "arrow_right_alt",
  },
  {
    id: "text",
    icon: "text_fields",
  },
] as const;

const TRANSFORM_TOOLS = [
  {
    id: "pan",
    icon: "pan_tool",
  },
  {
    id: "crop",
    icon: "crop",
  },
] as const;

const CROP_TOOLS = TRANSFORM_TOOLS.filter((option) => option.id === "crop");

const hasDrawingSettings = computed(() =>
  DRAWING_TOOLS.some((option) => option.id === tool.value),
);

const controlsLayout = computed(() =>
  isMobile.value ? "mobile" : compactControls.value ? "compact" : "inline",
);

const settingsInDropdown = computed(() => controlsLayout.value === "compact");

/**
 * Focus the first tool after the owning editor switches its responsive layout.
 *
 * @description The panel owns its DOM; its host only requests focus restoration.
 */
function focus() {
  controlsRef.value?.querySelector<HTMLButtonElement>("button")?.focus();
}
defineExpose({
  focus,
});
</script>

<style scoped>
.editor_controls {
  flex-shrink: 0;
  border: 0;
  padding: 0;
  min-width: 0;
  display: grid;
  gap: var(--s-4);
}
.editor_settings {
  border: 0;
  padding: 0;
  min-width: 0;
  display: grid;
  gap: var(--s-4);
}
.tools,
.settings {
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
.mobile_tool_row {
  justify-content: center;
  flex-wrap: nowrap;
  overflow-x: auto;
  overscroll-behavior-x: contain;
  padding-block: var(--s-2);
}
.mobile_settings {
  border: 0;
  padding: var(--s-2) 0;
  min-width: 0;
  display: grid;
  gap: var(--s-4);
  :deep(.tools),
  :deep(.settings) {
    justify-content: center;
  }
  &.scrollable {
    max-height: min(12rem, 30dvh);
    overflow: auto;
    overscroll-behavior: contain;
    &.compact {
      max-height: min(
        12rem,
        max(var(--s-16), calc(30dvh - var(--s-16) - var(--s-8)))
      );
    }
  }
}
</style>
