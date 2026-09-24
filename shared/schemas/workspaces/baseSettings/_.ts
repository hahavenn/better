import z from "zod";

/**
 * Base workspace settings, shared by all workspace types.
 * Stored in `workspace_base_settings` table
 */
const WorkspaceBaseSettingsSchema = z.strictObject(
  {
    /**
     * Is workspace pinned to the top of the workspaces list
     */
    pinned: z.boolean("Workspace pinned must be boolean"),
  },
  {
    error: "Workspace baseSettings must be an object with pinned boolean",
  },
);
export default WorkspaceBaseSettingsSchema;
