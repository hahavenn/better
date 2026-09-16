import { expect } from "vitest";

import type { NoteValueBase } from "~~/shared/types/workspaces/values/notes/values/notesValues.js";

/**
 * Note value base fields with `id` equal to `null` and nullable `noteId`
 * (`noteId` is `null` when note value is created inside note / workspace).
 *
 * `createdAt` / `updatedAt` are nullable too (they are `null` when not
 * provided for creation)
 */
type NoteValueToCreate = Omit<
  NoteValueBase,
  "createdAt" | "id" | "noteId" | "updatedAt"
> & {
  createdAt: NoteValueBase["createdAt"] | null;
  id: null;
  noteId: NoteValueBase["noteId"] | null;
  updatedAt: NoteValueBase["updatedAt"] | null;
};

/**
 * Check that note value received from database matches expected data to create
 *
 * `id` in expected is `null`, so it is checked to be valid UUID v4.
 * When `createdAt` / `updatedAt` in expected is `null`, the server generates
 * an ISO date, so received value is checked via `_toBeISODate`.
 * When `noteId` in expected is `null` (note value created inside note /
 * workspace), the server assigns it, so received value is a valid UUID v4.
 *
 * @param expected - note value data to create
 * @param received - note value from database
 */
export default function (expected: NoteValueToCreate, received: NoteValueBase) {
  expect(received.canBeComplete).toBe(expected.canBeComplete);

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

  if (expected.updatedAt === null) {
    expect(received.updatedAt)._toBeISODate();
  } else {
    expect(received.updatedAt).toBe(expected.updatedAt);
  }

  expect(received.value).toBe(expected.value);
}
