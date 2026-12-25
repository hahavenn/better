import AdminSchemas from "~~/shared/schemas/admin.js";

/**
 * Require a report identifier and password for deletion.
 *
 * @param value - Deletion request body before validation
 * @return Parsed input or validation issues
 */
export default function (value: unknown) {
  return AdminSchemas.remove.safeParse(value);
}
