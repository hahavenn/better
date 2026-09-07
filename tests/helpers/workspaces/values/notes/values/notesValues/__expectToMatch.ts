import { expect } from "vitest";

import type { NoteValueBase } from "~~/shared/types/workspaces/values/notes/values/notesValues.js";

/**
 * Note value base fields with `id` equal to `null` and nullable `noteId`
 * (`noteId` is `null` when note value is created inside note / workspace)
 */
type NoteValueToCreate = Omit<NoteValueBase, "id" | "noteId"> & {
  id: null;
  noteId: NoteValueBase["noteId"] | null;
};

/**
 * Check that note value received from database matches expected data to create
 *
 * `id` in expected is `null`, so it is checked to be valid UUID v4.
 * When `noteId` in expected is `null` (note value created inside note /
 * workspace), the server assigns it, so received value is a valid UUID v4.
 *
 * @param expected - note value data to create
 * @param received - note value from database
 */
export default function (expected: NoteValueToCreate, received: NoteValueBase) {
  expect(received.canBeComplete).toBe(expected.canBeComplete);
  expect(received.complete).toBe(expected.complete);
  expect(received.id)._toBeUUIDv4();

  if (expected.noteId === null) {
    expect(received.noteId)._toBeUUIDv4();
  } else {
    expect(received.noteId).toBe(expected.noteId);
  }

  expect(received.type).toBe(expected.type);
  expect(received.value).toBe(expected.value);
}
