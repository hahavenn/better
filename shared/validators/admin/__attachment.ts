import AdminSchemas from "~~/shared/schemas/admin.js";

/**
 * Validate the parent and original identifiers together.
 *
 * @param value - Private attachment query before validation
 * @return Parsed input or validation issues
 */
export default function (value: unknown) {
  return AdminSchemas.attachment.safeParse(value);
}
