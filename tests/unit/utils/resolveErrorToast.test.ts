import { describe, expect, it } from "vitest";

import resolveErrorToast from "~~/app/utils/fetch/resolveErrorToast.js";

describe("resolveErrorToast", () => {
  it("uses an error toast derived from the status by default", () => {
    expect(resolveErrorToast(undefined, 404)).toEqual({
      messageKey: "errors.not_found",
      type: "error",
    });
  });

  it("uses the background refresh warning", () => {
    expect(resolveErrorToast("warning", 503)).toEqual({
      messageKey: "errors.refresh_failed",
      type: "warning",
    });
  });

  it("keeps a custom reaction", () => {
    const reaction = {
      messageKey: "errors.custom",
      type: "info" as const,
    };

    expect(resolveErrorToast(reaction, 500)).toBe(reaction);
  });

  it("returns no toast for a silent reaction", () => {
    expect(resolveErrorToast("silent", 500)).toBeNull();
  });
});
