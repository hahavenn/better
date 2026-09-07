import z from "zod";

import NoteBaseSchema from "./_.js";
import NoteValueBaseSchema from "./values/_.js";

const NoteBaseWithValuesSchema = z.strictObject({
  ...NoteBaseSchema.shape,
  values: z.array(NoteValueBaseSchema, {
    error: "Note's values must be NotesValues",
  }),
});
export default NoteBaseWithValuesSchema;
