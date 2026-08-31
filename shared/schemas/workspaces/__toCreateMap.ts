import z from "zod";

import { WORKSPACE_TYPES } from "~~/shared/constants/workspaces";

import NoteToCreateSchema from "../notes/toCreate.js";
import WorkspaceToCreateSchema from "./toCreate.js";

const __workspaceToCreateSchemaMap = {
  [WORKSPACE_TYPES.NOTES]: z
    .strictObject({
      ...WorkspaceToCreateSchema.shape,
      type: z.literal(WORKSPACE_TYPES.NOTES, {
        error: "Invalid workspace type",
      }),
      values: z.array(
        z.strictObject({
          ...NoteToCreateSchema.shape,
          workspaceId: z.null(
            "Note's workspaceId must be null when creating note inside workspace",
          ),
        }),
        {
          error: "Note workspace's values must be notes to create",
        },
      ),
    })
    .refine(
      (data) =>
        !data.values.some((n) =>
          n.values.some(
            (v) => v.canBeComplete === false && v.complete === true,
          ),
        ),
      {
        error:
          "Note value 'complete' can't be true when 'canBeComplete' is false",
      },
    ),
};
export default __workspaceToCreateSchemaMap;
