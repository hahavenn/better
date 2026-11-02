import tutorialOffer from "~/utils/spaces/tutorialOffer.js";

import useSelectionStore from "~/stores/selection/index.js";
import useSpaceCreationStore from "~/stores/spaces/creation.js";
import useSpacesStore from "~/stores/spaces/index.js";
import useNotesUiStore from "~/stores/spaces/values/notes/ui.js";
import useUserSettingsStore from "~/stores/userSettings/index.js";

/**
 * Reset all client state owned by the current user session.
 *
 * @description Extend this function whenever another session-dependent store is added.
 */
export default function () {
  tutorialOffer.clear();
  useSelectionStore().reset();
  useUserSettingsStore().reset();
  useSpaceCreationStore().reset();
  useNotesUiStore().reset();
  useSpacesStore().reset();
}
