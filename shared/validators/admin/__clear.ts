import AdminSchemas from "~~/shared/schemas/admin.js";

/**
 * Require a valid scope and current password for log removal.
 *
 * @param value - Cleanup request body before validation
 * @return Parsed input or validation issues
 */
export default function (value: unknown) {
  return AdminSchemas.clear.safeParse(value);
}
