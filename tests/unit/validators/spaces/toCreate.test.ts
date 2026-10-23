import { describe, expect, it } from "vitest";

import { SPACE_TYPES } from "~~/shared/constants/spaces/types.js";
import { NOTES_VALUES_TYPES } from "~~/shared/constants/spaces/values/notes/values/notesValues.js";

import SpacesValidator from "~~/shared/validators/spaces/index.js";

const USER_ID = "3fa85f64-5717-4562-b3fc-2c963f66afa6";
const CREATED_AT = "2026-09-01T00:00:00.000Z";

const createSpaceToCreate = (
  overrides: Partial<Record<string, unknown>> = {},
  noteOverrides: Partial<Record<string, unknown>> = {},
  noteValueOverrides: Partial<Record<string, unknown>> = {},
) => ({
  baseSettings: {
    pinned: false,
  },
  createdAt: CREATED_AT,
  description: null,
  id: null,
  name: "Space",
  settings: {
    defaultExpanded: true,
    deleteNoteValuesWithoutConfirm: false,
    deleteNotesWithoutConfirm: false,
    progressBar: false,
  },
  type: SPACE_TYPES.NOTES,
  updatedAt: null,
  userId: USER_ID,
  values: [
    {
      afterId: null,
      canBeComplete: false,
      createdAt: null,
      id: null,
      name: "Note",
      updatedAt: null,
      values: [
        {
          complete: false,
          createdAt: null,
          id: null,
          noteId: null,
          type: NOTES_VALUES_TYPES.TEXT,
          updatedAt: null,
          value: "Note value",
          ...noteValueOverrides,
        },
      ],
      spaceId: null,
      ...noteOverrides,
    },
  ],
  ...overrides,
});

describe("SpacesValidator.toCreate", () => {
  it("returns validated data for correct space to create", () => {
    const space = createSpaceToCreate();

    expect(SpacesValidator.toCreate(space)).toStrictEqual({
      data: space,
    });
  });

  it("returns error for space with unknown type", () => {
    const space = createSpaceToCreate({
      type: "unknown",
    });

    expect(SpacesValidator.toCreate(space)).toStrictEqual({
      error: "Incorrect space type",
    });
  });

  it.each([
    [
      "null",
      null,
    ],
    [
      "undefined",
      undefined,
    ],
    [
      "string",
      "notes space",
    ],
    [
      "number",
      5,
    ],
    [
      "boolean",
      true,
    ],
  ])("returns error for %s as space", (_name, space) => {
    expect(SpacesValidator.toCreate(space)).toStrictEqual({
      error: "Incorrect space type",
    });
  });

  it("returns error when settings is null for a type with settings", () => {
    const space = createSpaceToCreate({
      settings: null,
    });

    expect(SpacesValidator.toCreate(space)).toStrictEqual({
      error: expect.any(String),
    });
  });

  it("returns first schema issue message for invalid space data", () => {
    const space = createSpaceToCreate({
      settings: {
        progressBar: "yes",
      },
    });

    expect(SpacesValidator.toCreate(space)).toStrictEqual({
      error: expect.any(String),
    });
  });

  it("returns error for unknown fields (strict schema)", () => {
    const space = createSpaceToCreate({
      unknown: "field",
    });

    expect(SpacesValidator.toCreate(space)).toStrictEqual({
      error: expect.any(String),
    });
  });

  it("returns error when note value 'complete' is true while note's 'canBeComplete' is false", () => {
    const space = createSpaceToCreate(
      {},
      {},
      {
        complete: true,
      },
    );

    expect(SpacesValidator.toCreate(space)).toStrictEqual({
      error:
        "Note value 'complete' can't be true when note's 'canBeComplete' is false",
    });
  });

  it("allows note value 'complete' true when note's 'canBeComplete' is true", () => {
    const space = createSpaceToCreate(
      {},
      {
        canBeComplete: true,
      },
      {
        complete: true,
      },
    );

    expect(SpacesValidator.toCreate(space)).toStrictEqual({
      data: space,
    });
  });

  it("returns error when updatedAt is provided without createdAt", () => {
    const space = createSpaceToCreate({
      createdAt: null,
      updatedAt: CREATED_AT,
    });

    expect(SpacesValidator.toCreate(space)).toStrictEqual({
      error: "Cannot specify updatedAt without createdAt",
    });
  });

  it("allows both createdAt and updatedAt to be provided", () => {
    const space = createSpaceToCreate({
      updatedAt: CREATED_AT,
    });

    expect(SpacesValidator.toCreate(space)).toStrictEqual({
      data: space,
    });
  });
});
