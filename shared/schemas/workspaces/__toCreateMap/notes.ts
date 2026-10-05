import z from "zod";

import { WORKSPACE_TYPES } from "~~/shared/constants/workspaces/types.ts";

import NotesSettingsSchema from "../settings/notes/_.ts";
import NoteToCreateSchema from "../values/notes/toCreate.ts";

/**
 * Per-type create parts of `notes` workspaces.
 *
 * @description
 * The map holds per-type parts only (`type`, `settings`, `values`): base
 * workspace fields are validated by the shared `toCreate` schema
 */
const WorkspacesNotesToCreateSchema = z
  .strictObject({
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
      !data.values.some(
        (n) =>
          n.canBeComplete === false &&
          n.values.some((v) => v.complete === true),
      ),
    {
      error:
        "Note value 'complete' can't be true when note's 'canBeComplete' is false",
    },
  );
export default WorkspacesNotesToCreateSchema;
