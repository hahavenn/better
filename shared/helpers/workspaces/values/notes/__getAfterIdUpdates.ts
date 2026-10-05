import type { NoteBase } from "~~/shared/types/workspaces/values/notes/index.ts";

type NoteWithAfterId = Pick<NoteBase, "id" | "afterId">;

/**
 * Compute `afterId` updates to linearize the given display order
 *
 * @description
 * In a consistent list the first note has `afterId: null` and every next
 * note points to its predecessor. Returns an entry per note whose current
 * `afterId` diverges from that canonical order — empty array when the
 * order is already consistent
 *
 * @param sortedNotes - notes in display order (e.g. from `sortByAfterId`)
 *
 * @return array of `{ noteId, afterId }` patch entries
 */
export default function <T extends NoteWithAfterId>(
  sortedNotes: T[],
): {
  noteId: T["id"];
  afterId: T["afterId"];
}[] {
  const updates: {
    noteId: T["id"];
    afterId: T["afterId"];
  }[] = [];

  let precedingNote: T | undefined;
  for (const note of sortedNotes) {
    const expectedAfterId = precedingNote?.id ?? null;

    if (note.afterId !== expectedAfterId) {
      updates.push({
        noteId: note.id,
        afterId: expectedAfterId,
      });
    }

    precedingNote = note;
  }

  return updates;
}
