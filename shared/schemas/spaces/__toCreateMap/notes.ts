import z from "zod";

import { SPACE_TYPES } from "~~/shared/constants/spaces/types.ts";

import NotesSettingsSchema from "../settings/notes/_.ts";
import NoteToCreateSchema from "../values/notes/toCreate.ts";

/**
 * Per-type create parts of `notes` spaces.
 *
 * @description
 * The map holds per-type parts only (`type`, `settings`, `values`): base
 * space fields are validated by the shared `toCreate` schema
 */
const SpacesNotesToCreateSchema = z
  .strictObject({
    type: z.literal(SPACE_TYPES.NOTES, {
      error: "Invalid space type",
    }),
    settings: NotesSettingsSchema,
    values: z.array(
      z.strictObject({
        ...NoteToCreateSchema.shape,
        spaceId: z.null(
          "Note's spaceId must be null when creating note inside space",
        ),
      }),
      {
        error: "Note space's values must be notes to create",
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
export default SpacesNotesToCreateSchema;
