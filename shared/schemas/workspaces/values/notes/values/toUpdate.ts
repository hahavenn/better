import NoteValueBaseSchema from "./_.js";

const NoteValueToUpdateSchema = NoteValueBaseSchema.omit({
  createdAt: true,
  id: true,
  noteId: true,
})
  .partial()
  .refine((data) => !(data.canBeComplete === false && data.complete === true), {
    error: "Note value 'complete' can't be true when 'canBeComplete' is false",
  });
export default NoteValueToUpdateSchema;
