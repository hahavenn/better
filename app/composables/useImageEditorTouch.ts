import { onScopeDispose } from "vue";

import type useImageEditorNavigation from "~/composables/useImageEditorNavigation.js";
import type useImageEditorSession from "~/composables/useImageEditorSession.js";

type Contact = Pick<PointerEvent, "clientX" | "clientY">;
type TouchOptions = {
  hasPointerCapture: () => boolean;
  finishInteraction: () => boolean;
  startGesture: (contact: Contact) => boolean;
  moveGesture: (contact: Contact) => void;
  endGesture: (contact: Contact) => void;
  clearEraserCursor: () => void;
  eraserTouch: (contact: Contact) => void;
};
const TOUCH_DRAW_THRESHOLD = 4;

/**
 * Distinguish single-finger tool input from two-finger photo navigation.
 *
 * @description
 * A pending first contact cannot paint a dot when a second finger arrives.
 * Finished or disposed sequences invalidate asynchronous pinch positioning.
 *
 * @param session - Input availability, selected tool and session lifetime.
 * @param navigation - Photo geometry and anchored navigation operations.
 * @param options - Shared logical gesture handlers and pointer ownership.
 * @return Native touch handlers and the physical completion boundary.
 */
export default function (
  session: Pick<
    ReturnType<typeof useImageEditorSession>,
    | "bitmap"
    | "loading"
    | "busy"
    | "tool"
    | "signal"
    | "action"
    | "lockedRatio"
    | "scaleCrop"
    | "moveCrop"
    | "size"
  >,
  navigation: ReturnType<typeof useImageEditorNavigation>,
  options: TouchOptions,
) {
  const { bitmap, loading, busy, tool, signal, action } = session;
  const {
    canvasRef,
    viewportRef,
    zoom,
    settleCanvasLayout,
    alignCanvasAnchor,
  } = navigation;
  let touchMode: "idle" | "pending" | "drawing" | "navigation" = "idle";

  let touchOrigin: Touch | null = null;

  let pinch: ReturnType<typeof createPinch> = null;

  let touchZoomChanged = false;

  let touchBlocked = false;

  /**
   * Keep only contacts that started inside this editor's workspace.
   *
   * @param event - Native touch event with all active document contacts.
   * @return Contacts owned by this viewport, including captured touch targets.
   */
  function workspaceTouches(event: TouchEvent): Touch[] {
    const viewport = viewportRef.value;
    return Array.from(event.touches).filter(
      (touch) =>
        touch.target instanceof Node && viewport?.contains(touch.target),
    );
  }

  /**
   * Anchor a two-finger gesture to the image point between its contacts.
   *
   * @param touches - Active contacts owned by the workspace.
   * @return Initial scale geometry, or null before two distinct contacts exist.
   */
  function createPinch(touches: readonly Touch[]) {
    const [first, second] = touches;
    const rect = canvasRef.value?.getBoundingClientRect();
    if (!(first && second && rect?.width && rect.height)) {
      return null;
    }
    const distance = Math.hypot(
      first.clientX - second.clientX,
      first.clientY - second.clientY,
    );
    if (distance < 1) {
      return null;
    }
    return {
      firstId: first.identifier,
      secondId: second.identifier,
      distance,
      midpointX: (first.clientX + second.clientX) / 2,
      midpointY: (first.clientY + second.clientY) / 2,
      zoom: zoom.value,
      anchorX: Math.min(
        1,
        Math.max(
          0,
          ((first.clientX + second.clientX) / 2 - rect.left) / rect.width,
        ),
      ),
      anchorY: Math.min(
        1,
        Math.max(
          0,
          ((first.clientY + second.clientY) / 2 - rect.top) / rect.height,
        ),
      ),
    };
  }

  /**
   * Finish a visual zoom segment without adding an image-history operation.
   *
   * @param log - Whether an accepted gesture should report its semantic action.
   */
  function stopPinch(log = true) {
    pinch = null;
    if (touchZoomChanged && log) {
      action(
        session.lockedRatio && tool.value === "crop" ? "crop.scale" : "zoom",
      );
    }
    touchZoomChanged = false;
  }

  /**
   * Release all instance-owned touch state on end, cancellation or unmount.
   *
   * @param log - False when disposing the editor rather than accepting an action.
   */
  function resetTouch(log = true) {
    stopPinch(log);
    touchOrigin = null;
    touchMode = "idle";
    touchBlocked = false;
  }

  /**
   * Start navigation with two contacts or defer a possible one-finger stroke.
   *
   * @description
   * Deferring the first touch avoids painting a dot while the second finger is
   * being placed. A stroke that has already moved is accepted before zooming.
   *
   * @param event - Touch start inside the workspace.
   */
  function touchStart(event: TouchEvent) {
    if (
      !bitmap.value ||
      loading.value ||
      busy.value ||
      options.hasPointerCapture() ||
      touchBlocked
    ) {
      return;
    }
    const touches = workspaceTouches(event);
    if (touches.length >= 2) {
      if (!pinch) {
        if (!options.finishInteraction()) {
          touchMode = "navigation";
          return;
        }
        touchMode = "navigation";
        touchBlocked = false;
        pinch = createPinch(touches);
      }
      options.clearEraserCursor();
      return;
    }
    if (
      touchMode === "idle" &&
      (event.target === canvasRef.value || tool.value === "pan")
    ) {
      touchOrigin = touches[0] ?? null;
      touchMode = touchOrigin ? "pending" : "idle";
    }
  }

  let pinchUpdate = 0;

  /**
   * Scale and translate the photo beneath the moving midpoint of two fingers.
   *
   * @description
   * Only CSS layout changes. Superseded or ended gestures cannot scroll a later
   * session after Vue has applied the new stage dimensions.
   *
   * @param touches - Current contacts owned by this workspace.
   */
  async function movePinch(touches: readonly Touch[]) {
    const gesture = pinch;
    if (!gesture) {
      pinch = createPinch(touches);
      return;
    }
    const first = touches.find((touch) => touch.identifier === gesture.firstId);
    const second = touches.find(
      (touch) => touch.identifier === gesture.secondId,
    );
    if (!(first && second)) {
      pinch = createPinch(touches);
      return;
    }
    const distance = Math.hypot(
      first.clientX - second.clientX,
      first.clientY - second.clientY,
    );
    if (session.lockedRatio && tool.value === "crop") {
      const rect = canvasRef.value?.getBoundingClientRect();
      const x = (first.clientX + second.clientX) / 2;
      const y = (first.clientY + second.clientY) / 2;
      if (distance > 0 && rect?.width && rect.height) {
        session.scaleCrop(distance / gesture.distance, false);
        session.moveCrop(
          (-(x - gesture.midpointX) * session.size.value.width) / rect.width,
          (-(y - gesture.midpointY) * session.size.value.height) / rect.height,
        );
        gesture.distance = distance;
        gesture.midpointX = x;
        gesture.midpointY = y;
        touchZoomChanged = true;
      }
      return;
    }
    const next = Math.min(
      8,
      Math.max(1, (gesture.zoom * distance) / gesture.distance),
    );
    if (next !== zoom.value) {
      touchZoomChanged = true;
      zoom.value = next;
    }
    const revision = ++pinchUpdate;
    const isCurrent = () =>
      !signal.aborted &&
      pinch === gesture &&
      revision === pinchUpdate &&
      zoom.value === next;
    if (!(await settleCanvasLayout(isCurrent, 3))) {
      return;
    }
    alignCanvasAnchor(
      {
        x: gesture.anchorX,
        y: gesture.anchorY,
      },
      {
        x: (first.clientX + second.clientX) / 2,
        y: (first.clientY + second.clientY) / 2,
      },
    );
  }

  /**
   * Route native touch movement to navigation or the selected single-finger tool.
   *
   * @param event - Touch movement inside the current sequence.
   */
  function touchMove(event: TouchEvent) {
    const touches = workspaceTouches(event);
    if (touchMode === "navigation") {
      if (touches.length >= 2 && !touchBlocked) {
        movePinch(touches);
      }
      return;
    }
    const touch = touches.find(
      (contact) => contact.identifier === touchOrigin?.identifier,
    );
    if (!(touch && touchOrigin)) {
      return;
    }
    if (touchMode === "pending") {
      if (
        Math.hypot(
          touch.clientX - touchOrigin.clientX,
          touch.clientY - touchOrigin.clientY,
        ) < TOUCH_DRAW_THRESHOLD
      ) {
        return;
      }
      if (!options.startGesture(touchOrigin)) {
        touchMode = "navigation";
        touchOrigin = null;
        touchBlocked = true;
        return;
      }
      touchMode = "drawing";
    }
    if (touchMode === "drawing") {
      if (tool.value === "eraser") {
        options.eraserTouch(touch);
      }
      options.moveGesture(touch);
    }
  }

  /**
   * End a touch sequence without turning a remaining pinch finger into a stroke.
   *
   * @param event - Released contacts and the contacts still touching the screen.
   */
  function touchEnd(event: TouchEvent) {
    const touches = workspaceTouches(event);
    if (touchMode === "navigation") {
      if (touches.length === 0) {
        resetTouch();
      } else if (touches.length < 2) {
        pinch = null;
      } else if (
        !(
          pinch &&
          touches.some((touch) => touch.identifier === pinch?.firstId) &&
          touches.some((touch) => touch.identifier === pinch?.secondId)
        )
      ) {
        pinch = createPinch(touches);
      }
      return;
    }
    if (touches.length === 0 && touchOrigin) {
      const last =
        Array.from(event.changedTouches).find(
          (touch) => touch.identifier === touchOrigin?.identifier,
        ) ?? touchOrigin;
      if (touchMode === "pending" && options.startGesture(touchOrigin)) {
        options.endGesture(last);
      } else if (touchMode === "drawing") {
        options.endGesture(last);
      }
      resetTouch();
      options.clearEraserCursor();
    }
  }
  function finishInteraction() {
    if (touchMode !== "idle") {
      stopPinch();
      touchOrigin = null;
      touchMode = "navigation";
      touchBlocked = true;
    }
  }
  onScopeDispose(() => resetTouch(false));
  return {
    touchStart,
    touchMove,
    touchEnd,
    finishInteraction,
    isIdle: () => touchMode === "idle",
    reset: resetTouch,
  };
}
