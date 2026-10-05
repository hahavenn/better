import { expect } from "vitest";

import type { NoteBase } from "~~/shared/types/workspaces/values/notes/index.js";

/**
 * Note base fields with `id` equal to `null` and nullable `workspaceId`
 * (`workspaceId` is `null` when note is created inside workspace).
 *
 * `createdAt` / `updatedAt` are nullable too (they are `null` when not
 * provided for creation)
 */
type NoteToCreate = Omit<
  NoteBase,
  "createdAt" | "id" | "updatedAt" | "workspaceId"
> & {
  createdAt: NoteBase["createdAt"] | null;
  id: null;
  updatedAt: NoteBase["updatedAt"] | null;
  workspaceId: NoteBase["workspaceId"] | null;
};

/**
 * Check that note received from database matches expected data to create
 *
 * `id` in expected is `null`, so it is checked to be valid UUID v4.
 * When `afterId` in expected is `null`, the server determines the position
 * itself, so received value can be either `null` or a valid UUID v4.
 * When `createdAt` / `updatedAt` in expected is `null`, the server generates
 * an ISO date, so received value is checked via `_toBeISODate`.
 * When `workspaceId` in expected is `null` (note created inside workspace),
 * the server assigns it, so received value is a valid UUID v4.
 *
 * @param expected - note data to create
 * @param received - note from database
 */
export default function (expected: NoteToCreate, received: NoteBase) {
  if (expected.afterId === null) {
    if (received.afterId !== null) {
      expect(received.afterId)._toBeUUIDv4();
    }
  } else {
    expect(received.afterId).toBe(expected.afterId);
  }

  expect(received.canBeComplete).toBe(expected.canBeComplete);

  if (expected.createdAt === null) {
    expect(received.createdAt)._toBeISODate();
  } else {
    expect(received.createdAt).toBe(expected.createdAt);
  }

  expect(received.id)._toBeUUIDv4();
  expect(received.name).toBe(expected.name);

  if (expected.updatedAt === null) {
    expect(received.updatedAt)._toBeISODate();
  } else {
    expect(received.updatedAt).toBe(expected.updatedAt);
  }

  if (expected.workspaceId === null) {
    expect(received.workspaceId)._toBeUUIDv4();
  } else {
    expect(received.workspaceId).toBe(expected.workspaceId);
  }
}
