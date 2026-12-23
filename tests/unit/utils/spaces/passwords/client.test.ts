/**
 * Transport recovery for an individual password opening.
 *
 * @module-tag space/passwords
 */
import { describe, expect, it, vi } from "vitest";

import { passwordUrl } from "~~/shared/constants/spaces/values/passwords/endpoints.js";

import createClient from "~~/app/utils/spaces/passwords/client/index.js";

const access = {
  mode: "server",
  generation: 1,
  contentRevision: 2,
  wrappingRevision: 1,
  dek: null,
} as const;
const batch = {
  kind: "import",
  total: 1,
  protection: null,
} as const;
const row = {
  login: "",
  password: "fixture",
  description: "",
  createdAt: null,
  updatedAt: null,
};
const lost = {
  ok: false,
  error: {
    code: 0,
    cancelled: false,
  },
};
const started = {
  ok: true,
  data: {
    offset: 0,
    state: "pending",
  },
};
const staged = {
  ok: true,
  data: {
    offset: 1,
    state: "pending",
  },
};
const done = {
  ok: true,
  data: {
    offset: 1,
    state: "done",
  },
};

describe("Password client", () => {
  it("retries one lost command with its original ID and resolves an uncertain commit by status", async () => {
    const request = vi
      .fn()
      .mockResolvedValueOnce(lost)
      .mockResolvedValueOnce(started)
      .mockResolvedValueOnce(staged)
      .mockResolvedValueOnce(lost)
      .mockResolvedValueOnce(lost)
      .mockResolvedValueOnce(done);
    const api = createClient(request, "space", new AbortController().signal);
    const advance = vi.fn();
    expect(
      await api.runBatch(
        access,
        batch,
        null,
        (write) =>
          write([
            row,
          ]),
        advance,
      ),
    ).toEqual(done.data);
    expect(advance).toHaveBeenCalledWith(1);
    expect(request.mock.calls[0]).toEqual(request.mock.calls[1]);
    expect(request.mock.calls[3]).toEqual(request.mock.calls[4]);
    expect(request.mock.calls.map(([url]) => url)).toEqual(
      [
        "start",
        "start",
        "part",
        "commit",
        "commit",
        "status",
      ].map((action) => `/api/spaces/space/passwords/operations/${action}`),
    );
    expect(
      new Set(request.mock.calls.map(([, options]) => options.body.operationId))
        .size,
    ).toBe(1);
  });

  it("cancels staging when the file fails verification and never commits it", async () => {
    const request = vi
      .fn()
      .mockResolvedValueOnce(started)
      .mockResolvedValueOnce(staged)
      .mockResolvedValueOnce(done);
    const api = createClient(request, "space", new AbortController().signal);
    await expect(
      api.runBatch(
        access,
        batch,
        null,
        async (write) => {
          await write([
            row,
          ]);
          throw new Error("invalid trailer");
        },
        vi.fn(),
      ),
    ).rejects.toThrow("invalid trailer");
    expect(request.mock.calls.at(-1)?.[0]).toBe(passwordUrl("space", "cancel"));
    expect(request).toHaveBeenCalledTimes(3);
  });

  it("loads destination metadata separately and follows a full export cursor", async () => {
    const metadata = {
      ...access,
      count: 2,
    };
    const cursor = {
      id: crypto.randomUUID(),
      updatedAt: new Date().toISOString(),
    };
    const request = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        data: metadata,
      })
      .mockResolvedValueOnce({
        ok: true,
        data: {
          cursor,
        },
      })
      .mockResolvedValueOnce({
        ok: true,
        data: {
          cursor: null,
        },
      });
    const { signal } = new AbortController();
    const api = createClient(request, "source", signal);
    expect(await api.getProtection("target")).toEqual(metadata);
    expect(request.mock.calls[0]?.[0]).toBe(
      passwordUrl("target", "protection"),
    );
    const pages = api.getPages(access, "full", false, signal);
    expect((await pages.next()).value).toEqual({
      cursor,
    });
    expect((await pages.next()).value).toEqual({
      cursor: null,
    });
    expect(request.mock.calls[2]?.[1].body.cursor).toEqual(cursor);
    expect((await pages.next()).done).toBe(true);
  });
});
