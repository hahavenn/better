import z from "zod";

import NoteIdSchema from "../_id";

import { NOTES_VALUES_TUPLE } from "~~/shared/constants/notesValues.js";

/**
 * @see `server/db/schemas/notes/values.ts`
 */
const NoteValueBaseSchema = z.object({
  id: z
    .uuid({ 
      version: "v4", 
      error: "Note value 'id' must be uuid v4 string" 
    }),
  noteId: NoteIdSchema,
  type: z
    .enum(
      NOTES_VALUES_TUPLE, 
      { error: "Invalid note value 'type'" }
    ),
  value: z.string("Note 'value' must be string"),
  canBeComplete: z.boolean("Note value 'canBeComplete' must be boolean"),
  complete: z.boolean("Note value 'complete' must be boolean"),
})
export default NoteValueBaseSchema