import NoteBaseSchema from "./_.js";

const NoteToUpdateSchema = NoteBaseSchema
  .omit({
    id: true,
    workspaceId: true
  })
  .partial()
export default NoteToUpdateSchema