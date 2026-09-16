import z from "zod";

import { NOTES_VALUES_TUPLE } from "~~/shared/constants/workspaces/values/notes/values/notesValues.js";

import NoteIdSchema from "../_id";

/**
 * @see `server/db/schemas/notes/values.ts`
 */
const NoteValueBaseSchema = z.strictObject({
  id: z.uuid({
    error: "Note value 'id' must be uuid v4 string",
    version: "v4",
  }),

  type: z.enum(NOTES_VALUES_TUPLE, {
    error: "Invalid note value 'type'",
  }),
  value: z.string("Note 'value' must be string"),

  canBeComplete: z.boolean("Note value 'canBeComplete' must be boolean"),
  complete: z.boolean("Note value 'complete' must be boolean"),

  noteId: NoteIdSchema,

  createdAt: z.iso.datetime({
    precision: 3,
    error: "Note value's createdAt property must be ISO date string",
  }),
  updatedAt: z.iso.datetime({
    precision: 3,
    error: "Note value's updatedAt property must be ISO date string",
  }),
});
export default NoteValueBaseSchema;
