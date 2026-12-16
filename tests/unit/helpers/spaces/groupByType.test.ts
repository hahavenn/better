/**
 * Tests for spaces.
 *
 * @module-tag spaces
 */
import { describe, expect, it } from "vitest";

import type { SpaceDataToCreate } from "~~/shared/types/spaces/core.js";

import { SPACE_TYPES } from "~~/shared/constants/spaces/types.js";
import { NOTE_ITEMS_TYPES } from "~~/shared/constants/spaces/values/notes/items/noteItems.js";

import SpacesHelper from "~~/shared/helpers/spaces/index.js";

const USER_ID = "3fa85f64-5717-4562-b3fc-2c963f66afa6";
const CREATED_AT = "2026-09-01T00:00:00.000Z";

const createSpaceToCreate = (name: string): SpaceDataToCreate => ({
  baseSettings: {
    deleteRequiresPassword: false,
    pinned: false,
  },
  createdAt: CREATED_AT,
  description: null,
  id: null,
  name,
  settings: {
    defaultExpanded: true,
    deleteNoteItemsWithoutConfirm: false,
    deleteNotesWithoutConfirm: false,
    progressBar: false,
  },
  type: SPACE_TYPES.NOTES,
  updatedAt: CREATED_AT,
  userId: USER_ID,
  values: [
    {
      afterId: null,
      canBeComplete: false,
      palette: null,
      createdAt: null,
      id: null,
      name: "Note",
      updatedAt: null,
      items: [
        {
          complete: false,
          createdAt: null,
          file: null,
          fileId: null,
          id: null,
          noteId: null,
          type: NOTE_ITEMS_TYPES.TEXT,
          updatedAt: null,
          value: "Note item",
        },
      ],
      spaceId: null,
    },
  ],
});

describe("SpacesHelper.groupByType", () => {
  it("returns empty object for empty array", () => {
    expect(SpacesHelper.groupByType([])).toStrictEqual({});
  });

  it("groups a single space under its type", () => {
    const space = createSpaceToCreate("Space");

    expect(
      SpacesHelper.groupByType([
        space,
      ]),
    ).toStrictEqual({
      [SPACE_TYPES.NOTES]: [
        space,
      ],
    });
  });

  it("groups multiple spaces of the same type into one array preserving order", () => {
    const first = createSpaceToCreate("First");
    const second = createSpaceToCreate("Second");
    const third = createSpaceToCreate("Third");

    expect(
      SpacesHelper.groupByType([
        first,
        second,
        third,
      ]),
    ).toStrictEqual({
      [SPACE_TYPES.NOTES]: [
        first,
        second,
        third,
      ],
    });
  });

  it("returns object with keys only for types present in the input", () => {
    const grouped = SpacesHelper.groupByType([
      createSpaceToCreate("Space"),
    ]);

    expect(Object.keys(grouped)).toStrictEqual([
      SPACE_TYPES.NOTES,
    ]);
  });
});
