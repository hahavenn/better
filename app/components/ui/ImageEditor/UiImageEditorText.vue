<template>
  <div
    class="image_editor_text"
    @touchcancel.stop
    @touchend.stop
    @touchmove.stop
    @touchstart.stop
  >
    <div
      aria-hidden="true"
      class="text_outline"
      v-if="model"
      :style="frameStyle"
    >
      <span
        class="text_handle_outline"
        v-for="handle in HANDLES"
        :key="handle.edge"
        :class="handle.edge"
      />
    </div>
    <div
      class="text_frame"
      v-if="model"
      :style="frameStyle"
      @lostpointercapture="finishGesture"
      @pointercancel="finishGesture"
      @pointermove="moveGesture"
      @pointerup="finishGesture"
    >
      <div
        aria-hidden="true"
        class="text_background"
        v-if="model.background"
        :style="{
          backgroundColor: model.background.color,
          opacity: model.background.opacity,
        }"
      />
      <UiTextArea
        class="text_input"
        v-if="editing"
        ref="inputRef"
        v-model="value"
        :disabled="props.disabled"
        :label="t('input')"
        :placeholder="t('placeholder')"
        :rows="1"
        :save-on-enter="false"
        :spellcheck="false"
        :typography="inputStyle"
        @blur="finishEditing"
        @cancel="finishEditing"
        @keydown="inputKeydown"
      />
      <button
        class="text_preview"
        type="button"
        v-else
        :aria-label="t('edit')"
        :disabled="props.disabled"
        :style="inputStyle"
        @click="edit"
      >
        <span
          v-for="(line, index) in model.lines"
          :key="index"
          >{{
            line || "\u00a0"
          }}</span
        >
      </button>
      <button
        class="text_edge"
        type="button"
        v-for="handle in HANDLES"
        :key="handle.edge"
        :aria-label="t(handle.label)"
        :class="handle.edge"
        :disabled="props.disabled"
        @keydown="edgeKeydown($event, handle.edge)"
        @keyup="finishKeyGesture"
        @pointerdown="startGesture($event, handle.edge)"
      >
        <span class="text_handle">
          <UiIcon
            palette="neutral"
            :icon="handle.icon"
            :rotate-turn="handle.edge === 'scale' ? 0.25 : 0"
          />
        </span>
      </button>
    </div>
  </div>
</template>

<i18n
  lang="json"
  src="./UiImageEditorText.locales.json"
></i18n>

<script
  lang="ts"
  setup
>
import {
  computed,
  nextTick,
  onMounted,
  onScopeDispose,
  shallowRef,
  useTemplateRef,
  watch,
} from "vue";
import { useI18n } from "#imports";

import type {
  ImageEditorPoint,
  ImageEditorText,
} from "~/types/media/imageEditor.js";
import type { UiImageEditorTextProps } from "./types.js";

import IMAGE_EDITOR_TEXT from "~/constants/imageEditorText.js";

import imageEditor from "~/utils/media/imageEditor/index.js";

import UiIcon from "~/components/ui/Icon/UiIcon.vue";
import UiTextArea from "~/components/ui/TextArea/UiTextArea.vue";

const props = defineProps<UiImageEditorTextProps>();
const model = defineModel<ImageEditorText | null>({
  required: true,
});
const emit = defineEmits<{
  confirm: [];
  action: [
    action: "create" | "edit" | "move" | "resize" | "scale",
  ];
}>();
const { t } = useI18n({
  useScope: "local",
});
const HANDLES = [
  {
    edge: "top",
    icon: "drag_pan",
    label: "move",
  },
  {
    edge: "left",
    icon: "arrow_range",
    label: "resize_left",
  },
  {
    edge: "right",
    icon: "arrow_range",
    label: "resize_right",
  },
  {
    edge: "scale",
    icon: "resize_window",
    label: "scale",
  },
] as const;
type Edge = (typeof HANDLES)[number]["edge"];
const inputRef = useTemplateRef<InstanceType<typeof UiTextArea>>("inputRef");
const editing = shallowRef(false);
// Plain input belongs to the parent opening so cancelling its close dialog
// can remount this frame without losing manual line breaks or unfinished input.
const value = defineModel<string>("value", {
  required: true,
});
let alive = true;
let blockRevision = 0;
let measure: HTMLCanvasElement | null = null;
let context: CanvasRenderingContext2D | null = null;
let creating: ImageEditorPoint | null = null;
let keyAction: "move" | "resize" | "scale" | null = null;
let gesture: {
  pointerId: number;
  target: HTMLButtonElement;
  edge: Edge;
  start: ImageEditorPoint;
  frame: ImageEditorText;
  changed: boolean;
} | null = null;

