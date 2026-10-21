import useSelectionStore from "~/stores/selection/index.js";
import useUserSettingsStore from "~/stores/userSettings/index.js";
import useWorkspaceCreationStore from "~/stores/workspaces/creation.js";
import useWorkspacesStore from "~/stores/workspaces/index.js";

/**
 * Reset all client state owned by the current user session.
 *
 * @description Extend this function whenever another session-dependent store is added.
 */
export default function () {
  useSelectionStore().reset();
  useUserSettingsStore().reset();
  useWorkspaceCreationStore().reset();
  useWorkspacesStore().reset();
}
