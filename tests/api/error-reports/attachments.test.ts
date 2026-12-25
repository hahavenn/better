/**
 * Tests for error-reports and files.
 *
 * @module-tag error-reports
 * @module-tag files
 */
import { readdir, readFile, stat, utimes } from "node:fs/promises";
import { resolve } from "node:path";
import { eq } from "drizzle-orm";
import { v4 } from "uuid";
import { describe, expect, it, vi } from "vitest";

import type { ErrorReportToCreate } from "~~/shared/types/errorReports.js";

import { MAX_ERROR_REPORT_METADATA_BYTES } from "~~/server/constants/errorReports.js";
import {
  ERROR_REPORTS_ENDPOINT,
  MAX_ERROR_REPORT_FILE_BYTES,
} from "~~/shared/constants/errorReports.js";

import ApiHelper from "~~/tests/helpers/api/index.js";
import UsersHelper from "~~/tests/helpers/users/index.js";

import { errorReportAttachmentsTable } from "~~/server/db/schemas/errorReportAttachments.js";
import { errorReportsTable } from "~~/server/db/schemas/errorReports.js";

import db from "~~/server/db/index.js";
import ReportsRepository from "~~/server/repositories/errorReports/index.js";

import ReportsService from "~~/server/services/errorReports/index.js";

vi.mock("#imports", async () => ({
  logger: vi.fn(),
  withDbRetry: (run: () => Promise<unknown>) => run(),
  isPostgreSQLError: (
    await import("~~/server/utils/typeGuards/isPostgreSQLError.js")
  ).default,
}));

function report(): ErrorReportToCreate {
  return {
    actions: [],
    description: `Report ${v4()}`,
    route: "/en",
    screen: {
      width: 1920,
      height: 1080,
      devicePixelRatio: 1,
    },
  };
}
function form(data: ErrorReportToCreate, files: File[] = []) {
  const body = new FormData();
  body.append("report", JSON.stringify(data));
  for (const file of files) {
    body.append("files", file);
  }
  return body;
}

const ROOT = resolve("storage/test/files/errorReports");

