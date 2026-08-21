import z from "zod";

import { WORKSPACE_TYPES } from "~~/shared/constants/workspaces";

import NoteToCreateSchema from "../notes/toCreate.js";
import WorkspaceToCreateSchema from "./toCreate.js";

const __workspaceToCreateSchemaMap = {
  [WORKSPACE_TYPES.NOTES]: z.strictObject({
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
  }),
};
export default __workspaceToCreateSchemaMap;
