export const NOTES_VALUES_TYPES = {
  /**
   * Note is represented as text note
   */
  TEXT: "text",
} as const;

export const NOTES_VALUES_TUPLE = [
  NOTES_VALUES_TYPES.TEXT,
] as const;
