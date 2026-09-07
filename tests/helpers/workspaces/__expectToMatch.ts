import { expect } from "vitest";

import type { DbWorkspace } from "~~/server/types/workspaces/index.js";
import type { WorkspaceBase } from "~~/shared/types/workspaces/core.js";

/**
 * Workspace base fields with nullable `createdAt` / `updatedAt`
 * (they are `null` when not provided for creation) and `id` equal to `null`.
 *
 * `settings` / `values` / `tempId` are not checked here —
 * they are covered by dedicated tests
 */
type WorkspaceToCreate = Omit<
  WorkspaceBase,
  "id" | "createdAt" | "settings" | "updatedAt"
> & {
  createdAt: WorkspaceBase["createdAt"] | null;
  id: null;
  updatedAt: WorkspaceBase["updatedAt"] | null;
};

/**
 * Check that workspace received from database matches expected data to create
 *
 * `id` in expected is `null`, so it is checked to be valid UUID v4.
 * When `createdAt` / `updatedAt` in expected is `null`, the server generates
 * an ISO date, so received value is checked via `_toBeISODate`.
 * When `afterId` in expected is `null`, the server determines the position
 * itself, so received value can be either `null` or a valid UUID v4.
 *
 * @param expected - workspace data to create
 * @param received - workspace from database
 */
export default function (expected: WorkspaceToCreate, received: DbWorkspace) {
  if (expected.afterId === null) {
    if (received.afterId !== null) {
      expect(received.afterId)._toBeUUIDv4();
    }
  } else {
    expect(received.afterId).toBe(expected.afterId);
  }

  if (expected.createdAt === null) {
    expect(received.createdAt)._toBeISODate();
  } else {
    expect(received.createdAt).toBe(expected.createdAt);
  }

  expect(received.description).toBe(expected.description);
  expect(received.id)._toBeUUIDv4();
  expect(received.name).toBe(expected.name);
  expect(received.type).toBe(expected.type);

  if (expected.updatedAt === null) {
    expect(received.updatedAt)._toBeISODate();
  } else {
    expect(received.updatedAt).toBe(expected.updatedAt);
  }

  expect(received.userId).toBe(expected.userId);
}
