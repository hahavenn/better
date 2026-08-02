import z from "zod";

import WorkspaceBaseSchema from "./_";

const WorkspaceToCreateSchema = WorkspaceBaseSchema.extend({
  id: z.null("Id of workspace to create must be null"),
  tempId: z.string().optional(),
});
export default WorkspaceToCreateSchema;
