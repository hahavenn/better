/**
 * UUID v4 format
 *
 * @description
 * Matches a canonical lowercase UUID v4 string,
 * e.g. `3f2504e0-4f89-41d3-9a0c-0305e82c3301`
 */
export const UUID_V4_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

/**
 * ISO 8601 datetime format with milliseconds
 *
 * @description
 * Matches the exact output of `Date.prototype.toISOString()` —
 * `YYYY-MM-DDTHH:mm:ss.SSSZ`, e.g. `2026-09-16T12:00:00.123Z`. This is the
 * project's timestamp contract: entity `createdAt` / `updatedAt` are always
 * in this format (server-generated via `toISOString()`, client-provided ones
 * included), enforced by `z.iso.datetime({ precision: 3 })` in the schemas
 */
export const ISO_DATETIME_REGEX =
  /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;
