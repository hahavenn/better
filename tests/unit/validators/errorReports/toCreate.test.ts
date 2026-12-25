/**
 * Tests for error-reports.
 *
 * @module-tag error-reports
 */
import { describe, expect, it } from "vitest";

import { MAX_ACTION_LOG_ENTRIES } from "~~/shared/constants/errorReports.js";

import ErrorReportsValidator from "~~/shared/validators/errorReports/index.js";

const ACTION = {
  baseSettings: '{"deleteRequiresPassword":false,"pinned":false}',
  createdAt: "2026-10-06T12:34:56.789Z",
  route: "/en",
  settings: "",
  target: "space.open",
  spaceType: "notes",
};

const createReport = (overrides: Record<string, unknown> = {}) => ({
  actions: [
    ACTION,
  ],
  description: "Something went wrong",
  route: "/en",
  screen: {
    devicePixelRatio: 1,
    height: 1080,
    width: 1920,
  },
  ...overrides,
});

describe("ErrorReportsValidator.toCreate", () => {
  it("returns normalized valid report data", () => {
    expect(
      ErrorReportsValidator.toCreate(
        createReport({
          description: "  Something went wrong  ",
        }),
      ),
    ).toEqual({
      data: createReport(),
    });
  });

  it("allows an empty action array", () => {
    const report = createReport({
      actions: [],
    });
    expect(ErrorReportsValidator.toCreate(report)).toEqual({
      data: report,
    });
  });

  it("accepts settings through the space type schema registry", () => {
    const report = createReport({
      actions: [
        {
          ...ACTION,
          settings:
            '{"defaultExpanded":true,"deleteNoteItemsWithoutConfirm":false,"deleteNotesWithoutConfirm":false,"progressBar":false}',
        },
      ],
    });

    expect(ErrorReportsValidator.toCreate(report)).toEqual({
      data: report,
    });
  });

  it("rejects more than the latest action limit", () => {
    const result = ErrorReportsValidator.toCreate(
      createReport({
        actions: Array.from(
          {
            length: MAX_ACTION_LOG_ENTRIES + 1,
          },
          () => ACTION,
        ),
      }),
    );
    expect(result).toEqual({
      error: expect.any(String),
    });
  });

  it.each([
    [
      "unexpected report field",
      {
        unexpected: true,
      },
    ],
    [
      "empty description",
      {
        description: "  ",
      },
    ],
    [
      "invalid screen",
      {
        screen: {
          devicePixelRatio: 0,
          height: 0,
          width: 0,
        },
      },
    ],
    [
      "invalid action timestamp",
      {
        actions: [
          {
            ...ACTION,
            createdAt: "2026-10-06",
          },
        ],
      },
    ],
    [
      "route query",
      {
        route: "/en?secret=value",
      },
    ],
    [
      "route entity id",
      {
        route: "/en/spaces/3fa85f64-5717-4562-b3fc-2c963f66afa6",
      },
    ],
    [
      "captured id",
      {
        actions: [
          {
            ...ACTION,
            spaceId: "forbidden",
          },
        ],
      },
    ],
    [
      "captured id inside settings snapshot",
      {
        actions: [
          {
            ...ACTION,
            baseSettings:
              '{"deleteRequiresPassword":false,"pinned":false,"spaceId":"forbidden"}',
          },
        ],
      },
    ],
    [
      "settings without a space type",
      {
        actions: [
          {
            ...ACTION,
            settings:
              '{"defaultExpanded":true,"deleteNoteItemsWithoutConfirm":false,"deleteNotesWithoutConfirm":false,"progressBar":false}',
            spaceType: null,
          },
        ],
      },
    ],
    [
      "malformed settings JSON",
      {
        actions: [
          {
            ...ACTION,
            settings: "{",
          },
        ],
      },
    ],
    [
      "settings rejected by the registered schema",
      {
        actions: [
          {
            ...ACTION,
            settings: '{"progressBar":"yes"}',
          },
        ],
      },
    ],
  ])("rejects %s", (_name, overrides) => {
    expect(ErrorReportsValidator.toCreate(createReport(overrides))).toEqual({
      error: expect.any(String),
    });
  });
});

it("accepts suggestions but rejects client-selected workflow status", () => {
  const suggestion = createReport({
    type: "suggestion",
  });
  expect(ErrorReportsValidator.toCreate(suggestion)).toEqual({
    data: suggestion,
  });
  expect(
    ErrorReportsValidator.toCreate({
      ...suggestion,
      status: "resolved",
    }).error,
  ).toBeDefined();
});