const frameStyle = computed(() => {
  const frame = model.value;
  return frame
    ? {
        left: `${frame.x * props.scale}px`,
        top: `${frame.y * props.scale}px`,
        width: `${frame.width * props.scale}px`,
        height: `${frame.height * props.scale}px`,
      }
    : {};
});
const inputStyle = computed(() => {
  const frame = model.value;
  return {
    fontFamily: IMAGE_EDITOR_TEXT.fontFamily,
    fontSize: `${(frame?.fontSize ?? 1) * props.scale}px`,
    lineHeight: `${(frame?.fontSize ?? 1) * IMAGE_EDITOR_TEXT.lineHeight * props.scale}px`,
    padding: `${(frame?.fontSize ?? 1) * IMAGE_EDITOR_TEXT.padding * props.scale}px`,
    color: frame?.color ?? props.color.hex,
    opacity: frame?.opacity ?? props.color.opacity / 100,
    height: `${(frame?.height ?? 1) * props.scale}px`,
  };
});

/**
 * Cancel physical creation without leaving a latent resize gesture behind.
 *
 * @description An unfinished frame is discarded; an existing block is retained.
 */
function cancelInteraction() {
  finishGesture();
  if (creating) {
    creating = null;
    model.value = null;
  }
}

/**
 * Lay out the current native textarea value without changing the frame width.
 *
 * @description Height follows the visual line count, including empty lines and
 * internal padding, and shrinks again when text is removed.
 * @param frame - Current frame or new geometry supplied by a width gesture.
 */
function layout(frame = model.value) {
  if (!(frame && context)) {
    return;
  }
  const lines = imageEditor.layoutText(
    context,
    value.value,
    frame.width,
    frame.fontSize,
  );
  const height =
    frame.fontSize *
    (lines.length * IMAGE_EDITOR_TEXT.lineHeight +
      2 * IMAGE_EDITOR_TEXT.padding);
  model.value = {
    ...frame,
    lines,
    height,
    y: Math.min(frame.y, Math.max(0, props.size.height - height)),
  };
}

/**
 * End native input before moving or scaling, freezing its current visual lines.
 *
 * @description Scaling preserves these lines until the user opens input again.
 */
function finishEditing() {
  if (editing.value) {
    layout();
  }
  editing.value = false;
}

/**
 * Focus only the still-current pending block after Vue mounts its input.
 *
 * @description A block revision and the owner lifetime reject obsolete focus work.
 */
function focusInput() {
  const revision = blockRevision;
  nextTick(() => {
    if (
      alive &&
      editing.value &&
      model.value &&
      revision === blockRevision &&
      !props.disabled &&
      !document.querySelector("[data-context-overlay]")
    ) {
      inputRef.value?.focus({
        preventScroll: true,
      });
    }
  });
}

/**
 * Return to input for the current unconfirmed block only.
 *
 * @description Accepted text commands never own selectable frames.
 */
function edit() {
  if (!model.value || props.disabled) {
    return;
  }
  editing.value = true;
  focusInput();
  emit("action", "edit");
}

/**
 * Start a new frame, or leave input when the user touches outside this block.
 *
 * @param at - Position in native image pixels.
 */
function begin(at: ImageEditorPoint) {
  if (props.disabled || !context) {
    return;
  }
  if (model.value) {
    finishEditing();
    return;
  }
  const fontSize = Math.max(
    0.01,
    Math.min(24 / props.scale, props.size.width / 10, props.size.height / 10),
  );
  const width = Math.min(
    props.size.width,
    Math.max(fontSize * 4, props.size.width / 2),
  );
  const height = Math.min(
    props.size.height,
    fontSize * (IMAGE_EDITOR_TEXT.lineHeight + 2 * IMAGE_EDITOR_TEXT.padding),
  );
  blockRevision += 1;
  creating = at;
  model.value = {
    kind: "text",
    x: Math.min(at.x, props.size.width - width),
    y: Math.min(at.y, props.size.height - height),
    width,
    height,
    fontSize,
    lines: [
      "",
    ],
    color: props.color.hex,
    opacity: props.color.opacity / 100,
    background: props.background
      ? {
          color: props.background.hex,
          opacity: props.background.opacity / 100,
        }
      : null,
  };
}

