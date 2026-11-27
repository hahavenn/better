import { defineStore } from "pinia";
import { computed, shallowRef } from "vue";

import useContextMode from "~/composables/useContextMode.js";

type NotesExpansionRequest = {
  expanded: boolean;
  sequence: number;
};

/**
 * Shared session UI state of the Notes space type.
 *
 * @description
 * Coordinates modes used by sibling type components rendered in the common
 * space controls, options, and content locations. The state contains no
 * server data and is reset when the active space changes.
 */
const useNotesUiStore = defineStore("notesUi", () => {
  /**
   * Whether the confirmation for deleting every note is shown.
   */
  const isDeleteAllDialogOpen = shallowRef(false);

  /**
   * Whether the new-note placeholder is shown.
   */
  const isNoteAdding = shallowRef(false);

  /**
   * Insertion point selected by the control that opened the form.
   */
  const noteAddingPosition = shallowRef<"start" | "end">("start");

  /**
   * Keep the form and its insertion point stable until creation finishes.
   */
  const isNoteCreating = shallowRef(false);

  /**
   * Whether a reorder is being persisted and owns drag mode.
   */
  const isNoteReordering = shallowRef(false);
  /**
   * Whether Escape must cancel the current gesture rather than drag mode.
   */
  const isNativeDragging = shallowRef(false);
  const dragCancelRequest = shallowRef(0);
  const dragMode = useContextMode({
    canClose: () => !isNoteReordering.value,
    onClose: () => {
      isNativeDragging.value = false;
    },
    onEscape: () => {
      if (!isNativeDragging.value) {
        return false;
      }
      globalThis.betterActionLogger?.add("note.reorder.cancel");
      dragCancelRequest.value += 1;
      return true;
    },
  });
  /**
   * Whether note drag handles and their contextual panel are shown.
   */
  const isNoteDragging = computed({
    get: () => dragMode.isActive.value,
    set: (enabled: boolean) => {
      if (enabled) {
        dragMode.activate();
      } else {
        dragMode.close();
      }
    },
  });

  /**
   * End drag mode through its guarded user interaction path.
   *
   * @return Whether the active mode was closed
   */
  function stopDragging(): boolean {
    return dragMode.close();
  }

  /**
   * Latest request to synchronize every note's expanded state.
   *
   * @description
   * The sequence changes for every request so repeating the same bulk action
   * still notifies note cards after one of them was toggled individually.
   */
  const expansionRequest = shallowRef<NotesExpansionRequest | null>(null);
  let expansionSequence = 0;

  /**
   * Request the same expanded state for every rendered note.
   *
   * @param expanded - Whether all notes should be expanded
   */
  function setAllExpanded(expanded: boolean) {
    expansionSequence += 1;
    expansionRequest.value = {
      expanded,
      sequence: expansionSequence,
    };
  }

  /**
   * Reset Notes UI modes when leaving the current space context.
   */
  function reset() {
    expansionRequest.value = null;
    expansionSequence = 0;
    isDeleteAllDialogOpen.value = false;
    isNoteAdding.value = false;
    noteAddingPosition.value = "start";
    isNoteCreating.value = false;
    dragMode.reset();
    isNoteReordering.value = false;
    isNativeDragging.value = false;
    dragCancelRequest.value = 0;
  }

  return {
    dragCancelRequest,
    expansionRequest,
    isDeleteAllDialogOpen,
    isNativeDragging,
    isNoteAdding,
    isNoteCreating,
    isNoteDragging,
    isNoteReordering,
    noteAddingPosition,
    reset,
    setAllExpanded,
    stopDragging,
  };
});
export default useNotesUiStore;
