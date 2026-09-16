import z from "zod";

import { MAX_NOTE_NAME_LENGTH } from "~~/shared/constants/workspaces/values/notes/index.js";

import WorkspaceIdSchema from "~~/shared/schemas/workspaces/_id.js";

import NoteIdSchema from "./_id.js";

/**
 * @see `server/db/schemas/notes/_.ts`
 */
const NoteBaseSchema = z.strictObject({
  id: NoteIdSchema,

  name: z
    .string("Note name must be string")
    .refine((n) => n.length <= MAX_NOTE_NAME_LENGTH, {
      error: `Max note name length is ${MAX_NOTE_NAME_LENGTH}`,
    })
    .nullable(),

  canBeComplete: z.boolean("Note 'canBeComplete' must be boolean"),

  workspaceId: WorkspaceIdSchema,
  afterId: NoteIdSchema.nullable(),

  createdAt: z.iso.datetime({
    precision: 3,
    error: "Note's createdAt property must be ISO date string",
  }),
  updatedAt: z.iso.datetime({
    precision: 3,
    error: "Note's updatedAt property must be ISO date string",
  }),
});
export default NoteBaseSchema;
