import z from "zod";

import { WORKSPACE_TYPES } from "~~/shared/constants/workspaces";

import NoteBaseWithValuesSchema from "../../notes/_withValues";
import WorkspaceBaseSchema from "../_";

const WorkspaceNotesSchema = z.strictObject({
  ...WorkspaceBaseSchema.shape,
  type: z.literal(WORKSPACE_TYPES.NOTES, {
    error: "Invalid workspace type",
  }),
  values: z.array(NoteBaseWithValuesSchema, {
    error: "Note workspace's values must be notes",
  }),
});
export default WorkspaceNotesSchema;
