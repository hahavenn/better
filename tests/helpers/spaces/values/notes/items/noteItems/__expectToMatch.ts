import { expect } from "vitest";

import type { DbNoteItem } from "~~/server/types/spaces/values/notes/items/noteItems.js";
import type {
  NoteItemBase,
  NoteItemDataToCreate,
} from "~~/shared/types/spaces/values/notes/items/noteItems.js";

/**
 * Note item base fields with `id` equal to `null` and nullable `noteId`
 * (`noteId` is `null` when note item is created inside note / space).
 *
 * `createdAt` / `updatedAt` are nullable too (they are `null` when not
 * provided for creation)
 */
type NoteItemToCreate = Omit<NoteItemDataToCreate, "noteId"> & {
  noteId: NoteItemBase["noteId"] | null;
};

/**
 * Check that note item received from database matches expected data to create
 *
 * `id` in expected is `null`, so it is checked to be valid UUID v4.
 * When `createdAt` / `updatedAt` in expected is `null`, the server generates
 * an ISO date, so received value is checked via `_toBeISODate`.
 * When `noteId` in expected is `null` (note item created inside note /
 * space), the server assigns it, so received value is a valid UUID v4.
 *
 * @param expected - note item data to create
 * @param received - note item from database
 */
export default function (
  expected: NoteItemToCreate,
  received: DbNoteItem | NoteItemBase,
) {
  if (expected.createdAt === null) {
    expect(received.createdAt)._toBeISODate();
  } else {
    expect(received.createdAt).toBe(expected.createdAt);
  }

  expect(received.complete).toBe(expected.complete);
  expect(received.id)._toBeUUIDv4();

  if (expected.noteId === null) {
    expect(received.noteId)._toBeUUIDv4();
  } else {
    expect(received.noteId).toBe(expected.noteId);
  }

  expect(received.type).toBe(expected.type);
  expect(received.fileId).toBe(expected.fileId ?? null);
  if ("file" in received) {
    expect(received.file).toEqual(expected.file ?? null);
  }

  if (expected.updatedAt === null) {
    expect(received.updatedAt)._toBeISODate();
  } else {
    expect(received.updatedAt).toBe(expected.updatedAt);
  }

  expect(received.value).toBe(expected.value);
}
