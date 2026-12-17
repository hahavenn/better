<template>
  <p
    class="a11y_visible"
    :id="hintId"
  >
    {{ t(hintKey) }}
  </p>
  <UiCustomScroll>
    <div
      class="viewport"
      :class="{
        fixed_crop: Boolean(workspace.fixedFrame.value),
      }"
      :ref="workspace.viewportRef"
      :style="{
        cursor: tool === 'pan' ? 'grab' : 'crosshair',
      }"
      @scroll.passive="updateEraserPosition"
      @touchcancel.prevent="cancelGesture"
      @touchend.prevent="touchEnd"
      @touchmove.prevent="touchMove"
      @touchstart.prevent="touchStart"
    >
      <div class="canvas_workspace">
        <div
          class="canvas_stage"
          :style="{
            ...canvasStyle,
            transform: `translate(${canvasOffset.x}px, ${canvasOffset.y}px)`,
          }"
        >
          <canvas
            aria-hidden="true"
            class="rotation_preview"
            v-show="angle"
            :ref="workspace.rotationCanvasRef"
            :style="rotationStyle"
          />
          <canvas
            tabindex="0"
            :aria-describedby="hintId"
            :aria-label="t('canvas')"
            :ref="workspace.canvasRef"
            @blur="finishKeyboardGesture"
            @keydown="canvasKeydown"
            @pointercancel="pointerCancel"
            @pointerdown="pointerDown"
            @pointerenter="updateEraserPointer"
            @pointerleave="clearEraserCursor"
            @pointermove="pointerMove"
            @pointerup="pointerUp"
            @wheel="wheelZoom"
          />
          <svg
            aria-hidden="true"
            class="interaction_overlay"
            fill="none"
            focusable="false"
            preserveAspectRatio="none"
            v-if="bitmap && !angle && (arrowHandles.length || keyboardCursor)"
            :viewBox="`0 0 ${size.width} ${size.height}`"
          >
            <circle
              stroke="currentColor"
              stroke-width="2"
              vector-effect="non-scaling-stroke"
              v-for="(at, index) in arrowHandles"
              :key="index"
              :cx="at.x"
              :cy="at.y"
              :r="7 / canvasScale"
            />
            <rect
              stroke="currentColor"
              stroke-width="2"
              vector-effect="non-scaling-stroke"
              v-if="keyboardCursor"
              :height="8 / canvasScale"
              :width="8 / canvasScale"
              :x="keyboardCursor.x - 4 / canvasScale"
              :y="keyboardCursor.y - 4 / canvasScale"
            />
          </svg>
          <UiImageEditorText
            v-if="tool === 'text' && bitmap"
            v-model="textDraft"
            v-model:value="textValue"
            :background="textBackgroundEnabled ? textBackground : null"
            :color="textColor"
            :disabled="loading || busy"
            :ref="workspace.textEditorRef"
            :scale="Number.parseFloat(canvasStyle.width) / size.width"
            :size="size"
            @action="action(`text.${$event}`)"
            @confirm="confirmTool"
            @wheel="wheelZoom"
          />
          <svg
            aria-hidden="true"
            class="rotation_frame"
            fill="none"
            focusable="false"
            preserveAspectRatio="none"
            v-if="angle && bitmap"
            :viewBox="`0 0 ${size.width} ${size.height}`"
          >
            <rect
              stroke="currentColor"
              stroke-width="1"
              vector-effect="non-scaling-stroke"
              :height="size.height"
              :width="size.width"
            />
          </svg>
          <svg
            aria-hidden="true"
            class="frame_shading"
            focusable="false"
            preserveAspectRatio="none"
            v-if="bitmap && previewRadius > 0"
            :viewBox="`0 0 ${outputSize.width} ${outputSize.height}`"
          >
            <defs>
              <mask
                maskUnits="userSpaceOnUse"
                :height="outputSize.height"
                :id="maskId"
                :width="outputSize.width"
                :x="0"
                :y="0"
              >
                <rect
                  fill="white"
                  :height="outputSize.height"
                  :width="outputSize.width"
                />
                <rect
                  fill="black"
                  :height="previewFrame.height"
                  :rx="previewFrame.width * previewRadius"
                  :ry="previewFrame.height * previewRadius"
                  :width="previewFrame.width"
                  :x="previewFrame.x"
                  :y="previewFrame.y"
                />
              </mask>
            </defs>
            <rect
              class="frame_dim"
              :height="outputSize.height"
              :mask="`url(#${maskId})`"
              :width="outputSize.width"
            />
          </svg>
          <svg
            aria-hidden="true"
            class="crop_overlay"
            fill="none"
            focusable="false"
            preserveAspectRatio="none"
            v-if="bitmap && (previewRadius > 0 || (tool === 'crop' && !angle))"
            :viewBox="`0 0 ${outputSize.width} ${outputSize.height}`"
          >
            <rect
              stroke="currentColor"
              stroke-dasharray="6 4"
              stroke-width="2"
              vector-effect="non-scaling-stroke"
              :height="previewRadius > 0 ? previewFrame.height : crop.height"
              :rx="previewRadius > 0 ? previewFrame.width * previewRadius : 0"
              :ry="previewRadius > 0 ? previewFrame.height * previewRadius : 0"
              :width="previewRadius > 0 ? previewFrame.width : crop.width"
              :x="previewRadius > 0 ? previewFrame.x : crop.x"
              :y="previewRadius > 0 ? previewFrame.y : crop.y"
            />
            <template
              v-if="props.session.lockedRatio && tool === 'crop' && !angle"
            >
              <circle
                stroke="currentColor"
                stroke-width="2"
                vector-effect="non-scaling-stroke"
                v-for="(handle, index) in cropHandles"
                :key="index"
                :cx="handle.x"
                :cy="handle.y"
                :r="5 / canvasScale"
              />
            </template>
          </svg>
          <svg
            aria-hidden="true"
            class="eraser_overlay"
            fill="none"
            focusable="false"
            preserveAspectRatio="none"
            v-if="
              tool === 'eraser' &&
              eraserPosition &&
              bitmap &&
              !loading &&
              !busy &&
              !angle
            "
            :viewBox="`0 0 ${size.width} ${size.height}`"
          >
            <circle
              stroke="currentColor"
              stroke-width="1"
              vector-effect="non-scaling-stroke"
              :cx="eraserPosition.x"
              :cy="eraserPosition.y"
              :r="thickness / 2"
            />
          </svg>
        </div>
      </div>
    </div>
  </UiCustomScroll>
