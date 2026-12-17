import {
  computed,
  nextTick,
  onBeforeUnmount,
  onScopeDispose,
  shallowRef,
  watch,
} from "vue";
import { useResizeObserver } from "#imports";

import type useImageEditorSession from "~/composables/useImageEditorSession.js";

import imageEditor from "~/utils/media/imageEditor/index.js";

import useImageEditorGestures from "~/composables/useImageEditorGestures.js";
import useImageEditorNavigation from "~/composables/useImageEditorNavigation.js";

/**
 * Keep preview resources and workspace input attached to the editor's lifetime.
 *
 * @description
 * Rendering controls may remount during a close confirmation. Controllers keep
 * zoom and pending edits while DOM refs reconnect. The preview cache, native
 * canvases and gesture state are released when the owning editor is disposed.
 *
 * @param session - Photo source, history and semantic editing operations.
 * @param translate - Editor-owned error messages.
 * @return Workspace controller consumed by the canvas and status components.
 */
export default function (
  session: ReturnType<typeof useImageEditorSession>,
  translate: (key: "rotation_small" | "preview_failed") => string,
) {
  const {
    bitmap,
    history,
    draft,
    angle,
    tool,
    crop,
    confirmation,
    size,
    outputSize,
    error,
  } = session;
  const fixedFrame = computed(() =>
    session.lockedRatio && tool.value === "crop" && !angle.value
      ? crop.value
      : null,
  );
  const navigation = useImageEditorNavigation({
    size,
    frame: fixedFrame,
    signal: session.signal,
    action: session.action,
    finishInteraction: () => gestures.finishInteraction(),
  });
  const gestures = useImageEditorGestures(session, navigation, {
    draw,
  });
  const { canvasRef, viewportRef, fitCanvas } = navigation;
  const rotationCanvasRef = shallowRef<HTMLCanvasElement | null>(null);
  let previewRenderer: ReturnType<typeof imageEditor.createPreview> | null =
    null;
  const previewSize = computed(() => {
    const radians = (angle.value * Math.PI) / 180;
    const cosine = Math.abs(Math.cos(radians));
    const sine = Math.abs(Math.sin(radians));
    return {
      width: size.value.width * cosine + size.value.height * sine,
      height: size.value.width * sine + size.value.height * cosine,
    };
  });

  const rotationStyle = computed(() =>
    angle.value
      ? {
          left: `${((outputSize.value.width - previewSize.value.width) / (2 * outputSize.value.width)) * 100}%`,
          top: `${((outputSize.value.height - previewSize.value.height) / (2 * outputSize.value.height)) * 100}%`,
          width: `${(previewSize.value.width / outputSize.value.width) * 100}%`,
          height: `${(previewSize.value.height / outputSize.value.height) * 100}%`,
        }
      : {},
  );
  function draw() {
    gestures.keyboardCursor.value = null;
    const canvas = canvasRef.value;
    const source = bitmap.value;
    if (!(canvas && source)) {
      return;
    }
    if (outputSize.value.width < 1 || outputSize.value.height < 1) {
      error.value = translate("rotation_small");
      return;
    }
    let rendered: HTMLCanvasElement | null = null;
    try {
      rendered = previewRenderer?.render(history.value, draft.value) ?? null;
      if (!rendered) {
        return;
      }
      const previewScale = Math.min(
        rendered.width / size.value.width,
        rendered.height / size.value.height,
      );
      canvas.width = angle.value
        ? Math.max(1, Math.floor(outputSize.value.width * previewScale))
        : rendered.width;
      canvas.height = angle.value
        ? Math.max(1, Math.floor(outputSize.value.height * previewScale))
        : rendered.height;
      const context = canvas.getContext("2d");
      if (!context) {
        throw new Error("Canvas unavailable");
      }
      const rotationCanvas = rotationCanvasRef.value;
      if (angle.value) {
        const radians = (angle.value * Math.PI) / 180;
        const photoWidth = size.value.width * previewScale;
        const photoHeight = size.value.height * previewScale;
        context.save();
        context.translate(canvas.width / 2, canvas.height / 2);
        context.rotate(radians);
        context.drawImage(
          rendered,
          -photoWidth / 2,
          -photoHeight / 2,
          photoWidth,
          photoHeight,
        );
        context.restore();
        if (rotationCanvas) {
          rotationCanvas.width = Math.ceil(
            previewSize.value.width * previewScale,
          );
          rotationCanvas.height = Math.ceil(
            previewSize.value.height * previewScale,
          );
          const rotationContext = rotationCanvas.getContext("2d");
          if (!rotationContext) {
            throw new Error("Rotation preview canvas is unavailable");
          }
          rotationContext.translate(
            rotationCanvas.width / 2,
            rotationCanvas.height / 2,
          );
          rotationContext.rotate(radians);
          rotationContext.drawImage(
            rendered,
            -photoWidth / 2,
            -photoHeight / 2,
            photoWidth,
            photoHeight,
          );
          rotationContext.setTransform(1, 0, 0, 1, 0, 0);
          rotationContext.clearRect(
            (rotationCanvas.width *
              (1 - outputSize.value.width / previewSize.value.width)) /
              2,
            (rotationCanvas.height *
              (1 - outputSize.value.height / previewSize.value.height)) /
              2,
            (rotationCanvas.width * outputSize.value.width) /
              previewSize.value.width,
            (rotationCanvas.height * outputSize.value.height) /
              previewSize.value.height,
          );
        }
      } else {
        context.drawImage(rendered, 0, 0);
        if (rotationCanvas) {
          rotationCanvas.width = 0;
          rotationCanvas.height = 0;
        }
      }
      gestures.syncKeyboardCursor();
      fitCanvas();
    } catch {
      error.value = translate("preview_failed");
    } finally {
      if (rendered) {
        rendered.width = 0;
        rendered.height = 0;
      }
    }
  }
  watch(
    [
      bitmap,
      history,
      draft,
      angle,
      tool,
      crop,
      confirmation,
      gestures.keyboardActive,
    ],
    () => {
      nextTick(draw);
    },
    {
      deep: true,
      flush: "post",
    },
  );
  watch(
    bitmap,
    (source) => {
      previewRenderer?.dispose();
      previewRenderer = source ? imageEditor.createPreview(source) : null;
    },
    {
      flush: "sync",
    },
  );
  useResizeObserver(viewportRef, draw);
  function releasePreview() {
    previewRenderer?.dispose();
    previewRenderer = null;
  }
  // Release borrowed preview layers before the session closes its bitmap.
  onBeforeUnmount(releasePreview);
  onScopeDispose(() => {
    releasePreview();
    for (const canvas of [
      canvasRef.value,
      rotationCanvasRef.value,
    ]) {
      if (canvas) {
        canvas.width = 0;
        canvas.height = 0;
      }
    }
  });
  return {
    ...navigation,
    ...gestures,
    rotationCanvasRef,
    rotationStyle,
    fixedFrame,
    displayZoom: computed(() =>
      fixedFrame.value
        ? Math.min(
            size.value.width,
            size.value.height *
              (fixedFrame.value.width / fixedFrame.value.height),
          ) / fixedFrame.value.width
        : navigation.zoom.value,
    ),
    setDisplayZoom: (value: number) => {
      const frame = fixedFrame.value;
      if (frame) {
        const current =
          Math.min(
            size.value.width,
            size.value.height * (frame.width / frame.height),
          ) / frame.width;
        gestures.finishInteraction();
        session.scaleCrop(value / current);
      } else {
        navigation.setZoom(value);
      }
    },
    wheelZoom: (event: WheelEvent) => {
      if (session.lockedRatio && tool.value === "crop") {
        event.preventDefault();
        if (Number.isFinite(event.deltaY) && event.deltaY) {
          gestures.finishInteraction();
          session.scaleCrop(event.deltaY < 0 ? 1.1 : 1 / 1.1);
        }
        return;
      }
      return navigation.wheelZoom(event);
    },
  };
}
