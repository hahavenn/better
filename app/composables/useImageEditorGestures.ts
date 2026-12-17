import { computed, onScopeDispose, shallowRef, watch } from "vue";

import type UiImageEditorText from "~/components/ui/ImageEditor/UiImageEditorText.vue";
import type useImageEditorNavigation from "~/composables/useImageEditorNavigation.js";
import type useImageEditorSession from "~/composables/useImageEditorSession.js";
import type {
  ImageEditorPoint,
  ImageEditorRect,
} from "~/types/media/imageEditor.js";

import useImageEditorTouch from "~/composables/useImageEditorTouch.js";

const MAX_POINTS = 8192;

type GestureOptions = {
  draw: () => void;
};

/**
 * Coordinate pointer, touch and keyboard input within one editor session.
 *
 * @description
 * Physical gestures share the session's drafts and commit boundary. Navigation
 * never becomes an image operation; cancellation and scope disposal release
 * captured contacts and invalidate pending touch navigation.
 *
 * @param session - Sole owner of edits, tool state and semantic actions.
 * @param navigation - Workspace geometry and cursor-anchored zoom.
 * @param options - Preview invalidation callback.
 * @return Gesture handlers, tool guides and the interaction completion boundary.
 */
export default function (
  session: ReturnType<typeof useImageEditorSession>,
  navigation: ReturnType<typeof useImageEditorNavigation>,
  options: GestureOptions,
) {
  const {
    bitmap,
    loading,
    busy,
    confirmation,
    tool,
    draft,
    textDraft,
    crop,
    cropChanged,
    angle,
    size,
    thickness,
    color,
    opacity,
    doubleHead,
    dashed,
    curved,
    normalizeCrop,
    fitCrop,
    commit,
    confirmTool,
    canCommit,
    action,
    undo,
    redo,
  } = session;
  const {
    canvasRef,
    viewportRef,
    canvasStyle,
    canvasOffset,
    navigationRevision,
  } = navigation;
  const textEditorRef = shallowRef<InstanceType<
    typeof UiImageEditorText
  > | null>(null);
  const drawing = shallowRef(false);

  const keyboardActive = shallowRef(false);

  const keyboardCursor = shallowRef<ImageEditorPoint | null>(null);

  const arrowHandles = computed(() =>
    draft.value?.tool === "arrow" && !drawing.value
      ? [
          draft.value.points[0],
          draft.value.points.at(-1),
          draft.value.control,
        ].filter((at): at is ImageEditorPoint => Boolean(at))
      : [],
  );

  const eraserPosition = shallowRef<ImageEditorPoint | null>(null);

  let eraserPointer: ImageEditorPoint | null = null;

  let pointerId: number | null = null;

  let movingCrop: {
    start: ImageEditorPoint;
    rect: ImageEditorRect;
  } | null = null;

  let cropCoordinates: DOMRect | null = null;

  let cropStart: ImageEditorPoint | null = null;

  let panStart: {
    x: number;
    y: number;
    left: number;
    top: number;
  } | null = null;

  let handle: "start" | "end" | "control" | null = null;

  let keyboardPoint: ImageEditorPoint = {
    x: 0,
    y: 0,
  };

  let keyboardDrawing = false;

  const touch = useImageEditorTouch(session, navigation, {
    hasPointerCapture: () => pointerId !== null,
    finishInteraction,
    startGesture: startCanvasGesture,
    moveGesture: moveCanvasGesture,
    endGesture: endCanvasGesture,
    clearEraserCursor,
    eraserTouch: (contact) => {
      eraserPointer = {
        x: contact.clientX,
        y: contact.clientY,
      };
      updateEraserPosition();
    },
  });

  function cancelDraft() {
    draft.value = null;
    drawing.value = false;
    keyboardDrawing = false;
    handle = null;
  }

  function cancelGesture() {
    textEditorRef.value?.cancelInteraction();
    touch.reset();
    releasePointer();
    clearEraserCursor();
    cancelDraft();
    cropStart = null;
    cropCoordinates = null;
    movingCrop = null;
  }

  function releasePointer(deferUntilPointerUp = false) {
    const canvas = canvasRef.value;
    const captured = pointerId;
    pointerId = null;
    panStart = null;
    if (
      !deferUntilPointerUp &&
      captured !== null &&
      canvas?.hasPointerCapture(captured)
    ) {
      canvas.releasePointerCapture(captured);
    }
  }

  /**
   * End physical input while retaining unconfirmed tool edits in the preview.
   *
   * @description
   * Completed freehand strokes enter working history; arrows remain adjustable.
   * Only explicit confirmation advances the confirmed history checkpoint. Keep
   * physical capture until pointerup so a trailing click cannot activate another
   * control. A rejected working commit leaves the draft available.
   *
   * @return Whether the gesture ended and the action may continue.
   */
  function finishInteraction(): boolean {
    textEditorRef.value?.finishInteraction();
    navigationRevision.value += 1;
    touch.finishInteraction();
    releasePointer(true);
    clearEraserCursor();
    const active = drawing.value || keyboardDrawing || cropStart || movingCrop;
    keyboardDrawing = false;
    if (active && !end()) {
      return false;
    }
    return true;
  }

  function point(
    event: Pick<PointerEvent, "clientX" | "clientY">,
  ): ImageEditorPoint {
    const rect = cropCoordinates ?? canvasRef.value?.getBoundingClientRect();
    return rect
      ? {
          x: Math.min(
            size.value.width,
            Math.max(
              0,
              ((event.clientX - rect.left) / rect.width) * size.value.width,
            ),
          ),
          y: Math.min(
            size.value.height,
            Math.max(
              0,
              ((event.clientY - rect.top) / rect.height) * size.value.height,
            ),
          ),
        }
      : {
          x: 0,
          y: 0,
        };
  }

  /**
   * Hide the eraser boundary when its pointer or context becomes inactive.
   *
   * @description
   * Pointer coordinates stay local to this editor and never enter its history.
   */
  function clearEraserCursor() {
    eraserPointer = null;
    eraserPosition.value = null;
  }

  /**
   * Keep the eraser boundary under the pointer after zooming or scrolling.
   *
   * @description
   * Read the current canvas bounds after layout; the circle uses native image
   * coordinates while its SVG stroke keeps a constant screen thickness.
   */
  function updateEraserPosition() {
    if (!eraserPointer) {
      return;
    }
    const rect = canvasRef.value?.getBoundingClientRect();
    eraserPosition.value =
      rect &&
      rect.width > 0 &&
      rect.height > 0 &&
      eraserPointer.x >= rect.left &&
      eraserPointer.x <= rect.right &&
      eraserPointer.y >= rect.top &&
      eraserPointer.y <= rect.bottom
        ? point({
            clientX: eraserPointer.x,
            clientY: eraserPointer.y,
          })
        : null;
  }

  /**
   * Preview the eraser footprint before pressing and during an active gesture.
   *
   * @param event - Pointer input belonging to the canvas or its captured gesture.
   */
  function updateEraserPointer(event: PointerEvent) {
    if (event.pointerType === "touch") {
      return;
    }
    if (pointerId !== null && event.pointerId !== pointerId) {
      return;
    }
    if (
      tool.value !== "eraser" ||
      !bitmap.value ||
      loading.value ||
      busy.value ||
      angle.value
    ) {
      clearEraserCursor();
      return;
    }
    eraserPointer = {
      x: event.clientX,
      y: event.clientY,
    };
    updateEraserPosition();
  }

  function begin(at: ImageEditorPoint) {
    if (tool.value === "crop") {
      const rect = crop.value;
      const canvasWidth = canvasRef.value?.getBoundingClientRect().width ?? 1;
      const radius = (12 * size.value.width) / canvasWidth;
      const corners = [
        {
          x: rect.x,
          y: rect.y,
        },
        {
          x: rect.x + rect.width,
          y: rect.y,
        },
        {
          x: rect.x,
          y: rect.y + rect.height,
        },
        {
          x: rect.x + rect.width,
          y: rect.y + rect.height,
        },
      ];
      const corner = corners.find(
        (candidate) =>
          Math.hypot(at.x - candidate.x, at.y - candidate.y) <= radius,
      );
      if (corner && (cropChanged.value || session.lockedRatio)) {
        cropStart = {
          x: corner.x === rect.x ? rect.x + rect.width : rect.x,
          y: corner.y === rect.y ? rect.y + rect.height : rect.y,
        };
      } else if (
        (cropChanged.value || session.lockedRatio) &&
        at.x > rect.x &&
        at.x < rect.x + rect.width &&
        at.y > rect.y &&
        at.y < rect.y + rect.height
      ) {
        movingCrop = {
          start: at,
          rect: {
            ...rect,
          },
        };
      } else {
        cropStart = at;
      }
      return;
    }
    if (tool.value === "pan") {
      return;
    }
    if (!canCommit()) {
      return;
    }
    if (tool.value === "text") {
      textEditorRef.value?.begin(at);
      drawing.value = true;
      return;
    }
    draft.value = {
      kind: "stroke",
      tool: tool.value,
      points: [
        at,
      ],
      control: null,
      color: color.value,
      opacity: opacity.value / 100,
      thickness: thickness.value,
      doubleHead: doubleHead.value,
      dashed: dashed.value,
    };
    drawing.value = true;
  }

  function move(at: ImageEditorPoint) {
    if (tool.value === "text") {
      textEditorRef.value?.move(at);
      return;
    }
    if (movingCrop) {
      crop.value = {
        ...movingCrop.rect,
        x:
          movingCrop.rect.x +
          (session.lockedRatio ? -1 : 1) * (at.x - movingCrop.start.x),
        y:
          movingCrop.rect.y +
          (session.lockedRatio ? -1 : 1) * (at.y - movingCrop.start.y),
      };
      normalizeCrop();
      return;
    }
    if (cropStart) {
      crop.value = {
        x: Math.min(cropStart.x, at.x),
        y: Math.min(cropStart.y, at.y),
        width: Math.max(1, Math.abs(at.x - cropStart.x)),
        height: Math.max(1, Math.abs(at.y - cropStart.y)),
      };
      fitCrop();
      return;
    }
    const stroke = draft.value;
    if (!stroke) {
      return;
    }
    if (handle === "control") {
      draft.value = {
        ...stroke,
        control: at,
      };
    } else if (handle === "start") {
      draft.value = {
        ...stroke,
        points: [
          at,
          stroke.points.at(-1) ?? at,
        ],
      };
    } else if (handle === "end" || stroke.tool === "arrow") {
      draft.value = {
        ...stroke,
        points: [
          stroke.points[0] ?? at,
          at,
        ],
      };
    } else {
      const points =
        stroke.points.length < MAX_POINTS
          ? stroke.points
          : stroke.points.filter((_, index) => index % 2 === 0);
      draft.value = {
        ...stroke,
        points: [
          ...points,
          at,
        ],
      };
    }
  }

  function end(): boolean {
    if (tool.value === "text") {
      drawing.value = false;
      textEditorRef.value?.end();
      return true;
    }
    cropStart = null;
    cropCoordinates = null;
    movingCrop = null;
    const stroke = draft.value;
    drawing.value = false;
    if (!stroke) {
      return true;
    }
    if (stroke.tool !== "arrow") {
      if (commit(stroke)) {
        action(stroke.tool === "eraser" ? "erase" : "draw");
        return true;
      }
      return false;
    }
    const first = stroke.points[0];
    const last = stroke.points.at(-1);
    if (first && last && Math.hypot(first.x - last.x, first.y - last.y) < 1) {
      cancelDraft();
      return true;
    }
    if (curved.value && !stroke.control && first && last) {
      draft.value = {
        ...stroke,
        control: {
          x: (first.x + last.x) / 2,
          y: (first.y + last.y) / 2,
        },
      };
    }
    handle = null;
    return true;
  }

  /**
   * Start one image gesture independently of its physical input device.
   *
   * @param event - Client position shared by pointer and touch input.
   * @return Whether the editor accepted this gesture.
   */
  function startCanvasGesture(
    event: Pick<PointerEvent, "clientX" | "clientY">,
  ): boolean {
    if (!bitmap.value || loading.value || busy.value) {
      return false;
    }
    navigationRevision.value += 1;
    keyboardActive.value = false;
    canvasRef.value?.focus({
      preventScroll: true,
    });
    if (tool.value === "pan") {
      const viewport = viewportRef.value;
      if (viewport) {
        panStart = {
          x: event.clientX,
          y: event.clientY,
          left: viewport.scrollLeft,
          top: viewport.scrollTop,
        };
      }
      return true;
    }
    const at = point(event);
    if (draft.value?.tool === "arrow" && !drawing.value) {
      const candidates = [
        {
          key: "start",
          at: draft.value.points[0],
        },
        {
          key: "end",
          at: draft.value.points.at(-1),
        },
        {
          key: "control",
          at: draft.value.control,
        },
      ] as const;
      let distance = Number.POSITIVE_INFINITY;
      for (const candidate of candidates) {
        if (candidate.at) {
          const next = Math.hypot(at.x - candidate.at.x, at.y - candidate.at.y);
          if (next < distance) {
            handle = candidate.key;
            distance = next;
          }
        }
      }
      drawing.value = true;
      move(at);
      return true;
    }
    begin(at);
    if (session.lockedRatio && tool.value === "crop") {
      cropCoordinates = canvasRef.value?.getBoundingClientRect() ?? null;
    }
    return true;
  }

  function pointerDown(event: PointerEvent) {
    if (
      event.pointerType === "touch" ||
      !touch.isIdle() ||
      event.button !== 0 ||
      pointerId !== null ||
      !startCanvasGesture(event)
    ) {
      return;
    }
    pointerId = event.pointerId;
    updateEraserPointer(event);
    canvasRef.value?.setPointerCapture(event.pointerId);
  }

  /**
   * Move an annotation or the viewport with either a pointer or one touch.
   *
   * @param event - Current client position for the accepted gesture.
   */
  function moveCanvasGesture(event: Pick<PointerEvent, "clientX" | "clientY">) {
    if (panStart && viewportRef.value) {
      viewportRef.value.scrollLeft = panStart.left - event.clientX + panStart.x;
      viewportRef.value.scrollTop = panStart.top - event.clientY + panStart.y;
    } else if (drawing.value || cropStart || movingCrop) {
      move(point(event));
    }
  }

  /**
   * Finish a logical image gesture without taking ownership of native capture.
   *
   * @param event - Final client position before this contact was released.
   */
  function endCanvasGesture(event: Pick<PointerEvent, "clientX" | "clientY">) {
    if (panStart) {
      panStart = null;
    } else if (drawing.value || cropStart || movingCrop) {
      move(point(event));
      end();
    }
  }

  function pointerMove(event: PointerEvent) {
    if (event.pointerType === "touch") {
      return;
    }
    updateEraserPointer(event);
    if (event.pointerId === pointerId) {
      moveCanvasGesture(event);
    }
  }

  function pointerUp(event: PointerEvent) {
    if (event.pointerType === "touch") {
      return;
    }
    if (event.pointerId !== pointerId) {
      if (canvasRef.value?.hasPointerCapture(event.pointerId)) {
        canvasRef.value.releasePointerCapture(event.pointerId);
      }
      return;
    }
    pointerId = null;
    endCanvasGesture(event);
    if (canvasRef.value?.hasPointerCapture(event.pointerId)) {
      canvasRef.value.releasePointerCapture(event.pointerId);
    }
    updateEraserPointer(event);
  }

  /**
   * Let native touch cancellation own touch sequences; cancel other pointers.
   *
   * @param event - Pointer cancellation emitted by the browser.
   */
  function pointerCancel(event: PointerEvent) {
    if (event.pointerType !== "touch") {
      cancelGesture();
    }
  }

  function finishArrow() {
    confirmTool();
  }

  function finishKeyboardGesture() {
    clearEraserCursor();
    keyboardCursor.value = null;
    if (keyboardDrawing) {
      keyboardDrawing = false;
      end();
    }
  }

  function canvasKeydown(event: KeyboardEvent) {
    if (loading.value || busy.value || !bitmap.value) {
      return;
    }
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "z") {
      event.preventDefault();
      if (event.shiftKey) {
        redo();
      } else {
        undo();
      }
      return;
    }
    if (
      tool.value === "crop" &&
      session.lockedRatio &&
      [
        "+",
        "=",
        "-",
        "Enter",
        " ",
      ].includes(event.key)
    ) {
      event.preventDefault();
      if (event.key === "Enter" || event.key === " ") {
        confirmTool();
      } else {
        session.scaleCrop(event.key === "-" ? 1 / 1.25 : 1.25);
      }
      return;
    }
    keyboardActive.value = true;
    const step = event.shiftKey ? 10 : 1;
    if (
      [
        "ArrowLeft",
        "ArrowRight",
        "ArrowUp",
        "ArrowDown",
      ].includes(event.key)
    ) {
      event.preventDefault();
      const dx =
        event.key === "ArrowRight"
          ? step
          : event.key === "ArrowLeft"
            ? -step
            : 0;
      const dy =
        event.key === "ArrowDown" ? step : event.key === "ArrowUp" ? -step : 0;
      if (tool.value === "crop" && session.lockedRatio) {
        session.moveCrop(dx, dy);
        options.draw();
        return;
      }
      if (tool.value === "pan") {
        viewportRef.value?.scrollBy(dx * 10, dy * 10);
        return;
      }
      keyboardPoint = {
        x: Math.min(size.value.width, Math.max(0, keyboardPoint.x + dx)),
        y: Math.min(size.value.height, Math.max(0, keyboardPoint.y + dy)),
      };
      if (draft.value?.tool === "arrow" && !keyboardDrawing && curved.value) {
        handle = "control";
        move(keyboardPoint);
      } else if (keyboardDrawing) {
        move(keyboardPoint);
      }
      options.draw();
    } else if (event.key === " " || event.key === "Enter") {
      event.preventDefault();
      if (keyboardDrawing) {
        keyboardDrawing = false;
        end();
      } else if (tool.value === "text" && textDraft.value) {
        textEditorRef.value?.edit();
      } else if (draft.value?.tool === "arrow") {
        finishArrow();
      } else {
        begin(keyboardPoint);
        keyboardDrawing = true;
      }
    }
    if (tool.value === "eraser") {
      eraserPointer = null;
      eraserPosition.value = {
        ...keyboardPoint,
      };
    }
  }

  watch(
    [
      tool,
      angle,
      confirmation,
      busy,
    ],
    clearEraserCursor,
  );

  watch(
    [
      canvasStyle,
      canvasOffset,
    ],
    updateEraserPosition,
    {
      flush: "post",
    },
  );
  function clearCropGesture() {
    cropStart = null;
    cropCoordinates = null;
    movingCrop = null;
  }
  function clampCursor() {
    keyboardPoint = {
      x: Math.min(size.value.width, Math.max(0, keyboardPoint.x)),
      y: Math.min(size.value.height, Math.max(0, keyboardPoint.y)),
    };
  }
  function finishEditing() {
    textEditorRef.value?.finishEditing();
  }
  function syncKeyboardCursor() {
    keyboardCursor.value =
      keyboardActive.value &&
      !angle.value &&
      document.activeElement === canvasRef.value &&
      tool.value !== "eraser"
        ? {
            ...keyboardPoint,
          }
        : null;
  }
  watch(
    bitmap,
    (value) => {
      if (value) {
        keyboardPoint = {
          x: size.value.width / 2,
          y: size.value.height / 2,
        };
      }
    },
    {
      flush: "sync",
    },
  );
  onScopeDispose(() => {
    releasePointer();
  });
  return {
    drawing,
    keyboardActive,
    keyboardCursor,
    arrowHandles,
    eraserPosition,
    textEditorRef,
    cancelDraft,
    clearCropGesture,
    clampCursor,
    finishEditing,
    finishInteraction,
    syncKeyboardCursor,
    cancelGesture,
    clearEraserCursor,
    updateEraserPosition,
    updateEraserPointer,
    pointerDown,
    pointerMove,
    pointerUp,
    pointerCancel,
    touchStart: touch.touchStart,
    touchMove: touch.touchMove,
    touchEnd: touch.touchEnd,
    canvasKeydown,
    finishKeyboardGesture,
  };
}
