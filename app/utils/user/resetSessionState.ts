import tutorialOffer from "~/utils/spaces/tutorialOffer.js";

import useContextModeStore from "~/stores/contextMode.js";
import usePreviewsStore from "~/stores/previews/index.js";
import useProfileAvatarStore from "~/stores/profile/avatar.js";
import useProfileDraftStore from "~/stores/profile/draft.js";
import useSelectionStore from "~/stores/selection/index.js";
import useSpaceCreationStore from "~/stores/spaces/creation.js";
import useSpacesStore from "~/stores/spaces/index.js";
import useRecordingsStore from "~/stores/spaces/values/notes/recordings/index.js";
import useNotesUiStore from "~/stores/spaces/values/notes/ui.js";
import useNoteUploadsStore from "~/stores/spaces/values/notes/uploads.js";
import usePasswordsUiStore from "~/stores/spaces/values/passwords/ui.js";
import useUploadsStore from "~/stores/uploads/index.js";
import useUserSettingsStore from "~/stores/userSettings/index.js";

/**
 * Reset all client state owned by the current user session.
 *
 * @description
 * Extend this function whenever another session-dependent store is added.
 */
export default function () {
  usePasswordsUiStore().reset();
  useContextModeStore().reset();
  useProfileDraftStore().reset();
  useProfileAvatarStore().reset();
  useRecordingsStore().reset();
  useUploadsStore().reset();
  useNoteUploadsStore().reset();
  usePreviewsStore().reset();
  tutorialOffer.clear();
  useSelectionStore().reset();
  useUserSettingsStore().reset();
  useSpaceCreationStore().reset();
  useNotesUiStore().reset();
  useSpacesStore().reset();
}
