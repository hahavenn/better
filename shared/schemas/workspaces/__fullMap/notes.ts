import z from "zod";

import { WORKSPACE_TYPES } from "~~/shared/constants/workspaces/types.js";

import NoteBaseWithValuesSchema from "~~/shared/schemas/workspaces/values/notes/_withValues.js";

import WorkspaceBaseSchema from "../_.js";
import NotesSettingsSchema from "../settings/notes/_.js";

const WorkspacesNotesFullSchema = z.strictObject({
  ...WorkspaceBaseSchema.shape,
  type: z.literal(WORKSPACE_TYPES.NOTES, {
    error: "Invalid workspace type",
  }),
  settings: NotesSettingsSchema,
  values: z.array(NoteBaseWithValuesSchema, {
    error: "Note workspace's values must be notes",
  }),
});
export default WorkspacesNotesFullSchema;
