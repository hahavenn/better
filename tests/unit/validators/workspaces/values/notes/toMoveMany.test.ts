import { describe, expect, it } from "vitest";

import NotesValidator from "~~/shared/validators/workspaces/values/notes/index.js";

const FIRST_NOTE_ID = "f47ac10b-58cc-4372-a567-0e02b2c3d479";
const SECOND_NOTE_ID = "a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11";
const TARGET_WORKSPACE_ID = "c56a4180-65aa-42ec-a945-5fd21dec0538";

describe("NotesValidator.toMoveMany", () => {
  it("returns validated unique note ids and target workspace", () => {
    expect(
      NotesValidator.toMoveMany({
        noteIds: [
          FIRST_NOTE_ID,
          SECOND_NOTE_ID,
        ],
        targetWorkspaceId: TARGET_WORKSPACE_ID,
      }),
    ).toStrictEqual({
      data: {
        noteIds: [
          FIRST_NOTE_ID,
          SECOND_NOTE_ID,
        ],
        targetWorkspaceId: TARGET_WORKSPACE_ID,
      },
    });
  });

  it.each([
    [
      "undefined",
      undefined,
    ],
    [
      "empty ids",
      {
        noteIds: [],
        targetWorkspaceId: TARGET_WORKSPACE_ID,
      },
    ],
    [
      "invalid id",
      {
        noteIds: [
          "invalid-id",
        ],
        targetWorkspaceId: TARGET_WORKSPACE_ID,
      },
    ],
    [
      "duplicate ids",
      {
        noteIds: [
          FIRST_NOTE_ID,
          FIRST_NOTE_ID,
        ],
        targetWorkspaceId: TARGET_WORKSPACE_ID,
      },
    ],
    [
      "missing target",
      {
        noteIds: [
          FIRST_NOTE_ID,
        ],
      },
    ],
    [
      "invalid target",
      {
        noteIds: [
          FIRST_NOTE_ID,
        ],
        targetWorkspaceId: "invalid-id",
      },
    ],
    [
      "unexpected property",
      {
        noteIds: [
          FIRST_NOTE_ID,
        ],
        targetWorkspaceId: TARGET_WORKSPACE_ID,
        unexpected: true,
      },
    ],
  ])("returns error for %s", (_name, value) => {
    expect(NotesValidator.toMoveMany(value)).toStrictEqual({
      error: expect.any(String),
    });
  });
});
