import NoteValueBaseSchema from "./_.js";

const NoteValueToUpdateSchema = NoteValueBaseSchema.omit({
  createdAt: true,
  id: true,
  noteId: true,
}).partial();
export default NoteValueToUpdateSchema;
