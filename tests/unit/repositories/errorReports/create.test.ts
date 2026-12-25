/**
 * Tests for error-reports.
 *
 * @module-tag error-reports
 */
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { DbErrorReport } from "~~/server/types/errorReport.js";

import CustomError from "~~/shared/helpers/error/customError.js";
import __createPostgreSQLError from "~~/tests/helpers/repositories/__createPostgreSQLError.js";
import {
  dbMock,
  loggerMock,
} from "~~/tests/helpers/repositories/__mockImports.js";

import create from "~~/server/repositories/errorReports/__create.js";

const REPORT: DbErrorReport = {
  id: "report-id",

  description: "Problem",
  type: "error",
  status: "new",
  route: "/en",
  value: "[]",

  devicePixelRatio: 1,
  screenHeight: 1080,
  screenWidth: 1920,

  createdAt: "2026-10-06T12:34:56.789Z",
};

describe("error reports repository create", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns retry error on 40001", async () => {
    dbMock.insert.mockImplementation(() => ({
      values: () => ({
        returning: () => Promise.reject(__createPostgreSQLError("40001")),
      }),
    }));

    expect(await create(REPORT)).toEqual({
      error: {
        code: CustomError.codes.RETRY,
        message: "Try again later",
      },
    });
    expect(loggerMock).not.toHaveBeenCalled();
  });

  it("logs and returns fatal error for an unexpected failure", async () => {
    const error = new Error("failure");
    dbMock.insert.mockImplementation(() => ({
      values: () => ({
        returning: () => Promise.reject(error),
      }),
    }));

    expect(await create(REPORT)).toEqual({
      error: {
        code: CustomError.codes.FATAL,
        message: "Fatal",
      },
    });
    expect(loggerMock).toHaveBeenCalledWith(error);
  });
  it("maps transaction failure without claiming publication succeeded", {
    tags: [
      "files",
    ],
  }, async () => {
    dbMock.transaction.mockRejectedValue(__createPostgreSQLError("40001"));
    expect(
      await create(REPORT, [
        {
          id: "file",
          mime: "text/plain",
          name: "log.txt",
          size: 1,
          reportId: REPORT.id,
          createdAt: REPORT.createdAt,
        },
      ]),
    ).toEqual({
      error: {
        code: "retry",
        message: "Try again later",
      },
    });
  });
  it.each([
    false,
    true,
  ])(
    "preserves the fatal detail for an empty report result (attachments: %s)",
    {
      tags: [
        "files",
      ],
    },
    async (withAttachments) => {
      const insert = vi.fn(() => ({
        values: () => ({
          returning: () => Promise.resolve([]),
        }),
      }));
      dbMock.insert.mockImplementation(insert);
      dbMock.transaction.mockImplementation(
        async (run) =>
          await run({
            insert,
          }),
      );

      expect(
        await create(
          REPORT,
          withAttachments
            ? [
                {
                  id: "file",
                  mime: "text/plain",
                  name: "log.txt",
                  size: 1,
                  reportId: REPORT.id,
                  createdAt: REPORT.createdAt,
                },
              ]
            : [],
        ),
      ).toEqual({
        error: {
          code: CustomError.codes.FATAL,
          message: "Unknown error when creating error report",
        },
      });
      expect(insert).toHaveBeenCalledTimes(1);
      expect(loggerMock).not.toHaveBeenCalled();
    },
  );
});
