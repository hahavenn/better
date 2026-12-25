/**
 * Protected diagnostics and anonymous feedback.
 *
 * @module-tag admin
 */
import { v4 } from "uuid";
import { beforeAll, describe, expect, it } from "vitest";

import type {
  LogsResponse,
  ReportDetails,
} from "~~/shared/apiResponses/admin/diagnostics.js";

import { ADMIN_ENDPOINTS as endpoints } from "~~/shared/constants/admin.js";
import {
  ERROR_REPORT_SETTINGS_ENDPOINT,
  ERROR_REPORTS_ENDPOINT,
} from "~~/shared/constants/errorReports.js";
import { USER_GROUP_IDS } from "~~/shared/constants/userGroups.js";

import ApiHelper from "~~/tests/helpers/api/index.js";
import GroupsHelper from "~~/tests/helpers/userGroups/index.js";
import UsersHelper from "~~/tests/helpers/users/index.js";

const password = ApiHelper.generate();
let Cookie: string;
let ordinary: string;
beforeAll(async () => {
  const admin = await UsersHelper.register({
    username: ApiHelper.generate(),
    password,
  });
  Cookie = admin.Cookie;
  await GroupsHelper.add(admin.user.id, USER_GROUP_IDS.ADMIN);
  ordinary = (
    await UsersHelper.register({
      username: ApiHelper.generate(),
      password,
    })
  ).Cookie;
});

/**
 * Send an authenticated request with an optional JSON body.
 *
 * @param path - Protected route including any query
 * @param method - HTTP method
 * @param input - Mutation payload
 * @return Test server response
 */
function request(path: string, method = "GET", input?: unknown) {
  return ApiHelper.fetch(path, {
    headers: {
      Cookie,
    },
    method,
    body: JSON.stringify(input),
  });
}

