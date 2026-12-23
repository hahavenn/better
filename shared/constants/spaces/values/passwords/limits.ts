/**
 * Maximum number of committed entries per destination vault.
 */
export const MAX_PASSWORD_ENTRIES = 100;

/**
 * Maximum description length in UTF-16 code units.
 */
export const MAX_PASSWORD_DESCRIPTION = 10_000;

/**
 * Soft byte target for cursor pages and imports. Larger rows travel alone.
 */
export const PASSWORD_BATCH_BYTES = 1_048_576;

/**
 * Argon2id profile accepted for master envelopes and version 1 backups.
 *
 * @description
 * Memory is measured in KiB and the derived key length in bytes. Validate
 * envelope parameters before starting the derivation worker.
 */
export const ARGON_PROFILE = {
  algorithm: "argon2id",
  version: 19,
  memorySize: 65_536,
  iterations: 3,
  parallelism: 4,
  hashLength: 32,
} as const;
