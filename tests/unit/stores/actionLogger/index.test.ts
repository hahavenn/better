import { createPinia, setActivePinia } from "pinia";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { LocationQuery } from "vue-router";

import { ACTION_LOGGER_QUERY_ENABLED_STORAGE_KEY } from "~~/app/constants/actionLogger.js";
import { MAX_ACTION_LOG_ENTRIES } from "~~/shared/constants/errorReports.js";

import useActionLoggerStore from "~~/app/stores/actionLogger/index.js";

const storage = new Map<string, string>();

vi.stubGlobal("sessionStorage", {
  getItem: (key: string) => storage.get(key) ?? null,
  removeItem: (key: string) => storage.delete(key),
  setItem: (key: string, value: string) => storage.set(key, value),
});

const createAction = (target: string) => ({
  target,

  baseSettings: "",
  route: "/en",
  settings: "",
  spaceType: null,

  createdAt: "2026-10-06T12:34:56.789Z",
});

describe("action logger store", () => {
  beforeEach(() => {
    storage.clear();
    setActivePinia(createPinia());
  });

  it("combines environment and session enablement", () => {
    const store = useActionLoggerStore();

    store.hydrate(false);
    expect(store.enabled).toBe(false);

    store.enable();
    expect(store.enabled).toBe(true);

    store.disable();
    expect(store.enabled).toBe(false);

    store.hydrate(true);
    store.disable();
    expect(store.enabled).toBe(true);
  });

  it("hydrates valid actions and discards malformed storage", () => {
    storage.set(
      "better.actionLogger.actions",
      JSON.stringify([
        createAction("space.open"),
      ]),
    );

    const store = useActionLoggerStore();
    store.hydrate(false);
    expect(store.actions).toEqual([
      createAction("space.open"),
    ]);

    storage.set("better.actionLogger.actions", "not-json");
    setActivePinia(createPinia());
    const malformedStore = useActionLoggerStore();
    malformedStore.hydrate(false);
    expect(malformedStore.actions).toEqual([]);
  });

  describe("internal error-report switch", {
    tags: [
      "error-reports",
    ],
  }, () => {
    it("overrides deployment and console enablement and retains collected actions", () => {
      const store = useActionLoggerStore();
      store.hydrate(true);
      store.add(createAction("space.open"));
      store.applyInternalQuery({
        __errorReports: "0",
      });
      store.enable();
      expect(store.enabled).toBe(false);
      expect(store.actions).toEqual([
        createAction("space.open"),
      ]);
      expect(storage.get(ACTION_LOGGER_QUERY_ENABLED_STORAGE_KEY)).toBe(
        "false",
      );

      store.applyInternalQuery({
        __errorReports: "1",
      });
      store.disable();
      expect(store.enabled).toBe(true);
      expect(storage.get(ACTION_LOGGER_QUERY_ENABLED_STORAGE_KEY)).toBe("true");
    });

    it.each([
      "0",
      "1",
    ])(
      "restores selection %s after reload independently of deployment configuration",
      (value) => {
        const store = useActionLoggerStore();
        store.hydrate(value === "0");
        store.applyInternalQuery({
          __errorReports: value,
        });
        setActivePinia(createPinia());
        const reloaded = useActionLoggerStore();
        reloaded.hydrate(value === "0");
        expect(reloaded.enabled).toBe(value === "1");
      },
    );

    const ignoredQueries: LocationQuery[] = [
      {},
      {
        backUrl: "/en",
        type: "notes",
      },
      {
        __errorReports: null,
      },
      {
        __errorReports: "",
      },
      {
        __errorReports: "true",
      },
      {
        __errorReports: "false",
      },
      {
        __errorReports: " 1",
      },
      {
        __errorReports: [
          "1",
          "0",
        ],
      },
      {
        __errorReports: [
          "1",
          "1",
        ],
      },
    ];
    it.each(ignoredQueries)(
      "ignores invalid or missing query %j without changing the last choice",
      (query) => {
        const store = useActionLoggerStore();
        store.hydrate(true);
        store.applyInternalQuery(query);
        expect(store.enabled).toBe(true);
        expect(storage.has(ACTION_LOGGER_QUERY_ENABLED_STORAGE_KEY)).toBe(
          false,
        );
        for (const value of [
          "0",
          "1",
        ]) {
          store.applyInternalQuery({
            __errorReports: value,
          });
          store.applyInternalQuery(query);
          expect(store.enabled).toBe(value === "1");
        }
      },
    );

    it("falls back to deployment/console for malformed saved values and fresh tabs", () => {
      storage.set(ACTION_LOGGER_QUERY_ENABLED_STORAGE_KEY, "1");
      const store = useActionLoggerStore();
      store.hydrate(false);
      expect(store.enabled).toBe(false);
      store.enable();
      expect(store.enabled).toBe(true);
      storage.clear();
      setActivePinia(createPinia());
      const fresh = useActionLoggerStore();
      fresh.hydrate(false);
      expect(fresh.enabled).toBe(false);
      expect(store.enabled).toBe(true);
    });
  });

  it("keeps the latest actions in oldest-to-newest order", () => {
    const store = useActionLoggerStore();
    store.hydrate(false);

    for (let index = 0; index <= MAX_ACTION_LOG_ENTRIES; index += 1) {
      store.add(createAction(`action.item${index}`));
    }

    expect(store.actions).toHaveLength(MAX_ACTION_LOG_ENTRIES);
    expect(store.actions[0]?.target).toBe("action.item1");
    expect(store.actions.at(-1)?.target).toBe(
      `action.item${MAX_ACTION_LOG_ENTRIES}`,
    );
    expect(
      JSON.parse(storage.get("better.actionLogger.actions") ?? "[]"),
    ).toEqual(store.actions);
  });

  it("ignores an invalid action", () => {
    const store = useActionLoggerStore();
    store.hydrate(false);

    store.add({
      ...createAction(""),
      target: "",
    });

    expect(store.actions).toEqual([]);
  });
});

const fetchSettings = vi.hoisted(() => vi.fn());
vi.mock("~~/app/utils/fetch/safeFetch.js", () => ({
  default: fetchSettings,
}));

it("keeps committed settings when a stale or aborted refresh completes", {
  tags: [
    "admin",
    "error-reports",
  ],
}, async () => {
  setActivePinia(createPinia());
  storage.clear();
  const store = useActionLoggerStore();
  const controller = new AbortController();
  fetchSettings.mockResolvedValue({
    ok: true,
    data: {
      enabled: false,
    },
  });
  const pending = store.refreshSiteSetting(controller.signal);
  store.applySiteSetting(true);
  await pending;
  expect(store.enabled).toBe(true);
  const cancelled = store.refreshSiteSetting(controller.signal);
  controller.abort();
  await cancelled;
  expect(store.siteEnabled).toBe(true);
  await store.refreshSiteSetting(new AbortController().signal);
  expect(store.enabled).toBe(false);
  store.applyInternalQuery({
    __errorReports: "0",
  });
  store.applySiteSetting(true);
  expect(store.enabled).toBe(false);
});
