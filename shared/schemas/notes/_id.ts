import z from "zod";

const NoteIdSchema = z.uuid({
  error: "Note's 'id' must be uuid v4 string",
  version: "v4",
});
export default NoteIdSchema;
