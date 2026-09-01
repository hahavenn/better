import { describe, expect, it } from "vitest";

import WorkspacesHelper from "~~/shared/helpers/workspaces/index.js";

describe("WorkspacesHelper.getType", () => {
  it("returns workspace type for workspace with valid type", () => {
    expect(
      WorkspacesHelper.getType({
        type: "notes",
      }),
    ).toBe("notes");
  });

  it("returns null for workspace with unknown type", () => {
    expect(
      WorkspacesHelper.getType({
        type: "unknown",
      }),
    ).toBe(null);
  });

  it("returns null for workspace without type", () => {
    expect(WorkspacesHelper.getType({})).toBe(null);
  });

  it.each([
    [
      "number",
      5,
    ],
    [
      "boolean",
      true,
    ],
    [
      "null",
      null,
    ],
    [
      "object",
      {
        nested: true,
      },
    ],
  ])("returns null when type is %s", (_name, type) => {
    expect(
      WorkspacesHelper.getType({
        type,
      }),
    ).toBe(null);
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
      "notes workspace",
    ],
    [
      "number",
      5,
    ],
    [
      "boolean",
      true,
    ],
  ])("returns null for %s as workspace", (_name, workspace) => {
    expect(WorkspacesHelper.getType(workspace)).toBe(null);
  });
});
