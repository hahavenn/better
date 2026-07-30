import { v4 } from "uuid";

import type { DbNoteValue } from "~~/server/types/notesValues.js";

/**
 * Prepare notesValues for creation
 * 
 * @param toCreate - data to create
 * 
 * @returns prepared notesValues to create
 */
export default function(
  toCreate: Omit<DbNoteValue, "id">[]
): DbNoteValue[] {
  const valuesToInsert: DbNoteValue[] = []

  for (const nV of toCreate) {
    valuesToInsert.push({
      ...nV,
      id: v4(),
    })
  }

  return valuesToInsert
}