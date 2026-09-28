import { describe, expect, it } from "vitest";

import type { DbNotesSettings } from "~~/server/types/workspaces/settings/notes.js";

import extractSettings from "~~/server/services/workspaces/__extractSettings.js";

describe("workspaces service extractSettings", () => {
  it("returns all settings fields except the service workspaceId key", () => {
    const settings: DbNotesSettings = {
      progressBar: true,
      defaultExpanded: false,
      deleteWithoutConfirm: true,
      workspaceId: "workspace-id",
    };

    expect(extractSettings(settings)).toStrictEqual({
      progressBar: true,
      defaultExpanded: false,
      deleteWithoutConfirm: true,
    });
  });

  it("returns an empty object for a settings row without settings fields", () => {
    const settings = {
      workspaceId: "workspace-id",
    } as DbNotesSettings;

    expect(extractSettings(settings)).toStrictEqual({});
  });
});
