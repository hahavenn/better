import { defineStore } from "pinia";
import { shallowRef } from "vue";

/**
 * Notes-owned navigation state shared by upload adapters and rendered notes.
 *
 * @description
 * A destination request survives switching spaces until its note is mounted.
 * This session-owned state is separate from temporary space UI modes.
 */
const useNoteUploadsStore = defineStore("noteUploads", () => {
  /**
   * Note to reveal after opening an upload destination from the global panel.
   */
  const destinationNoteId = shallowRef<string | null>(null);

  /**
   * Discard any pending destination request when the session ends.
   */
  function reset() {
    destinationNoteId.value = null;
  }

  return {
    destinationNoteId,
    reset,
  };
});

export default useNoteUploadsStore;
