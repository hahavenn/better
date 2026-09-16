import z from "zod";

import {
  MAX_WORKSPACE_DESCRIPTION,
  MAX_WORKSPACE_NAME,
} from "~~/shared/constants/workspaces/index.ts";
import { WORKSPACE_TYPES_TUPLE } from "~~/shared/constants/workspaces/types.ts";

import UserIdSchema from "../users/_id";
import WorkspaceIdSchema from "./_id";

/**
 * `type` and `values` property must be defined in actual schemas for better schema organization
 */
const WorkspaceBaseSchema = z.strictObject({
  id: WorkspaceIdSchema,

  type: z.enum(WORKSPACE_TYPES_TUPLE),
  name: z
    .string("Workspace name must be string")
    .refine((n) => n.length <= MAX_WORKSPACE_NAME, {
      error: `Max workspace name length is ${MAX_WORKSPACE_NAME}`,
    })
    .nullable(),
  description: z
    .string("Workspace description must be string")
    .refine((d) => d.length <= MAX_WORKSPACE_DESCRIPTION, {
      error: `Max workspace description length is ${MAX_WORKSPACE_DESCRIPTION}`,
    })
    .nullable(),

  /**
   * Type-specific workspace settings.
   *
   * @description
   * The key is always present: `null` for workspace types without settings,
   * an object of the type's settings otherwise. Workspace types with settings
   * override this property in their per-type schemas
   */
  settings: z.null(),

  userId: UserIdSchema,
  afterId: z
    .uuid({
      error: "Workspace's afterId must be uuid v4 string or null",
      version: "v4",
    })
    .nullable(),

  createdAt: z.iso.datetime({
    precision: 3,
    error: "Workspace's createdAt property must be ISO date string",
  }),
  updatedAt: z.iso.datetime({
    precision: 3,
    error: "Workspace's updatedAt property must be ISO date string",
  }),
});
export default WorkspaceBaseSchema;
