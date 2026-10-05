import { v4 } from "uuid";

import type { DbNoteValue } from "~~/server/types/workspaces/values/notes/values/notesValues.js";

import monotonicISOString from "~~/server/utils/dates/monotonicISOString.js";

/**
 * Note value data to prepare with optional `tempId` and optional client-provided
 * timestamps (`null` when the client has nothing to put in them)
 */
type NoteValueToPrepare = Omit<
  DbNoteValue,
  "id" | "createdAt" | "updatedAt"
> & {
  tempId?: string | undefined;
  createdAt?: string | null;
  updatedAt?: string | null;
};

/**
 * Prepare notesValues for creation
 *
 * `tempId` is stripped here, so it never reaches the database.
 *
 * Timestamps: client-provided `createdAt` / `updatedAt` are kept as is
 * (e.g. for offline sync); otherwise a monotonic server timestamp is issued,
 * so values created within one millisecond still keep a deterministic order
 *
 * @param toCreate - data to create
 *
 * @returns prepared notesValues to create (same order as `toCreate`)
 */
export default function (toCreate: NoteValueToPrepare[]): DbNoteValue[] {
  // Locally issued timestamp to keep server-generated ones monotonic
  let lastIssuedCreatedAt: string | null = null;

  return toCreate.map(({ tempId: _tempId, ...n }) => {
    const createdAt =
      n.createdAt ??
      monotonicISOString(new Date().toISOString(), lastIssuedCreatedAt);
    if (n.createdAt === undefined || n.createdAt === null) {
      lastIssuedCreatedAt = createdAt;
    }

    return {
      ...n,
      id: v4(),
      createdAt,
      updatedAt: n.updatedAt ?? createdAt,
    };
  });
}
