import z from "zod";

import {
  MAX_WORKSPACE_DESCRIPTION,
  MAX_WORKSPACE_NAME,
} from "~~/shared/constants/workspaces/index.ts";
import { WORKSPACE_TYPES_TUPLE } from "~~/shared/constants/workspaces/types.ts";

import WorkspaceBaseSettingsSchema from "./baseSettings/_.js";

import UserIdSchema from "../users/_id";
import WorkspaceIdSchema from "./_id";

/**
 * `type`, `settings` and `values` properties must be defined in actual
 * schemas for better schema organization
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
   * Base workspace settings, shared by all workspace types.
   * Always present as an object - no key flickering
   */
  baseSettings: WorkspaceBaseSettingsSchema,

  userId: UserIdSchema,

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
