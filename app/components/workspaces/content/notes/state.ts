import { shallowRef } from "vue";

// Module-level state is intentional here: the "add note" and "drag" modes
// are shared between sibling components (`controls/notes/index.vue`,
// `more/notes/index.vue` and `content/notes/index.vue`), which cannot
// communicate via provide/inject (inject only works from a parent down to
// its descendants). The state is pure UI state and is reset on workspace
// change

// Whether the new-note placeholder is shown
const isNoteAdding = shallowRef(false);

// Whether the notes' drag handles are shown (drag mode enabled)
const isNoteDragging = shallowRef(false);

/**
 * Shared state of the notes content: the "add note" and "drag" modes
 *
 * @description
 * The "add note" mode is toggled by the notes controls button and consumed
 * by the notes content list to show/hide the new-note placeholder.
 *
 * The "drag" mode is toggled by the notes "more" options and consumed by
 * the note cards to show/hide their drag handles
 *
 * @return reactive state of the notes content
 */
export default function useNotesContentState() {
  return {
    /**
     * Whether the new-note placeholder is shown
     */
    isNoteAdding,
    /**
     * Whether the notes' drag handles are shown (drag mode enabled)
     */
    isNoteDragging,
  };
}
