import z from "zod";

import { NOTES_VALUES_TUPLE } from "~~/shared/constants/notesValues.js";

import NoteIdSchema from "../_id";

/**
 * @see `server/db/schemas/notes/values.ts`
 */
const NoteValueBaseSchema = z.strictObject({
  canBeComplete: z.boolean("Note value 'canBeComplete' must be boolean"),

  complete: z.boolean("Note value 'complete' must be boolean"),

  id: z.uuid({
    error: "Note value 'id' must be uuid v4 string",
    version: "v4",
  }),

  noteId: NoteIdSchema,

  type: z.enum(NOTES_VALUES_TUPLE, {
    error: "Invalid note value 'type'",
  }),

  value: z.string("Note 'value' must be string"),
});
export default NoteValueBaseSchema;
