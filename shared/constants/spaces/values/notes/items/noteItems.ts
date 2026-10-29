export const NOTE_ITEMS_TYPES = {
  /**
   * Note is represented as text note
   */
  TEXT: "text",
} as const;

export const NOTE_ITEMS_TUPLE = [
  NOTE_ITEMS_TYPES.TEXT,
] as const;