describe("admin diagnostics", () => {
  describe("auth", () => {
    it.each([
      endpoints.logs,
      endpoints.project,
      endpoints.reports,
      endpoints.report,
      endpoints.entries,
      endpoints.download,
      endpoints.attachment,
    ])("checks current membership before reading %s", async (path) => {
      expect((await ApiHelper.fetch(path, {})).status).toBe(401);
      expect(
        (
          await ApiHelper.fetch(path, {
            headers: {
              Cookie: ordinary,
            },
          })
        ).status,
      ).toBe(403);
    });
  });
  describe("combined", () => {
    it("reads the full development log, redacts private fields and verifies deletion", async () => {
      const message = v4();
      const secret = v4();
      expect(
        (
          await ApiHelper.fetch("/api/dev/log", {
            method: "POST",
            body: JSON.stringify({
              message,
              nested: {
                password: secret,
              },
            }),
          })
        ).status,
      ).toBe(204);
      const inventory: LogsResponse = await (
        await request(endpoints.logs)
      ).json();
      const file = inventory.files.find((item) => item.category === "dev");
      if (!file) {
        throw new Error("Missing development log");
      }
      const query = `?category=dev&file=${file.name}`;
      const response = await request(endpoints.entries + query);
      expect(response.headers.get("cache-control")).toContain("no-store");
      expect(await response.json()).toMatchObject({
        items: expect.arrayContaining([
          expect.objectContaining({
            message,
          }),
        ]),
      });
      expect(
        (await request(`${endpoints.entries + query}&page=2`)).status,
      ).toBe(422);
      expect(
        (await request(`${endpoints.entries}?category=dev&file=../server.log`))
          .status,
      ).toBe(422);
      const download = await request(endpoints.download + query);
      expect(download.headers.get("content-disposition")).toContain(
        "attachment",
      );
      const raw = await download.text();
      expect(raw).toContain(message);
      expect(raw).not.toContain(secret);
      const input = {
        file: file.name,
        category: "dev",
      };
      expect(
        (
          await request(endpoints.logs, "DELETE", {
            ...input,
            password: ApiHelper.generate(),
          })
        ).status,
      ).toBe(403);
      expect(
        await (
          await request(endpoints.logs, "DELETE", {
            ...input,
            password,
          })
        ).json(),
      ).toEqual({
        removed: 1,
        failed: 0,
      });
      expect((await request(endpoints.entries + query)).status).toBe(404);
    });
    it("manages a suggestion and its private original without overwriting a newer status", {
      tags: [
        "error-reports",
        "files",
      ],
    }, async () => {
      const form = new FormData();
      form.append(
        "report",
        JSON.stringify({
          actions: [],
          description: "A suggestion",
          type: "suggestion",
          route: "/en",
          screen: {
            width: 800,
            height: 600,
            devicePixelRatio: 1,
          },
        }),
      );
      form.append(
        "files",
        new File(
          [
            "private",
          ],
          "example.html",
          {
            type: "text/html",
          },
        ),
      );
      const created = await ApiHelper.fetch(ERROR_REPORTS_ENDPOINT, {
        method: "POST",
        body: form,
      });
      expect(created.status).toBe(201);
      const { id } = await created.json();
      const list = await request(
        `${endpoints.reports}?type=suggestion&status=new`,
      );
      expect(await list.json()).toMatchObject({
        items: expect.arrayContaining([
          expect.objectContaining({
            id,
            type: "suggestion",
            status: "new",
          }),
        ]),
      });
      const detail = `${endpoints.report}?id=${id}`;
      const data: ReportDetails = await (await request(detail)).json();
      expect(data.actions).toEqual([]);
      const attachment =
        endpoints.attachment +
        "?attachmentId=" +
        data.attachments[0]?.id +
        "&preview=1&id=";
      expect((await request(attachment + v4())).status).toBe(404);
      const original = await request(attachment + id);
      expect(original.headers.get("content-disposition")).toContain(
        "attachment",
      );
      expect(await original.text()).toBe("private");
      const change = {
        id,
        previous: "new",
        status: "resolved",
      };
      expect((await request(endpoints.reports, "PATCH", change)).status).toBe(
        200,
      );
      expect((await request(endpoints.reports, "PATCH", change)).status).toBe(
        409,
      );
      expect(
        (
          await request(endpoints.reports, "DELETE", {
            id,
            password: ApiHelper.generate(),
          })
        ).status,
      ).toBe(403);
      expect(
        await (
          await request(endpoints.reports, "DELETE", {
            id,
            password,
          })
        ).json(),
      ).toEqual({
        cleanupPending: false,
      });
      expect((await request(detail)).status).toBe(404);
      expect((await request(attachment + id)).status).toBe(404);
    });
    it("publishes only the administrator-selected feedback flag", {
      tags: [
        "error-reports",
      ],
    }, async () => {
      expect(
        (
          await request(endpoints.reportSettings, "PATCH", {
            enabled: "true",
          })
        ).status,
      ).toBe(422);
      /**
       * Verify public reads after each committed administrative change.
       *
       * @param enabled - New site default
       * @return Completion once the public setting matches the saved value
       */
      async function verifySetting(enabled: boolean) {
        expect(
          (
            await request(endpoints.reportSettings, "PATCH", {
              enabled,
            })
          ).status,
        ).toBe(200);
        const response = await ApiHelper.fetch(
          ERROR_REPORT_SETTINGS_ENDPOINT,
          {},
        );
        expect(response.headers.get("cache-control")).toContain("no-store");
        expect(await response.json()).toEqual({
          enabled,
        });
      }

      await verifySetting(true);
      await verifySetting(false);
    });
  });
  describe("other", () => {
    it("returns installed package and server versions privately", async () => {
      const response = await request(endpoints.project);
      expect(response.headers.get("cache-control")).toContain("no-store");
      expect(await response.json()).toMatchObject({
        version: "0.0.0",
        node: expect.any(String),
        postgres: expect.any(String),
        dependencies: expect.arrayContaining([
          expect.objectContaining({
            name: "nuxt",
            installed: expect.any(String),
          }),
        ]),
        devDependencies: expect.arrayContaining([
          expect.objectContaining({
            name: "vitest",
            installed: expect.any(String),
          }),
        ]),
      });
    });
  });
});
