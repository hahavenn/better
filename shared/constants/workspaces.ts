export const MAX_WORKSPACE_DESCRIPTION = 200;

export const MAX_WORKSPACE_NAME = 60;

export const WORKSPACE_TYPES = {
  /**
   * Plain notes
   */
  NOTES: "notes",
} as const;

export const WORKSPACE_TYPES_TUPLE = [
  WORKSPACE_TYPES.NOTES,
] as const;
