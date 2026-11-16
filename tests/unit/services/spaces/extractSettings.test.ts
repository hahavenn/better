/**
 * Tests for spaces.
 *
 * @module-tag spaces
 */
import { describe, expect, it } from "vitest";

import type { DbNotesSettings } from "~~/server/types/spaces/settings/notes.js";

import extractSettings from "~~/server/services/spaces/__extractSettings.js";

describe("spaces service extractSettings", () => {
  it("returns all settings fields except the service spaceId key", () => {
    const settings: DbNotesSettings = {
      defaultExpanded: false,
      deleteNoteItemsWithoutConfirm: false,
      deleteNotesWithoutConfirm: true,
      progressBar: true,
      spaceId: "space-id",
    };

    expect(extractSettings(settings)).toStrictEqual({
      defaultExpanded: false,
      deleteNoteItemsWithoutConfirm: false,
      deleteNotesWithoutConfirm: true,
      progressBar: true,
    });
  });

  it("returns an empty object for a settings row without settings fields", () => {
    const settings = {
      spaceId: "space-id",
    } as DbNotesSettings;

    expect(extractSettings(settings)).toStrictEqual({});
  });
});
