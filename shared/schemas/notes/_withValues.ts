import z from "zod";
import NoteBaseSchema from "./_.js";
import NoteValueBaseSchema from "./values/_.js";

const NoteBaseWithValuesSchema = NoteBaseSchema.extend({
  values: z
    .array(
      NoteValueBaseSchema, 
      { error: "Note's values must be NotesValues" }
    ),
})
export default NoteBaseWithValuesSchema