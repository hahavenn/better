import z from "zod";

import { MAX_NOTE_NAME_LENGTH } from "~~/shared/constants/notes";

import WorkspaceIdSchema from "../workspaces/_id";
import NoteIdSchema from "./_id";

/**
 * @see `server/db/schemas/notes/_.ts`
 */
const NoteBaseSchema = z.strictObject({
  afterId: NoteIdSchema.nullable(),

  id: NoteIdSchema,

  name: z
    .string("Note name must be string")
    .max(MAX_NOTE_NAME_LENGTH)
    .refine((n) => n.length <= MAX_NOTE_NAME_LENGTH, {
      error: `Max note name length is ${MAX_NOTE_NAME_LENGTH}`,
    })
    .nullable(),

  workspaceId: WorkspaceIdSchema,
});
export default NoteBaseSchema;
