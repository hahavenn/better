import AdminSchemas from "~~/shared/schemas/admin.js";

/**
 * Validate the inbox page and optional filters.
 *
 * @param value - Feedback list query before validation
 * @return Parsed input or validation issues
 */
export default function (value: unknown) {
  return AdminSchemas.reports.safeParse(value);
}
