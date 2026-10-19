import z from "zod";

import WorkspaceIdSchema from "~~/shared/schemas/workspaces/_id.js";

const NoteToCopySchema = z.strictObject({
  targetWorkspaceId: WorkspaceIdSchema,
});
export default NoteToCopySchema;
