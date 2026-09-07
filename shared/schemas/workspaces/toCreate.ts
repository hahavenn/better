import z from "zod";

import WorkspaceBaseSchema from "./_";

/**
 * Base create schema of workspaces: common fields only.
 *
 * @description
 * Per-type parts (`type`, `settings`, `values`) are defined in per-type
 * schemas of the `__toCreateMap`
 */
const WorkspaceToCreateSchema = z.strictObject({
  ...WorkspaceBaseSchema.omit({
    settings: true,
    type: true,
  }).shape,
  createdAt: WorkspaceBaseSchema.shape.createdAt.nullable(),
  id: z.null("Id of workspace to create must be null"),
  tempId: z.string().optional(),
  updatedAt: WorkspaceBaseSchema.shape.updatedAt.nullable(),
});
export default WorkspaceToCreateSchema;
