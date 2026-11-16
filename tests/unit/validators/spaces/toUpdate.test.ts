import { describe, expect, it } from "vitest";

import type { SpaceType } from "~~/shared/types/spaces/core.js";

import SpacesValidator from "~~/shared/validators/spaces/index.js";

describe("SpacesValidator.toUpdate", () => {
  it("returns validated data for correct space to update", {
    tags: [
      "spaces",
    ],
  }, () => {
    const toUpdate = {
      name: "Updated name",
    };

    expect(SpacesValidator.toUpdate(toUpdate, "notes")).toStrictEqual({
      data: toUpdate,
    });
  });

  it("allows updating all updatable fields", {
    tags: [
      "space/notes",
    ],
  }, () => {
    const toUpdate = {
      baseSettings: {
        pinned: true,
      },
      description: "Updated description",
      name: "Updated name",
      settings: {
        defaultExpanded: false,
        deleteNoteItemsWithoutConfirm: true,
        deleteNotesWithoutConfirm: false,
        progressBar: true,
      },
      updatedAt: "2026-09-01T00:00:00.000Z",
    };

    expect(SpacesValidator.toUpdate(toUpdate, "notes")).toStrictEqual({
      data: toUpdate,
    });
  });

  it("allows updating baseSettings only", {
    tags: [
      "spaces",
    ],
  }, () => {
    const toUpdate = {
      baseSettings: {
        pinned: true,
      },
    };

    expect(SpacesValidator.toUpdate(toUpdate, "notes")).toStrictEqual({
      data: toUpdate,
    });
  });

  it("returns error for invalid baseSettings", {
    tags: [
      "spaces",
    ],
  }, () => {
    expect(
      SpacesValidator.toUpdate(
        {
          baseSettings: {
            pinned: "yes",
          },
        },
        "notes",
      ),
    ).toStrictEqual({
      error: "Space pinned must be boolean",
    });
  });

  it("returns error for unknown fields inside baseSettings (strict schema)", {
    tags: [
      "spaces",
    ],
  }, () => {
    expect(
      SpacesValidator.toUpdate(
        {
          baseSettings: {
            unknown: "field",
          },
        },
        "notes",
      ),
    ).toStrictEqual({
      error: expect.any(String),
    });
  });

  it("rejects deletion protection in the general update contract", {
    tags: [
      "spaces",
    ],
  }, () => {
    expect(
      SpacesValidator.toUpdate(
        {
          baseSettings: {
            deleteRequiresPassword: true,
          },
        },
        "notes",
      ),
    ).toStrictEqual({
      error: expect.any(String),
    });
  });

  it("returns first schema issue message for invalid data", {
    tags: [
      "space/notes",
    ],
  }, () => {
    expect(
      SpacesValidator.toUpdate(
        {
          settings: {
            progressBar: "yes",
          },
        },
        "notes",
      ),
    ).toStrictEqual({
      error: expect.any(String),
    });
  });

  it("returns error for unknown fields inside settings (strict schema)", {
    tags: [
      "spaces",
    ],
  }, () => {
    expect(
      SpacesValidator.toUpdate(
        {
          settings: {
            unknown: "field",
          },
        },
        "notes",
      ),
    ).toStrictEqual({
      error: expect.any(String),
    });
  });

  it("returns error when settings is null for a type with settings", {
    tags: [
      "spaces",
    ],
  }, () => {
    expect(
      SpacesValidator.toUpdate(
        {
          settings: null,
        },
        "notes",
      ),
    ).toStrictEqual({
      error: expect.any(String),
    });
  });

  it("returns error for unknown fields (strict schema)", {
    tags: [
      "spaces",
    ],
  }, () => {
    expect(
      SpacesValidator.toUpdate(
        {
          unknown: "field",
        },
        "notes",
      ),
    ).toStrictEqual({
      error: expect.any(String),
    });
  });

  it("returns error for empty update data", {
    tags: [
      "spaces",
    ],
  }, () => {
    expect(SpacesValidator.toUpdate({}, "notes")).toStrictEqual({
      error: "No data to update",
    });
  });

  it("allows base fields update for a space type without settings map entry", {
    tags: [
      "spaces",
    ],
  }, () => {
    // A type may come from the database without a settings map entry —
    // it simply has no settings, base fields stay updatable
    const typeWithoutSettings = "kanban" as SpaceType;

    expect(
      SpacesValidator.toUpdate(
        {
          name: "Updated name",
        },
        typeWithoutSettings,
      ),
    ).toStrictEqual({
      data: {
        name: "Updated name",
      },
    });
  });

  it("returns error when settings is passed for a type without settings", {
    tags: [
      "spaces",
    ],
  }, () => {
    const typeWithoutSettings = "kanban" as SpaceType;

    expect(
      SpacesValidator.toUpdate(
        {
          settings: {
            progressBar: true,
          },
        },
        typeWithoutSettings,
      ),
    ).toStrictEqual({
      error: "Space type has no settings",
    });
  });
});
