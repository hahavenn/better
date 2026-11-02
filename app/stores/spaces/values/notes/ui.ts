import { defineStore } from "pinia";
import { shallowRef } from "vue";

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
   * Whether note drag handles are shown.
   */
  const isNoteDragging = shallowRef(false);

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
    isNoteDragging.value = false;
  }

  return {
    expansionRequest,
    isDeleteAllDialogOpen,
    isNoteAdding,
    isNoteDragging,
    reset,
    setAllExpanded,
  };
});
export default useNotesUiStore;
