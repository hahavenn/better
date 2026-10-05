import NoteBaseSchema from "./_.js";

const NoteToUpdateSchema = NoteBaseSchema.omit({
  createdAt: true,
  id: true,
  workspaceId: true,
}).partial();
export default NoteToUpdateSchema;
