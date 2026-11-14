import z from "zod";

import NoteItemBaseSchema from "./_.js";

const NoteItemToUpdateSchema = z.strictObject({
  complete: NoteItemBaseSchema.shape.complete.optional(),
  type: NoteItemBaseSchema.shape.type.optional(),
  updatedAt: NoteItemBaseSchema.shape.updatedAt.optional(),
  value: NoteItemBaseSchema.shape.value.optional(),
});
export default NoteItemToUpdateSchema;
