import z from "zod";

import WorkspaceIdSchema from "~~/shared/schemas/workspaces/_id.js";
import NoteIdSchema from "~~/shared/schemas/workspaces/values/notes/_id.js";

const NoteValueToCopySchema = z.strictObject({
  targetWorkspaceId: WorkspaceIdSchema,
  targetNoteId: NoteIdSchema,
});
export default NoteValueToCopySchema;
