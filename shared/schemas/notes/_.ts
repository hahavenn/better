import z from "zod"

import NoteIdSchema from "./_id"
import WorkspaceIdSchema from "../workspaces/_id"

import { MAX_NOTE_NAME_LENGTH } from "~~/shared/constants/notes"

/**
 * @see `server/db/schemas/notes/_.ts`
 */
const NoteBaseSchema = z.object({
  id: NoteIdSchema,
  workspaceId: WorkspaceIdSchema,
  afterId: NoteIdSchema.nullable(),
  name: z
    .string("Note name must be string")
    .max(MAX_NOTE_NAME_LENGTH)
    .refine((n) => n.length <= MAX_NOTE_NAME_LENGTH, {
      error: `Max note name length is ${MAX_NOTE_NAME_LENGTH}`,
    })
    .nullable(),
})
export default NoteBaseSchema