import { v4 } from "uuid";

import type { DbNoteItem } from "~~/server/types/spaces/values/notes/items/noteItems.js";
import type { FileMetadata } from "~~/shared/types/files.js";

import monotonicISOString from "~~/server/utils/dates/monotonicISOString.js";

/**
 * Note item data to prepare with optional `tempId` and optional client-provided
 * timestamps (`null` when the client has nothing to put in them)
 */
type NoteItemToPrepare = Omit<
  DbNoteItem,
  "id" | "createdAt" | "updatedAt" | "fileId"
> & {
  file?: FileMetadata | null | undefined;
  fileId?: DbNoteItem["fileId"] | undefined;
  tempId?: string | undefined;
  createdAt?: string | null;
  updatedAt?: string | null;
};

/**
 * Prepare note items for creation
 *
 * @description
 * `tempId` and compatibility input `file` metadata are stripped here. Only
 * `fileId` is persisted; original ownership and type are checked during
 * insertion.
 *
 * Timestamps: client-provided `createdAt` / `updatedAt` are kept as is
 * (e.g. for offline sync); otherwise a monotonic server timestamp is issued,
 * so items created within one millisecond still keep a deterministic order
 *
 * @param toCreate - data to create
 *
 * @returns prepared note items to create (same order as `toCreate`)
 */
export default function (toCreate: NoteItemToPrepare[]): DbNoteItem[] {
  // Locally issued timestamp to keep server-generated ones monotonic
  let lastIssuedCreatedAt: string | null = null;

  return toCreate.map(({ tempId: _tempId, file: _file, ...n }) => {
    const createdAt =
      n.createdAt ??
      monotonicISOString(new Date().toISOString(), lastIssuedCreatedAt);
    if (n.createdAt === undefined || n.createdAt === null) {
      lastIssuedCreatedAt = createdAt;
    }

    return {
      ...n,
      fileId: n.fileId ?? null,
      id: v4(),
      createdAt,
      updatedAt: n.updatedAt ?? createdAt,
    };
  });
}
