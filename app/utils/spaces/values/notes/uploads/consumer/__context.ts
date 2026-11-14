import { useLocalePath } from "#imports";

import useActiveSpaceStore from "~/stores/spaces/active.js";
import useSpacesStore from "~/stores/spaces/index.js";
import useNoteUploadsStore from "~/stores/spaces/values/notes/uploads.js";

import useSafeFetch from "~/composables/useSafeFetch.js";

/**
 * Initialize Notes consumer dependencies within one Pinia setup context.
 *
 * @return App-owned stores, localized navigation and the session-aware request
 */
export default function () {
  return {
    activeSpace: useActiveSpaceStore(),
    localePath: useLocalePath(),
    noteUploads: useNoteUploadsStore(),
    request: useSafeFetch(),
    spaces: useSpacesStore(),
  };
}
