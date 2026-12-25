/**
 * Tests for error-reports.
 *
 * @module-tag error-reports
 */
import { eq } from "drizzle-orm";
import { describe, expect, it } from "vitest";

import type { ErrorReportsCreateResponse } from "~~/shared/apiResponses/errorReports/create.js";

import { ERROR_REPORTS_ENDPOINT } from "~~/shared/constants/errorReports.js";

import ApiHelper from "~~/tests/helpers/api/index.js";

import { errorReportsTable } from "~~/server/db/schemas/errorReports.js";

import db from "~~/server/db/index.js";

const REPORT = {
  actions: [
    {
      baseSettings: '{"deleteRequiresPassword":false,"pinned":false}',
      createdAt: "2026-10-06T12:34:56.789Z",
      route: "/en",
      settings: "",
      target: "space.open",
      spaceType: "notes",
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
  it("creates an anonymous report without user identity", async () => {
    const response = await ApiHelper.fetch(ERROR_REPORTS_ENDPOINT, {
      body: JSON.stringify(REPORT),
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
      type: "error",
      status: "new",
      devicePixelRatio: 1,
      route: "/en",
      screenHeight: 1080,
      screenWidth: 1920,
    });
    expect(JSON.parse(stored?.value ?? "null")).toEqual(REPORT.actions);
    expect(stored).not.toHaveProperty("userId");
  });

  it("returns 400 for captured ids and unexpected fields", async () => {
    const response = await ApiHelper.fetch(ERROR_REPORTS_ENDPOINT, {
      body: JSON.stringify({
        ...REPORT,
        actions: [
          {
            ...REPORT.actions[0],
            spaceId: "forbidden",
          },
        ],
      }),
      method: "POST",
    });
    expect(response.status).toBe(400);
  });
});
