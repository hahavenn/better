import { defineStore } from "pinia";
import { shallowRef } from "vue";

/**
 * Shared session UI state of the Notes workspace type.
 *
 * @description
 * Coordinates modes used by sibling type components rendered in the common
 * workspace controls, options, and content locations. The state contains no
 * server data and is reset when the active workspace changes.
 */
const useNotesUiStore = defineStore("notesUi", () => {
  /**
   * Whether the new-note placeholder is shown.
   */
  const isNoteAdding = shallowRef(false);

  /**
   * Whether note drag handles are shown.
   */
  const isNoteDragging = shallowRef(false);

  /**
   * Reset Notes UI modes when leaving the current workspace context.
   */
  function reset() {
    isNoteAdding.value = false;
    isNoteDragging.value = false;
  }

  return {
    isNoteAdding,
    isNoteDragging,
    reset,
  };
});
export default useNotesUiStore;
