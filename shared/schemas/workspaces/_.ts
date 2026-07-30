import z from "zod";

import WorkspaceIdSchema from "./_id";
import UserIdSchema from "../users/_id";

import { MAX_WORKSPACE_DESCRIPTION, MAX_WORKSPACE_NAME, WORKSPACE_TYPES_TUPLE } from "~~/shared/constants/workspaces";

/**
 * `type` and `values` property must be defined in actual schemas for better schema organization
 */
const WorkspaceBaseSchema = z.object({
  id: WorkspaceIdSchema,
  userId: UserIdSchema,
  afterId: z
    .uuid({
      version: "v4",
      error: "Workspace's afterId must be uuid v4 string or null",
    })
    .nullable(),

  type: z.enum(WORKSPACE_TYPES_TUPLE),

  name: z
    .string("Workspace name must be string")
    .max(MAX_WORKSPACE_NAME)
    .refine((n) => n.length <= MAX_WORKSPACE_NAME, {
      error: `Max workspace name length is ${MAX_WORKSPACE_NAME}`,
    })
    .nullable(),
  description: z
    .string("Workspace description must be string")
    .max(MAX_WORKSPACE_DESCRIPTION)
    .refine((d) => d.length <= MAX_WORKSPACE_DESCRIPTION, {
      error: `Max workspace description length is ${MAX_WORKSPACE_DESCRIPTION}`,
    })
    .nullable(),

  progressBar: z.boolean("Workspace progressBar must be boolean"),

  createdAt: z.iso.datetime("Workspace's createdAt property must be ISO date string"),
  updatedAt: z.iso.datetime("Workspace's updatedAt property must be ISO date string")
})
export default WorkspaceBaseSchema