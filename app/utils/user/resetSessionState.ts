import useUserSettingsStore from "~/stores/userSettings/index.js";
import useWorkspacesStore from "~/stores/workspaces/index.js";

/**
 * Reset all client state owned by the current user session.
 *
 * @description Extend this function whenever another session-dependent store is added.
 */
export default function () {
  useUserSettingsStore().reset();
  useWorkspacesStore().reset();
}
