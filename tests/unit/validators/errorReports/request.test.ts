/**
 * Tests for error-reports and files.
 *
 * @module-tag error-reports
 * @module-tag files
 */
import { describe, expect, it } from "vitest";

import {
  ERROR_REPORT_FILE_TOO_LARGE,
  MAX_ERROR_REPORT_FILE_BYTES,
} from "~~/shared/constants/errorReports.js";

import Validator from "~~/shared/validators/errorReports/index.js";

const REPORT = {
  actions: [],
  description: "Problem",
  route: "/en",
  screen: {
    width: 1920,
    height: 1080,
    devicePixelRatio: 1,
  },
};

function form(count = 1) {
  const body = new FormData();
  body.append("report", JSON.stringify(REPORT));
  for (let index = 0; index < count; index++) {
    body.append(
      "files",
      new File(
        [
          "example",
        ],
        `evidence-${index}.txt`,
        {
          type: "text/plain",
        },
      ),
    );
  }
  return body;
}

describe("ErrorReportsValidator.request", () => {
  it("preserves JSON requests and accepts zero or ten multipart files", () => {
    expect(Validator.request(REPORT)).toEqual({
      data: {
        report: REPORT,
        attachments: [],
      },
    });
    expect(Validator.request(form(0)).data?.attachments).toEqual([]);
    const body = form(10);
    expect(Validator.request(body).data).toEqual({
      report: REPORT,
      attachments: body.getAll("files"),
    });
  });
  it("accepts empty originals and a missing MIME type", () => {
    const body = form(0);
    body.append("files", new File([], "empty.log"));
    expect(Validator.request(body).data?.attachments[0]?.size).toBe(0);
  });
  it("checks the exact per-file byte boundary", () => {
    const body = form(0);
    body.append(
      "files",
      new File(
        [
          new Uint8Array(MAX_ERROR_REPORT_FILE_BYTES),
        ],
        "boundary.bin",
      ),
    );
    expect(Validator.request(body).data?.attachments).toHaveLength(1);
    body.set(
      "files",
      new File(
        [
          new Uint8Array(MAX_ERROR_REPORT_FILE_BYTES + 1),
        ],
        "large.bin",
      ),
    );
    expect(Validator.request(body)).toEqual({
      error: ERROR_REPORT_FILE_TOO_LARGE,
    });
  });
  it.each([
    "missing",
    "duplicate",
    "file-report",
    "invalid-json",
    "unknown",
    "text-file",
    "too-many",
    "invalid-report",
    "invalid-name",
  ])("rejects %s", (kind) => {
    const body = form(kind === "too-many" ? 11 : 1);
    if (kind === "missing") {
      body.delete("report");
    }
    if (kind === "duplicate") {
      body.append("report", JSON.stringify(REPORT));
    }
    if (kind === "file-report") {
      body.set(
        "report",
        new File(
          [
            "{}",
          ],
          "report.json",
        ),
      );
    }
    if (kind === "invalid-json") {
      body.set("report", "{");
    }
    if (kind === "unknown") {
      body.append("extra", "value");
    }
    if (kind === "text-file") {
      body.append("files", "file text");
    }
    if (kind === "invalid-report") {
      body.set(
        "report",
        JSON.stringify({
          ...REPORT,
          description: " ",
        }),
      );
    }
    if (kind === "invalid-name") {
      body.set(
        "files",
        new File(
          [
            "x",
          ],
          "a".repeat(1025),
        ),
      );
    }
    expect(Validator.request(body)).toEqual({
      error: expect.any(String),
    });
  });
});
