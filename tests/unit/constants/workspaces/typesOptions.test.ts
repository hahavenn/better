import { describe, expect, it } from "vitest";

import workspaceTypesOptions from "~~/app/constants/workspaces/typesOptions.js";
import { WORKSPACE_TYPES } from "~~/shared/constants/workspaces/types.js";

describe("workspaceTypesOptions", () => {
  it("returns an option for every workspace type", () => {
    const options = workspaceTypesOptions("en");

    expect(options.map((option) => option.type)).toStrictEqual(
      Object.values(WORKSPACE_TYPES),
    );
  });

  it("returns names for en locale", () => {
    const options = workspaceTypesOptions("en");

    expect(
      options.find((option) => option.type === WORKSPACE_TYPES.NOTES),
    ).toMatchObject({
      name: "Notes",
    });
  });

  it("returns names for ru locale", () => {
    const options = workspaceTypesOptions("ru");

    expect(
      options.find((option) => option.type === WORKSPACE_TYPES.NOTES),
    ).toMatchObject({
      name: "Заметки",
    });
  });

  it("returns icons for types that have one", () => {
    const options = workspaceTypesOptions("en");

    expect(
      options.find((option) => option.type === WORKSPACE_TYPES.NOTES),
    ).toMatchObject({
      icon: "notes",
    });
  });

  it("falls back to en for unknown locale", () => {
    const options = workspaceTypesOptions("fr");

    expect(
      options.find((option) => option.type === WORKSPACE_TYPES.NOTES),
    ).toMatchObject({
      name: "Notes",
    });
  });
});
