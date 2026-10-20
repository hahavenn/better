import { describe, expect, it } from "vitest";

import NotesValuesValidator from "~~/shared/validators/workspaces/values/notes/values/notesValues/index.js";

const VALID = {
  targetWorkspaceId: "9dde9c41-1ace-4534-925f-e18badd7a5ce",
  targetNoteId: "2c1f7a72-3e42-4e51-9d1a-4b7c0f1c2a31",
};

describe("NotesValuesValidator.toCopy", () => {
  it("returns validated target ids", () => {
    expect(NotesValuesValidator.toCopy(VALID)).toStrictEqual({
      data: VALID,
    });
  });

  it.each([
    {},
    {
      ...VALID,
      targetNoteId: null,
    },
    {
      ...VALID,
      targetNoteId: "invalid",
    },
    {
      ...VALID,
      targetWorkspaceId: "invalid",
    },
    {
      ...VALID,
      extra: true,
    },
  ])("rejects invalid copy data %#", (body) => {
    expect(NotesValuesValidator.toCopy(body)).toHaveProperty("error");
  });
});
