/**
 * Complete profile input contracts.
 *
 * @module-tag profile
 */
import { afterEach, describe, expect, it, vi } from "vitest";

import { DEFAULT_PROFILE } from "~~/shared/constants/profile.js";

import createBaseData from "~~/tests/helpers/userProfiles/__createBaseData.js";

import ProfileValidator from "~~/shared/validators/profile/index.js";

describe("profile validator", () => {
  afterEach(() => vi.useRealTimers());

  it("accepts complete defaults with stable null/list keys", () => {
    expect(
      ProfileValidator.profile(structuredClone(DEFAULT_PROFILE)),
    ).toMatchObject({
      success: true,
      data: DEFAULT_PROFILE,
    });
  });

  it("normalizes names and optional blank text without splitting fullname", () => {
    const data = createBaseData({
      fullname: "  Alex Middle Example  ",
      about: " \n ",
      emails: [
        {
          label: "  ",
          value: " anything ",
        },
      ],
    });
    expect(ProfileValidator.profile(data)).toMatchObject({
      success: true,
      data: {
        fullname: "Alex Middle Example",
        about: null,
        emails: [
          {
            label: null,
            value: "anything",
          },
        ],
      },
    });
  });

  it.each([
    "emails",
    "phones",
    "links",
  ] as const)(
    "drops blank %s values while preserving arbitrary values and order",
    (kind) => {
      const entries = [
        {
          label: "Label only",
          value: "",
        },
        {
          label: null,
          value: " \n\t ",
        },
        {
          label: "First",
          value: " no format required ",
        },
        {
          label: null,
          value: "x".repeat(12_000),
        },
      ];
      expect(
        ProfileValidator.profile({
          ...createBaseData(),
          [kind]: entries,
        }),
      ).toMatchObject({
        success: true,
        data: {
          [kind]: [
            {
              label: "First",
              value: "no format required",
            },
            entries[3],
          ],
        },
      });
      expect(
        ProfileValidator.profile({
          ...createBaseData(),
          [kind]: entries.slice(0, 2),
        }),
      ).toMatchObject({
        success: true,
        data: {
          [kind]: [],
        },
      });
    },
  );

  it.each([
    "emails",
    "phones",
    "links",
  ] as const)(
    "retains %s list and label limits and strict entry types",
    (kind) => {
      for (const entries of [
        Array.from(
          {
            length: 11,
          },
          () => ({
            label: null,
            value: "x",
          }),
        ),
        [
          {
            label: "x".repeat(81),
            value: "x",
          },
        ],
        [
          {
            label: null,
            value: 42,
          },
        ],
        [
          {
            label: null,
            value: "x",
            extra: true,
          },
        ],
      ]) {
        expect(
          ProfileValidator.profile({
            ...createBaseData(),
            [kind]: entries,
          }).success,
        ).toBe(false);
      }
      expect(
        ProfileValidator.profile({
          ...createBaseData(),
          [kind]: Array.from(
            {
              length: 10,
            },
            () => ({
              label: "x".repeat(80),
              value: "x",
            }),
          ),
        }).success,
      ).toBe(true);
    },
  );

  it("accepts a calendar day through today, including leap days", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-11-17T00:00:00.000Z"));
    for (const birthDate of [
      "0001-01-01",
      "2000-02-29",
      "2026-11-17",
      null,
    ]) {
      expect(
        ProfileValidator.profile(
          createBaseData({
            birthDate,
          }),
        ).success,
      ).toBe(true);
    }
    for (const birthDate of [
      "0000-01-01",
      "2001-02-29",
      "2026-11-18",
      "2000-02-29T00:00:00.000Z",
    ]) {
      expect(
        ProfileValidator.profile({
          ...createBaseData(),
          birthDate,
        }).success,
      ).toBe(false);
    }
  });

  it("accepts only the three gender states", () => {
    for (const gender of [
      null,
      "male",
      "female",
    ] as const) {
      expect(
        ProfileValidator.profile(
          createBaseData({
            gender,
          }),
        ).success,
      ).toBe(true);
    }
    for (const gender of [
      "other",
      "",
      true,
    ]) {
      expect(
        ProfileValidator.profile({
          ...createBaseData(),
          gender,
        }).success,
      ).toBe(false);
    }
  });

  it("bounds biography/fullname and rejects partial or extra properties", () => {
    expect(
      ProfileValidator.profile(
        createBaseData({
          fullname: "x".repeat(200),
          about: "x".repeat(2000),
        }),
      ).success,
    ).toBe(true);
    for (const data of [
      createBaseData({
        fullname: "x".repeat(201),
      }),
      createBaseData({
        about: "x".repeat(2001),
      }),
      {},
      [],
      null,
      {
        ...createBaseData(),
        userId: "other-user",
      },
    ]) {
      expect(ProfileValidator.profile(data).success).toBe(false);
    }
    for (const key of Object.keys(DEFAULT_PROFILE)) {
      const data: Record<string, unknown> = createBaseData();
      delete data[key];
      expect(ProfileValidator.profile(data).success).toBe(false);
    }
  });
});
