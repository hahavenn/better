import { FetchError } from "ofetch";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import safeFetch from "~~/app/utils/fetch/safeFetch.js";

const fetchMock = vi.fn();

describe("safeFetch", () => {
  it("reads the server reason when HTTP/2 omits the status text", async () => {
    const error = new FetchError("Validation failed");
    Object.defineProperties(error, {
      data: {
        value: {
          statusMessage: "Invalid input",
        },
      },
      statusCode: {
        value: 422,
      },
      statusText: {
        value: "",
      },
    });
    fetchMock.mockRejectedValue(error);

    expect(await safeFetch("/api/example")).toEqual({
      ok: false,
      error: {
        cancelled: false,
        code: 422,
        message: "Invalid input",
      },
    });
  });

  it("does not retry storage exhaustion and retains its safe server reason", {
    tags: [
      "files",
    ],
  }, async () => {
    const error = new FetchError("Storage exhausted");
    Object.defineProperties(error, {
      statusCode: {
        value: 507,
      },
      statusText: {
        value: "Database storage exhausted",
      },
    });
    fetchMock.mockRejectedValue(error);
    expect(
      await safeFetch("/api/uploads", {
        method: "POST",
      }),
    ).toEqual({
      ok: false,
      error: {
        cancelled: false,
        code: 507,
        message: "Database storage exhausted",
      },
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0]?.[1]?.retryStatusCodes).toEqual([
      503,
    ]);
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });
  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal("$fetch", fetchMock);
  });

  it("returns the response data on success", async () => {
    const data = {
      id: "space-id",
    };
    fetchMock.mockResolvedValue(data);

    await expect(safeFetch("/api/spaces")).resolves.toEqual({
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

    await safeFetch("/api/spaces", options);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledWith("/api/spaces", {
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

    await expect(safeFetch("/api/spaces")).resolves.toEqual({
      error: {
        cancelled: false,
        code: 503,
        message: "Service Unavailable",
      },
      ok: false,
    });
  });

  it("uses safe fallbacks when a FetchError has no response", async () => {
    fetchMock.mockRejectedValue(new FetchError("Network failure"));

    await expect(safeFetch("/api/spaces")).resolves.toEqual({
      error: {
        cancelled: false,
        code: 0,
        message: null,
      },
      ok: false,
    });
  });

  it("does not expose details from an unexpected error", async () => {
    fetchMock.mockRejectedValue(new Error("Sensitive internal error"));

    await expect(safeFetch("/api/spaces")).resolves.toEqual({
      error: {
        cancelled: false,
        code: 0,
        message: null,
      },
      ok: false,
    });
  });
  it("settles an aborted logical request and discards a late success", async () => {
    const controller = new AbortController();
    let finish: (data: unknown) => void = () => undefined;
    fetchMock.mockReturnValue(
      new Promise((resolve) => {
        finish = resolve;
      }),
    );
    const pending = safeFetch("/api/spaces", {
      signal: controller.signal,
    });
    controller.abort();
    await expect(pending).resolves.toEqual({
      ok: false,
      error: {
        cancelled: true,
        code: 0,
        message: null,
      },
    });
    finish({
      private: "obsolete",
    });
    await Promise.resolve();
  });

  it("recognizes native cancellation wrapped by ofetch", async () => {
    fetchMock.mockRejectedValue(
      new FetchError("aborted", {
        cause: new DOMException("Aborted", "AbortError"),
      }),
    );
    await expect(safeFetch("/api/spaces")).resolves.toEqual({
      ok: false,
      error: {
        cancelled: true,
        code: 0,
        message: null,
      },
    });
  });

  it("keeps a network deadline when a caller signal is supplied", async () => {
    const controller = new AbortController();
    fetchMock.mockReturnValue(new Promise(() => undefined));
    const result = safeFetch("/api/spaces", {
      signal: controller.signal,
      timeout: 20,
    });
    await expect(result).resolves.toEqual({
      ok: false,
      error: {
        cancelled: false,
        code: 0,
        message: null,
      },
    });
    expect(controller.signal.aborted).toBe(false);
    expect(fetchMock.mock.calls[0]?.[1].signal.aborted).toBe(true);
  });
});
