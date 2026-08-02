import z from "zod";

import { WORKSPACE_TYPES_TUPLE } from "~~/shared/constants/workspaces.js";

const WorkspacesGetQuerySchema = z.object({
  type: z
    .enum(WORKSPACE_TYPES_TUPLE, {
      error: "Invalid workspace type",
    })
    .optional(),
});
export default WorkspacesGetQuerySchema;
