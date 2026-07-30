import z from "zod";

const NoteIdSchema = z.uuid({ 
  version: "v4", 
  error: "Note's 'id' must be uuid v4 string" 
})
export default NoteIdSchema