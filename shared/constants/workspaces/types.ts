/**
 * Workspace types registry
 *
 * @description
 * Single source of truth for workspace type values
 */
export const WORKSPACE_TYPES = {
  /**
   * Plain notes
   */
  NOTES: "notes",
} as const;

/**
 * Workspace types as a literal readonly tuple
 *
 * @description
 * Duplicates `WORKSPACE_TYPES` values on purpose: drizzle and zod need a
 * literal readonly tuple, which can't be derived from the object at the type
 * level. When adding a workspace type, add it to both the object and this
 * tuple (covered by `tests/unit/constants/workspaces/types.test.ts`)
 */
export const WORKSPACE_TYPES_TUPLE = [
  WORKSPACE_TYPES.NOTES,
] as const;
