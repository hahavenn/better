import { describe, expect, it } from "vitest";

import spaceTypesOptions from "~~/app/constants/spaces/typesOptions.js";
import { SPACE_TYPES } from "~~/shared/constants/spaces/types.js";

describe("spaceTypesOptions", () => {
  it("offers Passwords with its key icon in both locales", {
    tags: [
      "space/passwords",
    ],
  }, () => {
    for (const [locale, name] of [
      [
        "en",
        "Passwords",
      ],
      [
        "ru",
        "Пароли",
      ],
    ] as const) {
      expect(
        spaceTypesOptions(locale).find(
          (option) => option.type === SPACE_TYPES.PASSWORDS,
        ),
      ).toMatchObject({
        name,
        icon: "key",
      });
    }
  });
  it("returns an option for every space type", {
    tags: [
      "spaces",
    ],
  }, () => {
    const options = spaceTypesOptions("en");

    expect(options.map((option) => option.type)).toStrictEqual(
      Object.values(SPACE_TYPES),
    );
  });

  it("returns names for en locale", {
    tags: [
      "space/notes",
    ],
  }, () => {
    const options = spaceTypesOptions("en");

    expect(
      options.find((option) => option.type === SPACE_TYPES.NOTES),
    ).toMatchObject({
      name: "Notes",
    });
  });

  it("returns names for ru locale", {
    tags: [
      "space/notes",
    ],
  }, () => {
    const options = spaceTypesOptions("ru");

    expect(
      options.find((option) => option.type === SPACE_TYPES.NOTES),
    ).toMatchObject({
      name: "Заметки",
    });
  });

  it("returns icons for types that have one", {
    tags: [
      "space/notes",
    ],
  }, () => {
    const options = spaceTypesOptions("en");

    expect(
      options.find((option) => option.type === SPACE_TYPES.NOTES),
    ).toMatchObject({
      icon: "notes",
    });
  });

  it("falls back to en for unknown locale", {
    tags: [
      "spaces",
    ],
  }, () => {
    const options = spaceTypesOptions("fr");

    expect(
      options.find((option) => option.type === SPACE_TYPES.NOTES),
    ).toMatchObject({
      name: "Notes",
    });
  });
});
