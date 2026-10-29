import NoteItemBaseSchema from "./_.js";

const NoteItemToUpdateSchema = NoteItemBaseSchema.omit({
  createdAt: true,
  id: true,
  noteId: true,
}).partial();
export default NoteItemToUpdateSchema;
