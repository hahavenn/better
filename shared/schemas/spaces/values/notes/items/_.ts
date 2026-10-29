import z from "zod";

import { NOTE_ITEMS_TUPLE } from "~~/shared/constants/spaces/values/notes/items/noteItems.js";

import NoteIdSchema from "../_id";

/**
 * @see `server/db/schemas/noteItems.ts`
 */
const NoteItemBaseSchema = z.strictObject({
  id: z.uuid({
    error: "Note item 'id' must be uuid v4 string",
    version: "v4",
  }),

  type: z.enum(NOTE_ITEMS_TUPLE, {
    error: "Invalid note item 'type'",
  }),
  value: z.string("Note item 'value' must be string"),

  complete: z.boolean("Note item 'complete' must be boolean"),

  noteId: NoteIdSchema,

  createdAt: z.iso.datetime({
    precision: 3,
    error: "Note item's createdAt property must be ISO date string",
  }),
  updatedAt: z.iso.datetime({
    precision: 3,
    error: "Note item's updatedAt property must be ISO date string",
  }),
});
export default NoteItemBaseSchema;
