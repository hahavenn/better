import NoteValueBaseSchema from "./_.js";

const NoteValueToUpdateSchema = NoteValueBaseSchema
  .omit({
    id: true,
    noteId: true,
  })
  .partial()
export default NoteValueToUpdateSchema