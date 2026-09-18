import type { NoteBase } from "~~/shared/types/workspaces/values/notes/index.js";

type NoteWithAfterId = Pick<NoteBase, "id" | "afterId">;

/**
 * Sort notes into display order
 *
 * @description
 * Notes without `afterId` come first (in arrival order) — they are list
 * heads. Notes with `afterId` follow the note they are linked to
 * (`afterId` points to the preceding note in the list). Notes whose
 * `afterId` points to a missing note (broken chains or cycles) keep their
 * arrival order after all properly linked notes
 *
 * @param notes - notes in arbitrary order
 *
 * @return new array of notes in display order (input is not mutated)
 */
export default function <T extends NoteWithAfterId>(notes: T[]): T[] {
  const followersByAfterId = new Map<NonNullable<T["afterId"]>, T[]>();
  const headNotes: T[] = [];

  for (const note of notes) {
    if (note.afterId === null) {
      headNotes.push(note);
      continue;
    }

    const followers = followersByAfterId.get(note.afterId);
    if (followers) {
      followers.push(note);
    } else {
      followersByAfterId.set(note.afterId, [
        note,
      ]);
    }
  }

  const sorted: T[] = [
    ...headNotes,
  ];

  // Breadth-first walk from the heads: the queue grows while iterated (the
  // array iterator visits elements pushed during the iteration), so every
  // properly linked follower is reached exactly once
  const queue: T[] = [
    ...headNotes,
  ];
  for (const current of queue) {
    const followers = followersByAfterId.get(current.id);
    if (!followers) {
      continue;
    }

    for (const note of followers) {
      sorted.push(note);
      queue.push(note);
    }

    followersByAfterId.delete(current.id);
  }

  // Broken chains (afterId pointing to a missing note or a cycle) — keep
  // arrival order after all properly linked notes
  const sortedIds = new Set(sorted.map((n) => n.id));
  for (const note of notes) {
    if (note.afterId !== null && !sortedIds.has(note.id)) {
      sorted.push(note);
      sortedIds.add(note.id);
    }
  }

  return sorted;
}
