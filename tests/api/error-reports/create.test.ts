import { eq } from "drizzle-orm";
import { describe, expect, it } from "vitest";

import type { ErrorReportsCreateResponse } from "~~/shared/apiResponses/errorReports/create.js";

import { ERROR_REPORTS_ENDPOINT } from "~~/shared/constants/errorReports.js";

import ApiHelper from "~~/tests/helpers/api/index.js";
import UsersHelper from "~~/tests/helpers/users/index.js";

import { errorReportsTable } from "~~/server/db/schemas/errorReports.js";

import db from "~~/server/db/index.js";

const REPORT = {
  actions: [
    {
      baseSettings: '{"pinned":false}',
      createdAt: "2026-10-06T12:34:56.789Z",
      route: "/en",
      settings: "",
      target: "workspace.open",
      workspaceType: "notes",
    },
  ],
  description: "Something went wrong",
  route: "/en",
  screen: {
    devicePixelRatio: 1,
    height: 1080,
    width: 1920,
  },
};

describe(ERROR_REPORTS_ENDPOINT, () => {
  it("creates an authenticated report without user identity", async () => {
    const registered = await UsersHelper.register({
      password: ApiHelper.generate(),
      username: ApiHelper.generate(),
    });

    const response = await ApiHelper.fetch(ERROR_REPORTS_ENDPOINT, {
      body: JSON.stringify(REPORT),
      headers: {
        Cookie: registered.Cookie,
      },
      method: "POST",
    });

    expect(response.status).toBe(201);
    const body: ErrorReportsCreateResponse = await response.json();
    expect(body.id)._toBeUUIDv4();

    const stored = await db
      .select()
      .from(errorReportsTable)
      .where(eq(errorReportsTable.id, body.id))
      .then((rows) => rows[0]);
    expect(stored).toMatchObject({
      description: REPORT.description,
      devicePixelRatio: 1,
      route: "/en",
      screenHeight: 1080,
      screenWidth: 1920,
    });
    expect(JSON.parse(stored?.value ?? "null")).toEqual(REPORT.actions);
    expect(stored).not.toHaveProperty("userId");
  });

  it("returns 401 without a session", async () => {
    const response = await ApiHelper.fetch(ERROR_REPORTS_ENDPOINT, {
      body: JSON.stringify(REPORT),
      method: "POST",
    });
    expect(response.status).toBe(401);
  });

  it("returns 400 for captured ids and unexpected fields", async () => {
    const registered = await UsersHelper.register({
      password: ApiHelper.generate(),
      username: ApiHelper.generate(),
    });
    const response = await ApiHelper.fetch(ERROR_REPORTS_ENDPOINT, {
      body: JSON.stringify({
        ...REPORT,
        actions: [
          {
            ...REPORT.actions[0],
            workspaceId: "forbidden",
          },
        ],
      }),
      headers: {
        Cookie: registered.Cookie,
      },
      method: "POST",
    });
    expect(response.status).toBe(400);
  });
});
