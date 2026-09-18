import { shallowRef } from "vue";

// Module-level state is intentional here: the "add note" mode is shared
// between two sibling components (`controls/notes.vue` and
// `content/notes/index.vue`), which cannot communicate via provide/inject
// (inject only works from a parent down to its descendants). The state is
// pure UI state (whether the new-note placeholder is shown) and is reset
// on workspace change
const isNoteAdding = shallowRef(false);

/**
 * Shared state of the notes content: the "add note" mode
 *
 * @description
 * Toggled by the notes controls button, consumed by the notes content
 * list to show/hide the new-note placeholder
 *
 * @return reactive state of the notes content
 */
export default function useNotesContentState() {
  return {
    /**
     * Whether the new-note placeholder is shown
     */
    isNoteAdding,
  };
}