/**
 * Draw the initial frame without changing an already populated text block.
 *
 * @param at - Current image point of the creation gesture.
 */
function move(at: ImageEditorPoint) {
  const frame = model.value;
  if (
    !(frame && creating) ||
    Math.hypot(at.x - creating.x, at.y - creating.y) * props.scale < 4
  ) {
    return;
  }
  const width = Math.min(
    props.size.width,
    Math.max(frame.fontSize * 2.5, Math.abs(at.x - creating.x)),
  );
  const height = Math.min(
    props.size.height,
    Math.max(
      frame.fontSize *
        (IMAGE_EDITOR_TEXT.lineHeight + 2 * IMAGE_EDITOR_TEXT.padding),
      Math.abs(at.y - creating.y),
    ),
  );
  model.value = {
    ...frame,
    x: Math.min(Math.min(creating.x, at.x), props.size.width - width),
    y: Math.min(Math.min(creating.y, at.y), props.size.height - height),
    width,
    height,
  };
}

/**
 * Finish a creation gesture and open its native text input.
 *
 * @description Image history remains unchanged until explicit confirmation.
 */
function end() {
  if (!creating) {
    return;
  }
  creating = null;
  layout();
  emit("action", "create");
  edit();
}

/**
 * Move a frame within the image while preserving its text layout.
 *
 * @param frame - Original frame before the gesture.
 * @param delta - Native-pixel movement relative to its starting point.
 */
function translate(frame: ImageEditorText, delta: ImageEditorPoint) {
  model.value = {
    ...frame,
    x: Math.max(0, Math.min(props.size.width - frame.width, frame.x + delta.x)),
    y: Math.max(
      0,
      Math.min(props.size.height - frame.height, frame.y + delta.y),
    ),
  };
}

/**
 * Change the frame width while reflowing text at its existing font size.
 *
 * @param frame - Original geometry before the width gesture.
 * @param edge - Horizontal edge being moved.
 * @param delta - Native-pixel horizontal movement.
 */
function resize(frame: ImageEditorText, edge: "left" | "right", delta: number) {
  const right = frame.x + frame.width;
  const limit = edge === "left" ? right : props.size.width - frame.x;
  const width = Math.min(
    limit,
    Math.max(
      frame.fontSize * 2.5,
      frame.width + (edge === "left" ? -delta : delta),
    ),
  );
  layout({
    ...frame,
    x: edge === "left" ? right - width : frame.x,
    width,
  });
}

/**
 * Scale from the top-right corner while anchoring the opposite corner.
 *
 * @description Project pointer movement onto the frame diagonal so both axes
 * control one scale factor. Frozen lines, aspect ratio and font size scale
 * together without reflow, and the frame stays within the image.
 * @param frame - Original frame and frozen visual lines.
 * @param delta - Native-pixel movement of the top-right corner.
 */
function scaleFrame(frame: ImageEditorText, delta: ImageEditorPoint) {
  const bottom = frame.y + frame.height;
  const desired =
    1 +
    (delta.x * frame.width - delta.y * frame.height) /
      (frame.width ** 2 + frame.height ** 2);
  const factor = Math.max(
    Math.min(1 / frame.width, 1),
    Math.min(
      desired,
      (props.size.width - frame.x) / frame.width,
      bottom / frame.height,
    ),
  );
  const width = frame.width * factor;
  const height = frame.height * factor;
  model.value = {
    ...frame,
    y: bottom - height,
    width,
    height,
    fontSize: frame.fontSize * factor,
  };
}

/**
 * Capture a frame edge without letting the workspace paint or pan underneath.
 *
 * @param event - Native mouse, pen or touch pointer on an edge button.
 * @param edge - Moving or scaling edge selected by the user.
 */
function startGesture(event: PointerEvent, edge: Edge) {
  if (
    event.button !== 0 ||
    gesture ||
    props.disabled ||
    !model.value ||
    !(event.currentTarget instanceof HTMLButtonElement)
  ) {
    return;
  }
  event.preventDefault();
  event.stopPropagation();
  finishEditing();
  const frame = model.value;
  if (!frame) {
    return;
  }
  gesture = {
    pointerId: event.pointerId,
    target: event.currentTarget,
    edge,
    start: {
      x: event.clientX,
      y: event.clientY,
    },
    frame,
    changed: false,
  };
  gesture.target.setPointerCapture(event.pointerId);
}

