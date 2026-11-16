import { describe, expect, it } from "vitest";

import type { SpaceType } from "~~/shared/types/spaces/core.js";

import SpacesHelper from "~~/shared/helpers/spaces/index.js";

describe("SpacesHelper.getDefaultSettings", () => {
  it("returns default settings for type with settings", {
    tags: [
      "space/notes",
    ],
  }, () => {
    expect(SpacesHelper.getDefaultSettings("notes")).toStrictEqual({
      defaultExpanded: true,
      deleteNoteItemsWithoutConfirm: false,
      deleteNotesWithoutConfirm: false,
      progressBar: false,
    });
  });

  it("returns null for unknown type", {
    tags: [
      "spaces",
    ],
  }, () => {
    expect(SpacesHelper.getDefaultSettings("unknown" as SpaceType)).toBe(null);
  });
});
