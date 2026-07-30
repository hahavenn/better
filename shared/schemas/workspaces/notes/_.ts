import z from "zod";

import { WORKSPACE_TYPES } from "~~/shared/constants/workspaces";

import NoteBaseSchema from "../../notes/_";
import WorkspaceBaseSchema from "../_";

const WorkspaceNotesSchema = WorkspaceBaseSchema.extend({
  type: z
    .literal(
      WORKSPACE_TYPES.NOTES, 
      { error: "Invalid workspace type" }
    ),
  values: z
    .array(
      NoteBaseSchema, 
      { error: "Note workspace's values must be notes" }
    ),
})
export default WorkspaceNotesSchema