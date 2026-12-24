import z from "zod";

import SpaceBaseSchema from "./_";

/**
 * Base create schema of spaces: common fields only.
 *
 * @description
 * Per-type parts (`type`, `settings`, `values`) are defined in per-type
 * schemas of the `__toCreateMap`
 */
const SpaceToCreateSchema = z.strictObject({
  ...SpaceBaseSchema.omit({
    archivedAt: true,
    type: true,
  }).shape,
  createdAt: SpaceBaseSchema.shape.createdAt.nullable(),
  id: z.null("Id of space to create must be null"),
  tempId: z.string().optional(),
  updatedAt: SpaceBaseSchema.shape.updatedAt.nullable(),
});
export default SpaceToCreateSchema;
