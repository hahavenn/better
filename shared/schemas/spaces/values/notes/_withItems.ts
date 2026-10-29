import z from "zod";

import NoteBaseSchema from "./_.js";
import NoteItemBaseSchema from "./items/_.js";

const NoteBaseWithItemsSchema = z.strictObject({
  ...NoteBaseSchema.shape,
  items: z.array(NoteItemBaseSchema, {
    error: "Note's items must be NoteItems",
  }),
});
export default NoteBaseWithItemsSchema;
