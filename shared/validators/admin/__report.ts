import AdminSchemas from "~~/shared/schemas/admin.js";

/**
 * Validate the parent identifier for private diagnostics.
 *
 * @param value - Feedback detail query before validation
 * @return Parsed input or validation issues
 */
export default function (value: unknown) {
  return AdminSchemas.report.safeParse(value);
}
