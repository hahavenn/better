import { expect } from "vitest";

import type { DbSpaceWithBaseSettings } from "~~/server/types/spaces/index.js";
import type { SpaceBase } from "~~/shared/types/spaces/core.js";

/**
 * Space base fields with nullable `createdAt` / `updatedAt`
 * (they are `null` when not provided for creation) and `id` equal to `null`.
 *
 * `settings` / `values` / `tempId` are not checked here —
 * they are covered by dedicated tests
 */
type SpaceToCreate = Omit<
  SpaceBase,
  "id" | "archivedAt" | "createdAt" | "updatedAt"
> & {
  createdAt: SpaceBase["createdAt"] | null;
  id: null;
  updatedAt: SpaceBase["updatedAt"] | null;
};

/**
 * Check that space received from database matches expected data to create
 *
 * `id` in expected is `null`, so it is checked to be valid UUID v4.
 * When `createdAt` / `updatedAt` in expected is `null`, the server generates
 * an ISO date, so received value is checked via `_toBeISODate`.
 *
 * @param expected - space data to create
 * @param received - space with base settings from database
 */
export default function (
  expected: SpaceToCreate,
  received: DbSpaceWithBaseSettings,
) {
  expect(received.archivedAt).toBeNull();
  expect(received.baseSettings.deleteRequiresPassword).toBe(
    expected.baseSettings.deleteRequiresPassword,
  );
  expect(received.baseSettings.pinned).toBe(expected.baseSettings.pinned);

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
