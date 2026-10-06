import { FetchError } from "ofetch";
import { beforeEach, describe, expect, it, vi } from "vitest";

import safeFetch from "~~/app/utils/fetch/safeFetch.js";

const fetchMock = vi.fn();

describe("safeFetch", () => {
  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal("$fetch", fetchMock);
  });

  it("returns the response data on success", async () => {
    const data = {
      id: "workspace-id",
    };
    fetchMock.mockResolvedValue(data);

    await expect(safeFetch("/api/workspaces")).resolves.toEqual({
      data,
      ok: true,
    });
  });

  it("passes request options and configures retries only for 503", async () => {
    fetchMock.mockResolvedValue(undefined);
    const options = {
      body: {
        name: "Better",
      },
      method: "POST" as const,
    };

    await safeFetch("/api/workspaces", options);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledWith("/api/workspaces", {
      ...options,
      retry: 3,
      retryStatusCodes: [
        503,
      ],
    });
  });

  it("returns status details from a FetchError", async () => {
    const error = new FetchError("Service unavailable");
    Object.defineProperties(error, {
      statusCode: {
        value: 503,
      },
      statusText: {
        value: "Service Unavailable",
      },
    });
    fetchMock.mockRejectedValue(error);

    await expect(safeFetch("/api/workspaces")).resolves.toEqual({
      error: {
        code: 503,
        message: "Service Unavailable",
      },
      ok: false,
    });
  });

  it("uses safe fallbacks when a FetchError has no response", async () => {
    fetchMock.mockRejectedValue(new FetchError("Network failure"));

    await expect(safeFetch("/api/workspaces")).resolves.toEqual({
      error: {
        code: 0,
        message: null,
      },
      ok: false,
    });
  });

  it("does not expose details from an unexpected error", async () => {
    fetchMock.mockRejectedValue(new Error("Sensitive internal error"));

    await expect(safeFetch("/api/workspaces")).resolves.toEqual({
      error: {
        code: 0,
        message: null,
      },
      ok: false,
    });
  });
});
