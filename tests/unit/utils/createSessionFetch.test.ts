/**
 * Tests for auth.
 *
 * @module-tag auth
 */
import { describe, expect, it, vi } from "vitest";

import createSessionFetch from "~~/app/utils/fetch/createSessionFetch.js";

const ORIGIN = "https://better.test";

describe("session fetch transport", () => {
  it("aborts concurrent requests, blocks new work and permits only the local session DELETE", async () => {
    const owner = new AbortController();
    const transport = vi
      .fn<typeof fetch>()
      .mockImplementation(() => new Promise(() => undefined));
    const request = createSessionFetch(transport, () => owner.signal, ORIGIN);
    const first = request("/api/spaces");
    const refresh = request(new Request(`${ORIGIN}/api/_auth/session`));
    const assertions = [
      first,
      refresh,
    ].map((result) =>
      expect(result).rejects.toMatchObject({
        name: "AbortError",
      }),
    );
    owner.abort();
    await Promise.all(assertions);
    expect(transport.mock.calls.every((call) => call[1]?.signal?.aborted)).toBe(
      true,
    );
    await expect(request("/api/spaces")).rejects.toMatchObject({
      name: "AbortError",
    });
    expect(transport).toHaveBeenCalledTimes(2);
    transport.mockResolvedValue(
      new Response(null, {
        status: 204,
      }),
    );
    await expect(
      request("/api/_auth/session", {
        method: "DELETE",
      }),
    ).resolves.toBeInstanceOf(Response);
    expect(transport).toHaveBeenCalledTimes(3);
  });

  it.each([
    [
      "https://elsewhere.test/api/_auth/session",
      "DELETE",
    ],
    [
      "/api/_auth/session/other",
      "DELETE",
    ],
    [
      "/api/_auth/session",
      "GET",
    ],
  ])("does not exempt %s %s", async (url, method) => {
    const owner = new AbortController();
    owner.abort();
    const transport = vi.fn<typeof fetch>();
    const request = createSessionFetch(transport, () => owner.signal, ORIGIN);
    await expect(
      request(url, {
        method,
      }),
    ).rejects.toMatchObject({
      name: "AbortError",
    });
    expect(transport).not.toHaveBeenCalled();
  });

  it("preserves Request and explicit caller signals without cancelling other callers", async () => {
    const owner = new AbortController();
    const caller = new AbortController();
    const transport = vi
      .fn<typeof fetch>()
      .mockImplementation(() => new Promise(() => undefined));
    const request = createSessionFetch(transport, () => owner.signal, ORIGIN);
    const first = request(
      new Request(`${ORIGIN}/api/files`, {
        signal: caller.signal,
      }),
    );
    const failure = expect(first).rejects.toMatchObject({
      name: "AbortError",
    });
    caller.abort();
    await failure;
    expect(owner.signal.aborted).toBe(false);
    const override = new AbortController();
    override.abort();
    await expect(
      request(new Request(`${ORIGIN}/api/files`), {
        signal: override.signal,
      }),
    ).rejects.toMatchObject({
      name: "AbortError",
    });
    owner.abort();
  });
});
