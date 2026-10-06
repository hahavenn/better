import { describe, expect, it } from "vitest";

import sanitizeRoute from "~~/app/utils/actionLogger/sanitizeRoute.js";

describe("sanitize action-log route", () => {
  it("keeps a route without entity identifiers", () => {
    expect(sanitizeRoute("/en/auth")).toBe("/en/auth");
  });

  it("replaces UUID path segments", () => {
    expect(
      sanitizeRoute(
        "/en/workspaces/3fa85f64-5717-4562-b3fc-2c963f66afa6/settings",
      ),
    ).toBe("/en/workspaces/:entity/settings");
  });
});
