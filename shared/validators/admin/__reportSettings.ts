import AdminSchemas from "~~/shared/schemas/admin.js";

/**
 * Accept only an explicit boolean for the site-wide feedback default.
 *
 * @param value - Untrusted request body
 * @return Parsed settings or validation issues
 */
export default function (value: unknown) {
  return AdminSchemas.reportSettings.safeParse(value);
}
