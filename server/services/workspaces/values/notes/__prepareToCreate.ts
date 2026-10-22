import { v4 } from "uuid";

import type {
  DbNote,
  DbNoteWithValues,
} from "~~/server/types/workspaces/values/notes/index.js";
import type { DbNoteValue } from "~~/server/types/workspaces/values/notes/values/notesValues.js";

import monotonicISOString from "~~/server/utils/dates/monotonicISOString.js";

import NotesRepository from "~~/server/repositories/workspaces/values/notes/index.js";

import NotesValuesService from "~~/server/services/workspaces/values/notes/values/notesValues/index.js";

/**
 * Note data to prepare with optional `tempId` (on note and its values) and
 * optional client-provided timestamps (`null` when the client has nothing
 * to put in them)
 */
type NoteToPrepare = Omit<DbNote, "id" | "createdAt" | "updatedAt"> & {
  tempId?: string | undefined;
  createdAt?: string | null;
  updatedAt?: string | null;
  values: (Omit<DbNoteValue, "id" | "noteId" | "createdAt" | "updatedAt"> & {
    tempId?: string | undefined;
    createdAt?: string | null;
    updatedAt?: string | null;
  })[];
};

/**
 * Prepare notes and values for creation
 *
 * @description
 * `tempId` is stripped here (from notes and their values), so it never reaches the database.
 *
 * Timestamps: client-provided `createdAt` / `updatedAt` are kept as is
 * (e.g. for offline sync); otherwise a monotonic server timestamp is issued,
 * so notes created within one millisecond still keep a deterministic order
 *
 * @param toCreate - data to prepare
 * @param options - Optional preparation context
 * @param options.existingNoteIds - Known existing note ids that avoid one
 * database lookup per `afterId`
 * @returns prepared notes and notesValues to create (same order as `toCreate`)
 */
export default async function (
  toCreate: NoteToPrepare[],
  options?: {
    existingNoteIds?: ReadonlySet<DbNote["id"]>;
  },
): Promise<DbNoteWithValues[]> {
  // For 'afterId' notes order
  let lastNoteId: string | undefined;
  // Locally issued timestamp to keep server-generated ones monotonic
  let lastIssuedCreatedAt: string | null = null;

  const notesToInsert: DbNoteWithValues[] = [];

  for (const n of toCreate) {
    const { tempId: _tempId, ...noteData } = n;

    let afterIdNoteNotExist = false;
    // check for existing note with provided afterId in DB
    if (n.afterId) {
      if (options?.existingNoteIds) {
        afterIdNoteNotExist = !options.existingNoteIds.has(n.afterId);
      } else {
        // biome-ignore lint/performance/noAwaitInLoops: needed to be checked
        const isExistResult = await NotesRepository.getById(n.afterId, [
          "id",
        ]);
        if (!isExistResult.data) {
          afterIdNoteNotExist = true;
        }
      }
    }

    const noteId = v4();
    // The annotation breaks the type-inference cycle through
    // `lastIssuedCreatedAt` (narrowed type of the assignment below
    // feeds back into this initializer inside the loop)
    const createdAt: string =
      n.createdAt ??
      monotonicISOString(new Date().toISOString(), lastIssuedCreatedAt);
    if (n.createdAt === undefined || n.createdAt === null) {
      lastIssuedCreatedAt = createdAt;
    }

    notesToInsert.push({
      ...noteData,
      afterId: afterIdNoteNotExist
        ? (lastNoteId ?? null)
        : (n.afterId ?? lastNoteId ?? null),
      id: noteId,
      createdAt,
      updatedAt: n.updatedAt ?? createdAt,
      values: NotesValuesService.prepareToCreate(
        n.values.map((v) => ({
          ...v,
          noteId,
        })),
      ),
    });

    lastNoteId ??= noteId;
  }

  return notesToInsert;
}
