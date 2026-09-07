import z from "zod";

import { WORKSPACE_TYPES } from "~~/shared/constants/workspaces/types.ts";

import NotesSettingsSchema from "../settings/notes/_.ts";
import WorkspaceToCreateSchema from "../toCreate.ts";
import NoteToCreateSchema from "../values/notes/toCreate.ts";

const WorkspacesNotesToCreateSchema = z
  .strictObject({
    ...WorkspaceToCreateSchema.shape,
    type: z.literal(WORKSPACE_TYPES.NOTES, {
      error: "Invalid workspace type",
    }),
    settings: NotesSettingsSchema,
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
        n.values.some((v) => v.canBeComplete === false && v.complete === true),
      ),
    {
      error:
        "Note value 'complete' can't be true when 'canBeComplete' is false",
    },
  );
export default WorkspacesNotesToCreateSchema;
