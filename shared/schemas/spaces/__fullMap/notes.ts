import z from "zod";

import { SPACE_TYPES } from "~~/shared/constants/spaces/types.js";

import NoteBaseWithItemsSchema from "~~/shared/schemas/spaces/values/notes/_withItems.js";

import SpaceBaseSchema from "../_.js";
import NotesSettingsSchema from "../settings/notes/_.js";

const SpacesNotesFullSchema = z.strictObject({
  ...SpaceBaseSchema.shape,
  type: z.literal(SPACE_TYPES.NOTES, {
    error: "Invalid space type",
  }),
  settings: NotesSettingsSchema,
  values: z.array(NoteBaseWithItemsSchema, {
    error: "Note space's values must be notes",
  }),
});
export default SpacesNotesFullSchema;