describe("POST error-reports multipart attachments", () => {
  describe("files", () => {
    it("stores exact anonymous originals and metadata outside public file routes", async () => {
      const data = report();
      const first = new File(
        [
          Uint8Array.of(0, 255, 10, 13),
        ],
        "evidence.bin",
        {
          type: "application/octet-stream",
        },
      );
      const response = await ApiHelper.fetch(ERROR_REPORTS_ENDPOINT, {
        method: "POST",
        body: form(data, [
          first,
          new File([], "empty.log"),
        ]),
      });
      expect(response.status).toBe(201);
      const body: {
        id: string;
      } = await response.json();
      const files = await db
        .select()
        .from(errorReportAttachmentsTable)
        .where(eq(errorReportAttachmentsTable.reportId, body.id));
      expect(files).toHaveLength(2);
      const binary = files.find((file) => file.name === "evidence.bin");
      expect(binary).toMatchObject({
        size: 4,
        mime: "application/octet-stream",
        reportId: body.id,
      });
      expect(binary?.id)._toBeUUIDv4();
      expect(binary?.createdAt)._toBeISODate();
      expect(
        await readFile(resolve(ROOT, body.id, binary?.id ?? "missing")),
      ).toEqual(
        Buffer.from([
          0,
          255,
          10,
          13,
        ]),
      );
      expect(await readdir(resolve(ROOT, body.id))).toHaveLength(2);
      const publicResponse = await ApiHelper.fetch(
        `/api/files/${binary?.id}`,
        {},
      );
      expect(publicResponse.status).toBe(401);
    });
    it("accepts zero files and exactly ten files", async () => {
      const empty = await ApiHelper.fetch(ERROR_REPORTS_ENDPOINT, {
        method: "POST",
        body: form(report()),
      });
      expect(empty.status).toBe(201);
      const response = await ApiHelper.fetch(ERROR_REPORTS_ENDPOINT, {
        method: "POST",
        body: form(
          report(),
          Array.from(
            {
              length: 10,
            },
            (_value, index) =>
              new File(
                [
                  "x",
                ],
                `${index}.txt`,
              ),
          ),
        ),
      });
      expect(response.status).toBe(201);
      const body: {
        id: string;
      } = await response.json();
      expect(
        await db
          .select()
          .from(errorReportAttachmentsTable)
          .where(eq(errorReportAttachmentsTable.reportId, body.id)),
      ).toHaveLength(10);
    });
    it("rejects eleven files without publishing a report", async () => {
      const data = report();
      const response = await ApiHelper.fetch(ERROR_REPORTS_ENDPOINT, {
        method: "POST",
        body: form(
          data,
          Array.from(
            {
              length: 11,
            },
            () => new File([], "x.txt"),
          ),
        ),
      });
      expect(response.status).toBe(400);
      expect(
        await db
          .select()
          .from(errorReportsTable)
          .where(eq(errorReportsTable.description, data.description)),
      ).toEqual([]);
    });
  });
  describe("size", () => {
    it("maps oversized JSON and multipart metadata to HTTP 413", async () => {
      const oversized = " ".repeat(MAX_ERROR_REPORT_METADATA_BYTES + 1);
      const json = await ApiHelper.fetch(ERROR_REPORTS_ENDPOINT, {
        method: "POST",
        body: oversized,
      });
      expect(json.status).toBe(413);
      const body = new FormData();
      body.append("report", oversized);
      const multipart = await ApiHelper.fetch(ERROR_REPORTS_ENDPOINT, {
        method: "POST",
        body,
      });
      expect(multipart.status).toBe(413);
    });
    it("accepts the exact 20 MB boundary and rejects a larger original", async () => {
      const bytes = new Uint8Array(MAX_ERROR_REPORT_FILE_BYTES);
      const accepted = await ApiHelper.fetch(ERROR_REPORTS_ENDPOINT, {
        method: "POST",
        body: form(report(), [
          new File(
            [
              bytes,
            ],
            "boundary.bin",
          ),
        ]),
      });
      expect(accepted.status).toBe(201);
      const body: {
        id: string;
      } = await accepted.json();
      const [file] = await db
        .select()
        .from(errorReportAttachmentsTable)
        .where(eq(errorReportAttachmentsTable.reportId, body.id));
      expect(
        (await stat(resolve(ROOT, body.id, file?.id ?? "missing"))).size,
      ).toBe(MAX_ERROR_REPORT_FILE_BYTES);
      const data = report();
      const rejected = await ApiHelper.fetch(ERROR_REPORTS_ENDPOINT, {
        method: "POST",
        body: form(data, [
          new File(
            [
              bytes,
              "x",
            ],
            "large.bin",
          ),
        ]),
      });
      expect(rejected.status).toBe(413);
      expect(
        await db
          .select()
          .from(errorReportsTable)
          .where(eq(errorReportsTable.description, data.description)),
      ).toEqual([]);
    });
  });
  describe("reportId", () => {
    it("cascades attachment metadata and reconciles deleted parents while retaining live originals", async () => {
      const create = () =>
        ApiHelper.fetch(ERROR_REPORTS_ENDPOINT, {
          method: "POST",
          body: form(report(), [
            new File(
              [
                "evidence",
              ],
              "log.txt",
            ),
          ]),
        });
      const first = await create();
      const second = await create();
      expect(first.status).toBe(201);
      expect(second.status).toBe(201);
      const gone: {
        id: string;
      } = await first.json();
      const live: {
        id: string;
      } = await second.json();
      await db
        .delete(errorReportsTable)
        .where(eq(errorReportsTable.id, gone.id));
      expect(
        await db
          .select()
          .from(errorReportAttachmentsTable)
          .where(eq(errorReportAttachmentsTable.reportId, gone.id)),
      ).toEqual([]);
      const old = new Date(Date.now() - 120_000);
      await Promise.all([
        utimes(resolve(ROOT, gone.id), old, old),
        utimes(resolve(ROOT, live.id), old, old),
      ]);
      expect(await ReportsService.cleanup()).toEqual({
        data: null,
      });
      await expect(stat(resolve(ROOT, gone.id))).rejects.toMatchObject({
        code: "ENOENT",
      });
      expect((await readdir(resolve(ROOT, live.id))).length).toBe(1);
      expect(await ReportsRepository.known([])).toEqual({
        data: [],
      });
    });
  });
  describe("auth", () => {
    it("accepts authenticated submissions without storing an account relation", async () => {
      const { Cookie } = await UsersHelper.register({
        username: ApiHelper.generate(),
        password: ApiHelper.generate(),
      });
      const response = await ApiHelper.fetch(ERROR_REPORTS_ENDPOINT, {
        method: "POST",
        headers: {
          Cookie,
        },
        body: form(report(), [
          new File(
            [
              "x",
            ],
            "log.txt",
          ),
        ]),
      });
      expect(response.status).toBe(201);
      const body: {
        id: string;
      } = await response.json();
      const [stored] = await db
        .select()
        .from(errorReportAttachmentsTable)
        .where(eq(errorReportAttachmentsTable.reportId, body.id));
      expect(stored).not.toHaveProperty("userId");
    });
  });
  describe("other", () => {
    it("rolls back the entire report when its metadata transaction fails", async () => {
      const id = v4();
      const now = new Date().toISOString();
      const attachment = {
        id: v4(),
        mime: "text/plain",
        name: "x.txt",
        size: 1,
        reportId: id,
        createdAt: now,
      };
      const result = await ReportsRepository.create(
        {
          id,
          description: "Transaction rollback",
          type: "error",
          status: "new",
          route: "/en",
          value: "[]",
          devicePixelRatio: 1,
          screenHeight: 1,
          screenWidth: 1,
          createdAt: now,
        },
        [
          attachment,
          attachment,
        ],
      );
      expect(result.error?.code).toBe("fatal");
      expect(
        await db
          .select()
          .from(errorReportsTable)
          .where(eq(errorReportsTable.id, id)),
      ).toEqual([]);
    });
    it("rejects malformed/duplicate multipart fields and unsupported media types", async () => {
      const body = form(report());
      body.append("report", "{}");
      const duplicate = await ApiHelper.fetch(ERROR_REPORTS_ENDPOINT, {
        method: "POST",
        body,
      });
      expect(duplicate.status).toBe(400);
      const malformed = await ApiHelper.fetch(ERROR_REPORTS_ENDPOINT, {
        method: "POST",
        headers: {
          "Content-Type": "multipart/form-data; boundary=missing",
        },
        body: "incomplete",
      });
      expect(malformed.status).toBe(400);
      const unsupported = await ApiHelper.fetch(ERROR_REPORTS_ENDPOINT, {
        method: "POST",
        headers: {
          "Content-Type": "text/plain",
        },
        body: "{}",
      });
      expect(unsupported.status).toBe(415);
    });
  });
});
