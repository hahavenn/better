import { useEventListener } from "#imports";

import useContextModeStore from "~/stores/contextMode.js";

/**
 * Reserve Escape for the uppermost interaction before document shortcuts run.
 *
 * @description
 * Called once by the application component. Capture observes overlays before
 * their own handlers remove them. Overlay and editable-field handlers retain
 * the key; otherwise the active context consumes it before fullscreen. Native
 * drag cancellation keeps its browser default. VueUse releases the listener
 * with the component scope.
 */
export default function () {
  const store = useContextModeStore();
  let escapeOwned = false;

  useEventListener("keyup", (event: KeyboardEvent) => {
    if (event.key === "Escape") {
      escapeOwned = false;
    }
  });
  useEventListener("blur", () => {
    escapeOwned = false;
  });

  useEventListener(
    "keydown",
    (event: KeyboardEvent) => {
      if (
        event.key !== "Escape" ||
        event.defaultPrevented ||
        event.isComposing ||
        event.ctrlKey ||
        event.altKey ||
        event.metaKey ||
        event.shiftKey
      ) {
        return;
      }

      if (event.repeat && escapeOwned) {
        event.preventDefault();
        event.stopImmediatePropagation();
        return;
      }
      escapeOwned = false;

      if (
        document.querySelector(
          '[role="dialog"], [role="alertdialog"], [data-context-overlay], [role="combobox"][aria-expanded="true"]',
        ) !== null
      ) {
        // UiDialog handles Escape on document after nested controls have
        // had a chance to consume it. Do not preempt that handler here.
        escapeOwned = true;
        if (
          !(
            event.target instanceof Element &&
            event.target.closest('[role="dialog"], [role="alertdialog"]')
          )
        ) {
          event.preventDefault();
        }
        return;
      }

      if (
        event.target instanceof HTMLElement &&
        (event.target.isContentEditable ||
          event.target.closest("input, textarea, select") !== null)
      ) {
        escapeOwned = true;
        return;
      }

      if (store.activeOwner !== null) {
        escapeOwned = true;
        if (!event.repeat) {
          store.escape();
        }
        event.stopImmediatePropagation();
      }
    },
    {
      capture: true,
    },
  );
}
