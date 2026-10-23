import z from "zod";

import SpaceIdSchema from "~~/shared/schemas/spaces/_id.js";

const NoteToTargetSpaceSchema = z.strictObject({
  targetSpaceId: SpaceIdSchema,
});
export default NoteToTargetSpaceSchema;
