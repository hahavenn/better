/**
 * Client-side password snapshots.
 *
 * @module-tag space/passwords
 */
import { afterEach, describe, expect, it, vi } from "vitest";

import createClient from "~~/app/utils/spaces/passwords/client/index.js";

import usePasswordTable from "~~/app/composables/usePasswordTable.js";

const summary = {
  mode: "server",
  generation: 1,
  contentRevision: 2,
  wrappingRevision: 1,
  count: 2,
} as const;
const rows = [
  "zoom",
  "alpha",
].map((login) => ({
  id: crypto.randomUUID(),
  login,
  password: null,
  description: "",
  version: 1,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
}));

/**
 * Bind one table to a response with an observable request count.
 *
 * @return A fresh opening and its abort controller
 */
function setup() {
  const controller = new AbortController();
  const request = vi.fn().mockResolvedValue({
    ok: true,
    data: {
      summary,
      rows,
      cursor: null,
    },
  });
  const api = createClient(request, "space", controller.signal);
  const table = usePasswordTable();
  const load = () =>
    table.load(api, api.getAccess(summary, null), controller.signal);

  return {
    table,
    request,
    controller,
    load,
  };
}

describe("usePasswordTable", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("keeps one creation-ordered snapshot while sorting locally", async () => {
    const { table, request, load } = setup();
    await load();
    await table.filter("", "loginAsc", "en");
    expect(table.rows.value.map((row) => row.login)).toEqual([
      "alpha",
      "zoom",
    ]);
    await table.filter("+?!", "dateDesc", "en");
    expect(table.rows.value).toEqual(rows);
    await table.filter("", "dateAsc", "en");
    expect(table.rows.value).toEqual(rows.slice().reverse());
    await table.filter("", "loginDesc", "en");
    expect(table.rows.value).toEqual(rows);
    expect(table.getAllRows()).toEqual(rows);
    expect(request).toHaveBeenCalledOnce();
  });

  it("cancels a pending search and releases both snapshots", async () => {
    const { table, load } = setup();
    await load();
    const terminate = vi.fn();

    function SearchWorker() {
      return {
        postMessage: vi.fn(),
        terminate,
      };
    }
    vi.stubGlobal("Worker", SearchWorker);
    const pending = table.filter("query", "dateDesc", "en");
    table.clear();
    await expect(pending).rejects.toMatchObject({
      name: "AbortError",
    });
    expect(terminate).toHaveBeenCalledOnce();
    expect(table.loading.value).toBe(false);
    expect(table.rows.value).toEqual([]);
    expect(table.getAllRows()).toEqual([]);
  });

  it("discards incomplete or late responses after departure", async () => {
    const { request, controller, load, table } = setup();
    request.mockResolvedValueOnce({
      ok: true,
      data: {
        summary,
        rows: [],
        cursor: null,
      },
    });
    await expect(load()).rejects.toThrow("incomplete");
    const pending = load();
    controller.abort();
    await expect(pending).rejects.toMatchObject({
      name: "AbortError",
    });
    expect(table.getAllRows()).toEqual([]);
  });
});
