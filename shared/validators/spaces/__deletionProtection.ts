import SpaceDeletionProtectionSchema from "~~/shared/schemas/spaces/deletionProtection.js";

/**
 * Validate a deletion-protection update request.
 *
 * @param data - Request body to validate
 * @return Zod validation result
 */
export default function (data: unknown) {
  return SpaceDeletionProtectionSchema.safeParse(data);
}
