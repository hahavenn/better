const PASSWORD_RECEIPT_TTL_MS = 24 * 60 * 60 * 1000;

/**
 * Compute the retention deadline for a mutation receipt.
 *
 * @return UTC timestamp 24 hours from now with millisecond precision
 */
export default function () {
  return new Date(Date.now() + PASSWORD_RECEIPT_TTL_MS).toISOString();
}
