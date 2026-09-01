import { describe, expect, it } from "vitest";

import WorkspacesValidator from "~~/shared/validators/workspaces/index.js";

const VALID_WORKSPACE_ID = "0b9287fc-6fab-4d05-a30d-259fc7b7e98d";

describe("WorkspacesValidator.id", () => {
  it("returns validated workspace id", () => {
    expect(WorkspacesValidator.id(VALID_WORKSPACE_ID)).toStrictEqual({
      data: VALID_WORKSPACE_ID,
    });
  });

  it.each([
    [
      "undefined",
      undefined,
    ],
    [
      "null",
      null,
    ],
    [
      "string",
      "not-a-uuid",
    ],
    [
      "number",
      5,
    ],
    [
      "boolean",
      true,
    ],
    [
      "object",
      {},
    ],
  ])("returns error for %s", (_name, value) => {
    expect(WorkspacesValidator.id(value)).toStrictEqual({
      error: expect.any(String),
    });
  });

  it("returns schema error message for non-uuid string", () => {
    expect(WorkspacesValidator.id("not-a-uuid")).toStrictEqual({
      error: "Workspace's id must be uuid v4 string",
    });
  });

  it("returns error for uuid of wrong version", () => {
    expect(
      WorkspacesValidator.id("3fa85f64-5717-1562-b3fc-2c963f66afa6"),
    ).toStrictEqual({
      error: "Workspace's id must be uuid v4 string",
    });
  });
});
