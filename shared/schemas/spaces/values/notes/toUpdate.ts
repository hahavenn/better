import NoteBaseSchema from "./_.js";

const NoteToUpdateSchema = NoteBaseSchema.omit({
  createdAt: true,
  id: true,
  spaceId: true,
}).partial();
export default NoteToUpdateSchema;
