import type { Ref } from "vue";
import { computed, nextTick, shallowRef, watch } from "vue";

import type {
  ImageEditorPoint,
  ImageEditorRect,
  ImageEditorSize,
} from "~/types/media/imageEditor.js";

type NavigationOptions = {
  size: Readonly<Ref<ImageEditorSize>>;
  frame?: Readonly<Ref<ImageEditorRect | null>>;
  signal: AbortSignal;
  action: (name: string) => void;
  finishInteraction: () => boolean;
};

/**
 * Fit and navigate the photo without modifying its native pixels.
 *
 * @description
 * The editor session owns these refs even when its workspace DOM is temporarily
 * absent. Abort and revision checks reject late wheel/pinch layout completions.
 *
 * @param options - Image geometry, session lifetime and interaction boundary.
 * @return DOM refs, visual geometry and anchored navigation operations.
 */
export default function (options: NavigationOptions) {
  const { size } = options;
  const canvasRef = shallowRef<HTMLCanvasElement | null>(null);
  const viewportRef = shallowRef<HTMLElement | null>(null);
  const zoom = shallowRef(1);

  const canvasOffset = shallowRef<ImageEditorPoint>({
    x: 0,
    y: 0,
  });

  const canvasStyle = shallowRef({
    width: "1px",
    height: "1px",
  });

  const canvasScale = computed(() =>
    Math.max(
      Number.EPSILON,
      Number.parseFloat(canvasStyle.value.width) / size.value.width,
    ),
  );
  const navigationRevision = shallowRef(0);
  function setZoom(value: number) {
    if (!options.finishInteraction()) {
      return;
    }
    const next = Math.min(8, Math.max(1, value));
    if (next === zoom.value) {
      if (
        next === 1 &&
        (canvasOffset.value.x ||
          canvasOffset.value.y ||
          viewportRef.value?.scrollLeft ||
          viewportRef.value?.scrollTop)
      ) {
        canvasOffset.value = {
          x: 0,
          y: 0,
        };
        if (viewportRef.value) {
          viewportRef.value.scrollLeft = 0;
          viewportRef.value.scrollTop = 0;
        }
        options.action("zoom");
      }
      return;
    }
    canvasOffset.value = {
      x: 0,
      y: 0,
    };
    zoom.value = next;
    if (zoom.value === 1 && viewportRef.value) {
      viewportRef.value.scrollLeft = 0;
      viewportRef.value.scrollTop = 0;
    }
    options.action("zoom");
  }

  /**
   * Keep the image point under the cursor fixed while wheel zoom changes layout.
   *
   * @description
   * Scrollbar changes may alter the fitted size. Settle those CSS updates before
   * restoring the anchor; newer interactions and disposal invalidate this work.
   *
   * @param event - Vertical wheel input over the image.
   */
  async function wheelZoom(event: WheelEvent) {
    if (!Number.isFinite(event.deltaY) || event.deltaY === 0) {
      return;
    }
    event.preventDefault();
    const next = Math.min(
      8,
      Math.max(1, zoom.value * (event.deltaY < 0 ? 1.1 : 1 / 1.1)),
    );
    if (next === zoom.value) {
      options.finishInteraction();
      return;
    }
    const canvas = canvasRef.value;
    const rect = canvas?.getBoundingClientRect();
    if (!(canvas && rect?.width && rect.height)) {
      return;
    }
    const anchor = {
      x: Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width)),
      y: Math.min(1, Math.max(0, (event.clientY - rect.top) / rect.height)),
    };
    setZoom(next);
    if (next === 1) {
      return;
    }
    const revision = navigationRevision.value;
    const isCurrent = () =>
      !options.signal.aborted &&
      revision === navigationRevision.value &&
      zoom.value === next &&
      canvasRef.value === canvas;
    if (await settleCanvasLayout(isCurrent, 3)) {
      alignCanvasAnchor(anchor, {
        x: event.clientX,
        y: event.clientY,
      });
    }
  }

  /**
   * Settle dependent scrollbar and fitted-size updates before restoring an anchor.
   *
   * @param isCurrent - Whether the initiating interaction still owns navigation.
   * @param attempts - Remaining CSS fitting passes, bounded by the caller.
   * @return Whether this navigation is still current after the final update.
   */
  async function settleCanvasLayout(
    isCurrent: () => boolean,
    attempts: number,
  ): Promise<boolean> {
    await nextTick();
    if (!isCurrent()) {
      return false;
    }
    const previous = canvasStyle.value;
    fitCanvas();
    if (
      attempts > 1 &&
      (previous.width !== canvasStyle.value.width ||
        previous.height !== canvasStyle.value.height)
    ) {
      return settleCanvasLayout(isCurrent, attempts - 1);
    }
    await nextTick();
    return isCurrent();
  }

  /**
   * Position an image anchor using scroll or free space around a fitted canvas.
   *
   * @param anchor - Image point normalized to zero through one on each axis.
   * @param client - Viewport position that should contain the image point.
   */
  function alignCanvasAnchor(
    anchor: ImageEditorPoint,
    client: ImageEditorPoint,
  ) {
    const viewport = viewportRef.value;
    const rect = canvasRef.value?.getBoundingClientRect();
    if (!(viewport && rect)) {
      return;
    }
    if (zoom.value === 1) {
      canvasOffset.value = {
        x: 0,
        y: 0,
      };
      viewport.scrollLeft = 0;
      viewport.scrollTop = 0;
      return;
    }
    const bounds = viewport.getBoundingClientRect();
    const style = getComputedStyle(viewport);
    const left = Number.parseFloat(style.paddingLeft);
    const top = Number.parseFloat(style.paddingTop);
    const horizontalSpace =
      viewport.clientWidth -
      left -
      Number.parseFloat(style.paddingRight) -
      rect.width;
    const verticalSpace =
      viewport.clientHeight -
      top -
      Number.parseFloat(style.paddingBottom) -
      rect.height;
    const offset = {
      x: 0,
      y: 0,
    };
    if (horizontalSpace >= 0) {
      const start = bounds.left + viewport.clientLeft + left;
      offset.x =
        Math.min(
          start + horizontalSpace,
          Math.max(start, client.x - anchor.x * rect.width),
        ) -
        (rect.left - canvasOffset.value.x + viewport.scrollLeft);
      viewport.scrollLeft = 0;
    } else {
      viewport.scrollLeft +=
        rect.left - canvasOffset.value.x + anchor.x * rect.width - client.x;
    }
    if (verticalSpace >= 0) {
      const start = bounds.top + viewport.clientTop + top;
      offset.y =
        Math.min(
          start + verticalSpace,
          Math.max(start, client.y - anchor.y * rect.height),
        ) -
        (rect.top - canvasOffset.value.y + viewport.scrollTop);
      viewport.scrollTop = 0;
    } else {
      viewport.scrollTop +=
        rect.top - canvasOffset.value.y + anchor.y * rect.height - client.y;
    }
    if (
      offset.x !== canvasOffset.value.x ||
      offset.y !== canvasOffset.value.y
    ) {
      canvasOffset.value = offset;
    }
  }

  /**
   * Fit the CSS workspace without allocating or repainting raster layers.
   *
   * @description Zoom changes only visual geometry and never export dimensions.
   */
  function fitCanvas() {
    const viewport = viewportRef.value;
    const viewportStyle = viewport ? getComputedStyle(viewport) : null;
    const horizontalPadding = viewportStyle
      ? Number.parseFloat(viewportStyle.paddingLeft) +
        Number.parseFloat(viewportStyle.paddingRight)
      : 0;
    const verticalPadding = viewportStyle
      ? Number.parseFloat(viewportStyle.paddingTop) +
        Number.parseFloat(viewportStyle.paddingBottom)
      : 0;
    // Client dimensions round to integers and can exceed the actual CSS size.
    const available = Math.max(
      1,
      Math.min(
        viewport?.clientWidth ?? 600,
        Number.parseFloat(viewportStyle?.width ?? "600"),
      ) - horizontalPadding,
    );
    const availableHeight = Math.max(
      1,
      Math.min(
        viewport?.clientHeight ?? 400,
        Number.parseFloat(viewportStyle?.height ?? "400"),
      ) - verticalPadding,
    );
    const frame = options.frame?.value;
    if (frame) {
      const aspect = frame.width / frame.height;
      const frameWidth = Math.min(
        available,
        availableHeight * aspect,
        size.value.width,
        size.value.height * aspect,
      );
      const scale = frameWidth / frame.width;
      canvasStyle.value = {
        width: `${size.value.width * scale}px`,
        height: `${size.value.height * scale}px`,
      };
      canvasOffset.value = {
        x: available / 2 - (frame.x + frame.width / 2) * scale,
        y: availableHeight / 2 - (frame.y + frame.height / 2) * scale,
      };
      if (viewport) {
        viewport.scrollLeft = 0;
        viewport.scrollTop = 0;
      }
      return;
    }
    const width =
      Math.min(
        size.value.width,
        available,
        (availableHeight * size.value.width) / size.value.height,
      ) * zoom.value;
    const height = (width * size.value.height) / size.value.width;
    const maxOffsetX = Math.max(0, (available - width) / 2);
    const maxOffsetY = Math.max(0, (availableHeight - height) / 2);
    const offset = {
      x: Math.min(maxOffsetX, Math.max(-maxOffsetX, canvasOffset.value.x)),
      y: Math.min(maxOffsetY, Math.max(-maxOffsetY, canvasOffset.value.y)),
    };
    if (
      offset.x !== canvasOffset.value.x ||
      offset.y !== canvasOffset.value.y
    ) {
      canvasOffset.value = offset;
    }
    canvasStyle.value = {
      width: `${width}px`,
      height: `${height}px`,
    };
  }

  if (options.frame) {
    watch(options.frame, fitCanvas, {
      deep: true,
      flush: "post",
    });
  }
  watch(zoom, fitCanvas, {
    flush: "sync",
  });
  return {
    canvasRef,
    viewportRef,
    zoom,
    canvasOffset,
    canvasStyle,
    canvasScale,
    navigationRevision,
    setZoom,
    wheelZoom,
    settleCanvasLayout,
    alignCanvasAnchor,
    fitCanvas,
  };
}