/**
 * Move, reflow or proportionally scale during a captured frame gesture.
 *
 * @param event - Position of the pointer that owns the active edge.
 */
function moveGesture(event: PointerEvent) {
  if (!gesture || event.pointerId !== gesture.pointerId) {
    return;
  }
  event.preventDefault();
  const delta = {
    x: (event.clientX - gesture.start.x) / props.scale,
    y: (event.clientY - gesture.start.y) / props.scale,
  };
  if (gesture.edge === "top") {
    translate(gesture.frame, delta);
  } else if (gesture.edge === "scale") {
    scaleFrame(gesture.frame, delta);
  } else {
    resize(gesture.frame, gesture.edge, delta.x);
  }
  gesture.changed ||= delta.x !== 0 || delta.y !== 0;
}

/**
 * Release physical capture without confirming or losing the pending text.
 *
 * @param event - Owning pointer event, omitted for a programmatic toolbar action.
 */
function finishGesture(event?: PointerEvent) {
  if (event && gesture && event.pointerId !== gesture.pointerId) {
    return;
  }
  const current = gesture;
  gesture = null;
  if (!current) {
    return;
  }
  if (current.target.hasPointerCapture(current.pointerId)) {
    current.target.releasePointerCapture(current.pointerId);
  }
  if (current.changed && alive) {
    emit(
      "action",
      current.edge === "top"
        ? "move"
        : current.edge === "scale"
          ? "scale"
          : "resize",
    );
  }
}

/**
 * Move, reflow or scale with the same handles and keyboard arrows.
 *
 * @param event - Keyboard input on one of the accessible frame edges.
 * @param edge - Edge that owns focus.
 */
function edgeKeydown(event: KeyboardEvent, edge: Edge) {
  if (
    !model.value ||
    props.disabled ||
    ![
      "ArrowLeft",
      "ArrowRight",
      "ArrowUp",
      "ArrowDown",
    ].includes(event.key)
  ) {
    return;
  }
  event.preventDefault();
  event.stopPropagation();
  finishEditing();
  const frame = model.value;
  if (!frame) {
    return;
  }
  const step = event.shiftKey ? 10 : 1;
  const dx =
    event.key === "ArrowLeft" ? -step : event.key === "ArrowRight" ? step : 0;
  const dy =
    event.key === "ArrowUp" ? -step : event.key === "ArrowDown" ? step : 0;
  if (edge === "top") {
    translate(frame, {
      x: dx,
      y: dy,
    });
    keyAction = "move";
  } else if (edge === "scale") {
    scaleFrame(frame, {
      x: dx,
      y: dy,
    });
    keyAction = "scale";
  } else if (dx) {
    resize(frame, edge, dx);
    keyAction = "resize";
  }
}

/**
 * Report one accepted keyboard movement without logging repeated key events.
 *
 * @description Moving a frame does not write image history before confirmation.
 */
function finishKeyGesture() {
  if (keyAction) {
    emit("action", keyAction);
  }
  keyAction = null;
}

/**
 * Keep Enter available for newlines and Escape local to text input.
 *
 * @param event - Native keyboard event bubbling from the project textarea.
 */
function inputKeydown(event: KeyboardEvent) {
  if (event.key === "Escape") {
    event.preventDefault();
    event.stopPropagation();
    finishEditing();
  } else if (
    event.key === "Enter" &&
    (event.ctrlKey || event.metaKey) &&
    !event.isComposing
  ) {
    event.preventDefault();
    event.stopPropagation();
    finishEditing();
    emit("confirm");
  }
}

watch(value, () => layout(), {
  flush: "sync",
});
watch(
  () => [
    props.color,
    props.background,
  ],
  () => {
    if (model.value) {
      model.value = {
        ...model.value,
        color: props.color.hex,
        opacity: props.color.opacity / 100,
        background: props.background
          ? {
              color: props.background.hex,
              opacity: props.background.opacity / 100,
            }
          : null,
      };
    }
  },
  {
    deep: true,
  },
);
watch(model, (frame) => {
  if (!frame) {
    blockRevision += 1;
    finishGesture();
    value.value = "";
    editing.value = false;
    creating = null;
    keyAction = null;
  }
});
onMounted(() => {
  measure = document.createElement("canvas");
  context = measure.getContext("2d");
});
onScopeDispose(() => {
  alive = false;
  finishGesture();
  context = null;
  if (measure) {
    measure.width = 0;
    measure.height = 0;
  }
  measure = null;
});

