import z from "zod";

import { SPACE_TYPES_TUPLE } from "~~/shared/constants/spaces/types.ts";

const SpacesGetQuerySchema = z.strictObject({
  type: z
    .enum(SPACE_TYPES_TUPLE, {
      error: "Invalid space type",
    })
    .optional(),
});
export default SpacesGetQuerySchema;
