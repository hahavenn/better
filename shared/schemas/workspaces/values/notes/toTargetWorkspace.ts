import z from "zod";

import WorkspaceIdSchema from "~~/shared/schemas/workspaces/_id.js";

const NoteToTargetWorkspaceSchema = z.strictObject({
  targetWorkspaceId: WorkspaceIdSchema,
});
export default NoteToTargetWorkspaceSchema;