defineExpose({
  begin,
  move,
  end,
  edit,
  finishInteraction: finishGesture,
  cancelInteraction,
  finishEditing,
});
</script>

<style scoped>
.image_editor_text {
  position: absolute;
  inset: 0;
  overflow: clip;
  pointer-events: none;
  transition: none;
  /* Keep inversion outside the isolated text layer so it can see the photo. */
  .text_outline {
    position: absolute;
    outline: var(--s-1) solid #fff;
    mix-blend-mode: difference;
    filter: drop-shadow(0 0 var(--s-1) #808080);
    pointer-events: none;
    transition: none;
    .text_handle_outline {
      position: absolute;
      width: var(--s-10);
      height: var(--s-10);
      outline: var(--s-1) solid #fff;
      border-radius: 50%;
      transform: translate(-50%, -50%);
      transition: none;
      &.top {
        left: 50%;
        top: 0;
      }
      &.left {
        left: 0;
        top: 50%;
      }
      &.right {
        left: 100%;
        top: 50%;
      }
      &.scale {
        left: 100%;
        top: 0;
      }
    }
  }
  .text_frame {
    position: absolute;
    isolation: isolate;
    pointer-events: auto;
    transition: none;
    .text_background {
      position: absolute;
      z-index: 0;
      inset: 0;
      pointer-events: none;
    }
    .text_preview {
      position: relative;
      z-index: 1;
      display: block;
      width: 100%;
      border: 0;
      text-align: left;
      background: transparent;
      overflow: hidden;
      cursor: text;
      transition: none;
      &:focus-visible {
        outline: var(--outline-1) solid var(--plt-neutral-border-focus);
      }
      span {
        display: block;
        font: inherit;
        line-height: inherit;
        color: inherit;
        white-space: pre;
      }
    }
    .text_input {
      position: relative;
      z-index: 1;
      height: 100%;
      & :deep(.textarea_wrp) {
        height: 100%;
        background: transparent;
        border: 0;
        border-radius: 0;
        outline: none;
      }
      & :deep(textarea) {
        min-height: 0;
        resize: none;
        white-space: pre-wrap;
        overflow-wrap: anywhere;
        word-break: normal;
        letter-spacing: normal;
        tab-size: 1;
        overflow: hidden;
        transition: none;
      }
      & :deep(.textarea_wrp:focus-within) {
        outline: none;
      }
    }
    .text_edge {
      position: absolute;
      z-index: 2;
      overflow: visible;
      background: transparent;
      border: 0;
      padding: 0;
      touch-action: none;
      transition: none;
      .text_handle {
        position: absolute;
        top: 50%;
        left: 50%;
        display: grid;
        place-items: center;
        width: var(--s-10);
        height: var(--s-10);
        border: var(--s-1) solid var(--plt-neutral-border-default);
        border-radius: 50%;
        background: var(--surface-default);
        transform: translate(-50%, -50%);
        transition: none;
        & :deep(svg) {
          width: var(--s-8);
          height: var(--s-8);
        }
      }
      &:focus-visible {
        outline: none;
        .text_handle {
          outline: var(--outline-1) solid var(--plt-neutral-border-focus);
        }
      }
      &:disabled .text_handle {
        opacity: 0.5;
      }
      &:hover:not(:disabled) .text_handle {
        border-color: var(--plt-neutral-border-hover);
      }
      &.top {
        left: 0;
        width: 100%;
        height: min(var(--s-10), 33%);
        cursor: move;
        top: 0;
        transform: translateY(-50%);
      }
      &.left,
      &.right {
        top: 0;
        width: min(var(--s-10), 33%);
        height: 100%;
        cursor: ew-resize;
      }
      &.left {
        left: 0;
        transform: translateX(-50%);
      }
      &.right {
        right: 0;
        transform: translateX(50%);
      }
      &.scale {
        top: 0;
        right: 0;
        width: var(--s-10);
        height: var(--s-10);
        transform: translate(50%, -50%);
        cursor: nesw-resize;
      }
    }
  }
}
</style>
