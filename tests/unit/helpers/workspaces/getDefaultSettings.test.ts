import { describe, expect, it } from "vitest";

import type { WorkspaceType } from "~~/shared/types/workspaces/core.js";

import WorkspacesHelper from "~~/shared/helpers/workspaces/index.js";

describe("WorkspacesHelper.getDefaultSettings", () => {
  it("returns default settings for type with settings", () => {
    expect(WorkspacesHelper.getDefaultSettings("notes")).toStrictEqual({
      defaultExpanded: true,
      deleteNoteValuesWithoutConfirm: false,
      deleteNotesWithoutConfirm: false,
      progressBar: false,
    });
  });

  it("returns null for unknown type", () => {
    expect(
      WorkspacesHelper.getDefaultSettings("unknown" as WorkspaceType),
    ).toBe(null);
  });
});
