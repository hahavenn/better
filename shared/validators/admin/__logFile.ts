import AdminSchemas from "~~/shared/schemas/admin.js";

/**
 * Restrict viewing and downloading to a recognized category and dated basename.
 *
 * @param value - Log file query before validation
 * @return Parsed input or validation issues
 */
export default function (value: unknown) {
  return AdminSchemas.logFile.safeParse(value);
}
