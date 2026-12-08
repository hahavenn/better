import {
  type CSSProperties,
  computed,
  type MaybeRefOrGetter,
  onMounted,
  shallowRef,
  toValue,
  watch,
} from "vue";
import { useEventListener, useMediaQuery } from "#imports";

import type { UiDialogFullscreen } from "~/components/ui/Dialog/types.js";

/**
 * Fit a dialog to the visible viewport and resolve its fullscreen policy.
 *
 * @description
 * Viewport listeners belong to the current open session and are released on
 * close or unmount. The visual viewport includes keyboard size and offsets;
 * ordinary window dimensions are the fallback. Media queries follow the
 * application's existing mobile, tablet and desktop boundaries.
 *
 * @param fullscreen - Consumer-selected responsive fullscreen policy.
 * @param open - Whether this dialog session owns a visible overlay.
 * @return Reactive fullscreen state and inline overlay bounds.
 */
export default function (
  fullscreen: MaybeRefOrGetter<UiDialogFullscreen | undefined>,
  open: MaybeRefOrGetter<boolean>,
) {
  const mobile = useMediaQuery("(width < 48rem)");
  const mobileTablet = useMediaQuery("(width < 80rem)");
  const isFullscreen = computed(() => {
    const mode = toValue(fullscreen);
    return (
      mode === true ||
      (mode === "mobile" && mobile.value) ||
      (mode === "mobile-tablet" && mobileTablet.value)
    );
  });
  const viewportStyle = shallowRef<CSSProperties>({});

  onMounted(() => {
    watch(
      () => toValue(open),
      (active, _, onCleanup) => {
        if (!active) {
          return;
        }
        const viewport = globalThis.visualViewport;
        const update = () => {
          const width = `${viewport?.width ?? globalThis.innerWidth}px`;
          const height = `${viewport?.height ?? globalThis.innerHeight}px`;
          const next: CSSProperties = {
            width,
            height,
            "--dialog-viewport-width": width,
            "--dialog-viewport-height": height,
            left: `${viewport?.offsetLeft ?? 0}px`,
            top: `${viewport?.offsetTop ?? 0}px`,
            right: "auto",
            bottom: "auto",
          };
          if (
            next.width !== viewportStyle.value.width ||
            next.height !== viewportStyle.value.height ||
            next.left !== viewportStyle.value.left ||
            next.top !== viewportStyle.value.top
          ) {
            viewportStyle.value = next;
          }
        };
        update();
        const stopWindow = useEventListener(globalThis, "resize", update);
        const stopViewport = viewport
          ? useEventListener(
              viewport,
              [
                "resize",
                "scroll",
              ],
              update,
            )
          : null;
        onCleanup(() => {
          stopWindow();
          stopViewport?.();
        });
      },
      {
        immediate: true,
      },
    );
  });

  return {
    isFullscreen,
    viewportStyle,
  };
}