</template>

<i18n
  lang="json"
  src="./UiImageEditorWorkspace.locales.json"
></i18n>

<script
  lang="ts"
  setup
>
import { computed, onBeforeUnmount, useId } from "vue";
import { useI18n, useMediaQuery } from "#imports";

import type useImageEditorSession from "~/composables/useImageEditorSession.js";
import type useImageEditorWorkspace from "~/composables/useImageEditorWorkspace.js";

import UiCustomScroll from "~/components/ui/CustomScroll/UiCustomScroll.vue";
import UiImageEditorText from "./UiImageEditorText.vue";

const props = defineProps<{
  /**
   * Editor-owned photo state and operations rendered by this workspace.
   */
  session: ReturnType<typeof useImageEditorSession>;
  /**
   * Editor-owned canvas geometry, DOM refs and input gesture handlers.
   */
  workspace: ReturnType<typeof useImageEditorWorkspace>;
}>();
const {
  tool,
  bitmap,
  angle,
  size,
  crop,
  previewRadius,
  previewFrame,
  outputSize,
  thickness,
  loading,
  busy,
  textDraft,
  textValue,
  textBackgroundEnabled,
  textBackground,
  textColor,
  confirmTool,
  action,
} = props.session;
const {
  canvasStyle,
  canvasOffset,
  canvasScale,
  rotationStyle,
  arrowHandles,
  keyboardCursor,
  eraserPosition,
  updateEraserPosition,
  cancelGesture,
  touchEnd,
  touchMove,
  touchStart,
  finishKeyboardGesture,
  canvasKeydown,
  pointerCancel,
  pointerDown,
  updateEraserPointer,
  clearEraserCursor,
  pointerMove,
  pointerUp,
  wheelZoom,
} = props.workspace;
const { t } = useI18n({
  useScope: "local",
});
const cropHandles = computed(() => [
  {
    x: crop.value.x,
    y: crop.value.y,
  },
  {
    x: crop.value.x + crop.value.width,
    y: crop.value.y,
  },
  {
    x: crop.value.x,
    y: crop.value.y + crop.value.height,
  },
  {
    x: crop.value.x + crop.value.width,
    y: crop.value.y + crop.value.height,
  },
]);
const maskId = `image-editor-frame-${useId()}`;
const hintId = `image-editor-canvas-${useId()}`;

