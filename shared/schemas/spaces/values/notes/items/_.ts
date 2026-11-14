import z from "zod";

import { NOTE_ITEMS_TUPLE } from "~~/shared/constants/spaces/values/notes/items/noteItems.js";

import isValidItem from "~~/shared/helpers/files/isValidItem.js";

import FileIdSchema from "~~/shared/schemas/files/_id.js";
import FileMetadataSchema from "~~/shared/schemas/files/metadata.js";

import NoteIdSchema from "../_id";

/**
 * @see `server/db/schemas/noteItems.ts`
 */
const NoteItemBaseSchema = z
  .strictObject({
    id: z.uuid({
      error: "Note item 'id' must be uuid v4 string",
      version: "v4",
    }),

    /**
     * Original metadata in public item responses, null for text.
     *
     * @description
     * Computed by joining files through fileId; no metadata copy is stored in
     * noteItems.
     */
    file: FileMetadataSchema.nullable().default(null),
    type: z.enum(NOTE_ITEMS_TUPLE, {
      error: "Invalid note item 'type'",
    }),
    value: z.string("Note item 'value' must be string"),

    complete: z.boolean("Note item 'complete' must be boolean"),

    fileId: FileIdSchema.nullable().default(null),
    noteId: NoteIdSchema,

    createdAt: z.iso.datetime({
      precision: 3,
      error: "Note item's createdAt property must be ISO date string",
    }),
    updatedAt: z.iso.datetime({
      precision: 3,
      error: "Note item's updatedAt property must be ISO date string",
    }),
  })
  .refine(isValidItem, {
    error: "Note item content does not match its type",
  });
export default NoteItemBaseSchema;
