/**
 * Tests for files.
 *
 * @module-tag files
 */
import { describe, expect, it } from "vitest";

import createBaseData from "~~/tests/helpers/files/__createBaseData.js";

import FilesValidator from "~~/shared/validators/files/index.js";

describe("FilesValidator.toCreateUploads", () => {
  it("accepts empty originals and safe integer sizes without a product quota", () => {
    const body = {
      files: [
        createBaseData({
          size: 0,
        }),
        createBaseData({
          size: Number.MAX_SAFE_INTEGER,
        }),
      ],
    };
    expect(FilesValidator.toCreateUploads(body)).toEqual({
      data: body,
    });
  });

  it.each([
    {
      size: -1,
    },
    {
      size: 1.5,
    },
    {
      size: Number.MAX_SAFE_INTEGER + 1,
    },
    {
      name: "",
    },
    {
      name: "a".repeat(1025),
    },
    {
      mime: "IMAGE/PNG",
    },
    {
      mime: "text/html\r\nInjected:yes",
    },
    {
      id: "../outside",
    },
  ])("rejects invalid descriptor %j", (override) => {
    expect(
      FilesValidator.toCreateUploads({
        files: [
          createBaseData(override),
        ],
      }),
    ).toEqual({
      error: expect.any(String),
    });
  });

  it("rejects duplicate IDs, empty batches and client-owned routing fields", () => {
    const file = createBaseData();
    for (const body of [
      {
        files: [],
      },
      {
        files: [
          file,
          file,
        ],
      },
      {
        files: [
          file,
        ],
        consumer: "notes",
      },
      {
        files: [
          {
            ...file,
            userId: "other",
          },
        ],
      },
    ]) {
      expect(FilesValidator.toCreateUploads(body)).toEqual({
        error: expect.any(String),
      });
    }
  });
});
