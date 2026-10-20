import { describe, expect, it } from "vitest";

import type { DbNotesSettings } from "~~/server/types/workspaces/settings/notes.js";

import extractSettings from "~~/server/services/workspaces/__extractSettings.js";

describe("workspaces service extractSettings", () => {
  it("returns all settings fields except the service workspaceId key", () => {
    const settings: DbNotesSettings = {
      defaultExpanded: false,
      deleteNoteValuesWithoutConfirm: false,
      deleteNotesWithoutConfirm: true,
      progressBar: true,
      workspaceId: "workspace-id",
    };

    expect(extractSettings(settings)).toStrictEqual({
      defaultExpanded: false,
      deleteNoteValuesWithoutConfirm: false,
      deleteNotesWithoutConfirm: true,
      progressBar: true,
    });
  });

  it("returns an empty object for a settings row without settings fields", () => {
    const settings = {
      workspaceId: "workspace-id",
    } as DbNotesSettings;

    expect(extractSettings(settings)).toStrictEqual({});
  });
});
