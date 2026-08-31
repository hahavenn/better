import z from "zod";

import WorkspaceBaseSchema from "./_";

const WorkspaceToCreateSchema = z.strictObject({
  ...WorkspaceBaseSchema.shape,
  createdAt: WorkspaceBaseSchema.shape.createdAt.nullable(),
  id: z.null("Id of workspace to create must be null"),
  tempId: z.string().optional(),
  updatedAt: WorkspaceBaseSchema.shape.updatedAt.nullable(),
});
export default WorkspaceToCreateSchema;
