import SpaceToDeleteSchema from "~~/shared/schemas/spaces/toDelete.js";

/**
 * Validate data submitted when deleting a space.
 *
 * @param data - Request body to validate
 * @return Zod validation result
 */
export default function (data: unknown) {
  return SpaceToDeleteSchema.safeParse(data);
}