const isMobile = useMediaQuery("(width < 48rem)");
const { curved } = props.session;
const hintKey = computed(() => {
  if (props.session.lockedRatio && tool.value === "crop") {
    return "fixed_crop_hint";
  }
  switch (tool.value) {
    case "text":
      return "text_hint";
    case "arrow":
      return curved.value ? "curve_hint" : "canvas_hint";
    case "crop":
      return isMobile.value ? "mobile_crop_hint" : "crop_hint";
    default:
      return "canvas_hint";
  }
});

/**
 * Release DOM raster buffers when the dialog temporarily removes this view.
 *
 * @description The session keeps its source, preview cache and pending edits.
 */
onBeforeUnmount(() => {
  for (const canvas of [
    props.workspace.canvasRef.value,
    props.workspace.rotationCanvasRef.value,
  ]) {
    if (canvas) {
      canvas.width = 0;
      canvas.height = 0;
    }
  }
});
</script>

<style scoped>
.viewport {
  flex: 1 1 auto;
  width: 100%;
  height: 45dvh;
  min-height: 0;
  overflow: auto;
  overscroll-behavior: contain;
  touch-action: none;
  background: var(--surface-page);
  padding: var(--s-7);
}

.canvas_stage {
  position: relative;
  margin: auto;
  transition: none;
}
.canvas_workspace {
  display: grid;
  place-items: center;
  width: max-content;
  height: max-content;
  min-width: 100%;
  min-height: 100%;
  overflow: clip;
  overflow-clip-margin: var(--s-7);
}
.viewport.fixed_crop {
  overflow: hidden;
  .canvas_workspace {
    position: relative;
    width: 100%;
    height: 100%;
  }
  .canvas_stage {
    position: absolute;
    inset: 0 auto auto 0;
    margin: 0;
  }
}
.frame_shading {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
  transition: none;

  /* Mask geometry must follow direct manipulation without global transitions. */
  mask,
  rect {
    transition: none;
  }

  .frame_dim {
    fill: var(--image-editor-frame-shade);
  }
}
.crop_overlay,
.eraser_overlay,
.rotation_frame,
.interaction_overlay {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  overflow: visible;
  pointer-events: none;
  /* White difference blending inverts the pixels visible beneath each guide. */
  color: #fff;
  mix-blend-mode: difference;
  /* Mid-gray keeps a visible halo where pure inversion nearly cancels out. */
  filter: drop-shadow(0 0 var(--s-1) #808080);
  transition: none;

  rect,
  circle {
    color: inherit;
    transition: none;
  }
}
.rotation_preview {
  position: absolute;
  inset: 0;
  opacity: 0.25;
  pointer-events: none;
}
canvas {
  display: block;
  width: 100%;
  height: 100%;
  touch-action: none;
  max-width: none;
  color: var(--plt-neutral-surface-text-default);
  transition: none;
}
</style>
