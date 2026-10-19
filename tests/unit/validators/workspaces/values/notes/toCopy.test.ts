import { describe, expect, it } from "vitest";

import NotesValidator from "~~/shared/validators/workspaces/values/notes/index.js";

const TARGET_WORKSPACE_ID = "0b9287fc-6fab-4d05-a30d-259fc7b7e98d";

describe("NotesValidator.toCopy", () => {
  it("returns validated data for a correct target workspace", () => {
    expect(
      NotesValidator.toCopy({
        targetWorkspaceId: TARGET_WORKSPACE_ID,
      }),
    ).toStrictEqual({
      data: {
        targetWorkspaceId: TARGET_WORKSPACE_ID,
      },
    });
  });

  it.each([
    [
      "invalid uuid",
      {
        targetWorkspaceId: "not-a-uuid",
      },
    ],
    [
      "missing target",
      {},
    ],
    [
      "unexpected property",
      {
        targetWorkspaceId: TARGET_WORKSPACE_ID,
        unexpected: true,
      },
    ],
    [
      "non-object body",
      "workspace",
    ],
  ])("returns an error for %s", (_name, body) => {
    expect(NotesValidator.toCopy(body)).toStrictEqual({
      error: expect.any(String),
    });
  });
});
