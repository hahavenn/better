import z from "zod";

import SpaceIdSchema from "~~/shared/schemas/spaces/_id.js";
import NoteIdSchema from "~~/shared/schemas/spaces/values/notes/_id.js";

const NoteItemToCopySchema = z.strictObject({
  targetSpaceId: SpaceIdSchema,
  targetNoteId: NoteIdSchema,
});
export default NoteItemToCopySchema;
