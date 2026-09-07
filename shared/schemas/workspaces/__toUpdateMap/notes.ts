import z from "zod";

import WorkspaceNotesSettingsSchema from "../settings/notes/_.ts";
import WorkspaceToUpdateSchema from "../toUpdate.ts";

const WorkspacesNotesToUpdateSchema = z.strictObject({
  ...WorkspaceToUpdateSchema.shape,
  settings: WorkspaceNotesSettingsSchema.partial().optional(),
});
export default WorkspacesNotesToUpdateSchema;
