import AdminSchemas from "~~/shared/schemas/admin.js";

/**
 * Validate the expected and requested workflow states.
 *
 * @param value - Status update body before validation
 * @return Parsed input or validation issues
 */
export default function (value: unknown) {
  return AdminSchemas.change.safeParse(value);
}
