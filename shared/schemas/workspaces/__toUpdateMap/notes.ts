import WorkspaceNotesSettingsSchema from "../settings/notes/_.ts";

/**
 * Update schema of `notes` workspace settings.
 *
 * @description
 * The map holds settings-only schemas: base workspace fields are validated
 * by the shared `toUpdate` schema
 */
const WorkspacesNotesSettingsToUpdateSchema =
  WorkspaceNotesSettingsSchema.partial();
export default WorkspacesNotesSettingsToUpdateSchema;
