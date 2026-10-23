import z from "zod";

import SpaceIdSchema from "~~/shared/schemas/spaces/_id.js";
import NoteIdSchema from "~~/shared/schemas/spaces/values/notes/_id.js";

const NoteValueToMoveSchema = z.strictObject({
  targetSpaceId: SpaceIdSchema,
  targetNoteId: NoteIdSchema.nullable(),
});
export default NoteValueToMoveSchema;
