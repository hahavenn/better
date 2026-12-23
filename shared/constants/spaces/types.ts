/**
 * Space types registry
 *
 * @description
 * Single source of truth for space type values
 */
export const SPACE_TYPES = {
  /**
   * Plain notes
   */
  NOTES: "notes",
  /**
   * Encrypted credential entries with optional master password protection.
   */
  PASSWORDS: "passwords",
} as const;

/**
 * Space types as a literal readonly tuple
 *
 * @description
 * Duplicates `SPACE_TYPES` values on purpose: drizzle and zod need a
 * literal readonly tuple, which can't be derived from the object at the type
 * level. When adding a space type, add it to both the object and this
 * tuple (covered by `tests/unit/constants/spaces/types.test.ts`)
 */
export const SPACE_TYPES_TUPLE = [
  SPACE_TYPES.NOTES,
  SPACE_TYPES.PASSWORDS,
] as const;
